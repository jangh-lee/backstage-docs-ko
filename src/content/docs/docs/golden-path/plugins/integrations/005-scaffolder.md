---
title: 소프트웨어 템플릿으로 TODO 만들기
slug: docs/golden-path/plugins/integrations/scaffolder
description: Backstage 소프트웨어 템플릿으로 온보딩 TODO 추가
sidebar:
  label: 스캐폴더
---

## 스캐폴더

### Backstage 스캐폴더(Scaffolder)란?

[Backstage 스캐폴더](../../../features/software-templates/index.md)를 쓰면 사용자가 Backstage에서 양식을 채워 소프트웨어를 만들거나 갱신할 수 있다.
양식과 이후에 실행되는 단계는 [**소프트웨어 템플릿**](../../../features/software-templates/index.md)에 정의한다.

각 단계는 [**액션**](../../../features/software-templates/writing-custom-actions.md)을 호출한다.
액션은 작업 하나를 수행하는 백엔드 함수다.
예를 들어 액션은 리포지터리를 만들거나, 파일을 쓰거나, 다른 Backstage 플러그인을 호출할 수 있다.
[사용자 정의 액션 가이드](../../../features/software-templates/writing-custom-actions.md#streamlining-custom-action-creation-with-backstage-cli)는 백엔드 모듈이 스캐폴더에 액션을 추가하는 방법을 설명한다.

### 진행 내용

이 가이드에서는 `todo:create` 액션을 추가한다.
소프트웨어 템플릿이 이 액션으로 기존 Component에 온보딩 TODO를 추가한다.

```text
User runs a Software Template
  -> template calls todo:create
  -> todo:create asks the todo backend to create all the TODOs in one request
  -> TODOs appear in the Component tab and Search
  -> TODOs with a `dueAt` value also appear in Notifications
```

액션은 TODO 데이터베이스에 직접 쓰지 않고 todo 백엔드를 호출한다.
따라서 권한 장의 소유권 검사가 여전히 사용자가 TODO를 만들 수 있는지 결정한다.
액션은 모든 TODO를 하나의 일괄 요청으로 보내고, 백엔드는 그것들을 한꺼번에 저장하거나 전혀 저장하지 않는다.
그래서 템플릿 실행이 실패해도 일부 TODO만 만들어진 채로 남지 않는다.

다만 일괄 요청은 멱등하지 않다.
요청할 때마다 새 ID로 새 TODO가 만들어진다.
백엔드가 일괄 요청을 저장했는데 요청 시간이 초과되거나 태스크가 취소되는 등의 이유로 액션이 응답을 받지 못했다면, 템플릿을 다시 실행할 때 TODO가 한 번 더 만들어진다.
실패한 실행을 다시 시도하기 전에 Component의 **Todos** 탭을 확인한다.

### 사전 준비

시작하기 전에 다음을 확인한다.

- [알림](004-notifications.md)을 마친다. 권한 장의 소유자 기반 생성 검사가 동작해야 한다.
- 소유 Group이 정확히 하나인 기존 Component를 고른다. 템플릿을 테스트할 때는 그 Group의 구성원으로 로그인한다.

## 스캐폴더 액션 만들기

### 1단계: 백엔드 모듈 만들기

스캐폴더 플러그인용 모듈을 만든다.

```shell
yarn new --select backend-plugin-module --option pluginId=scaffolder
```

안내가 나오면 모듈 이름을 `todo`로 정하고 의존성을 추가한다.

```shell
yarn workspace @internal/backstage-plugin-scaffolder-backend-module-todo add @backstage/errors @backstage/plugin-scaffolder-node
```

### 2단계: todo 백엔드에 일괄 엔드포인트 추가

TODO를 요청 하나씩 만드는 방식은 원자적이지 않다.
나중 요청이 실패하면 앞선 TODO는 이미 저장된 상태가 되고, 템플릿을 다시 실행하면 그 TODO가 두 번 만들어진다.
대신 소유권을 한 번만 확인하고, 일괄 크기를 제한하고, 모든 TODO를 데이터베이스 insert 한 번으로 저장하는 `POST /todos/batch` 라우트를 추가한다.

서비스에 일괄 메서드를 추가한다.
Component를 한 번만 조회하고 모든 행을 문 하나로 삽입하므로 TODO는 전부 저장되거나 하나도 저장되지 않는다.

```ts title="plugins/todo-backend/src/services/TodoListService.ts"
async createTodoBatch(
  input: {
    entityRef: string;
    items: { title: string; dueAt?: string }[];
  },
  options: {
    credentials: BackstageCredentials<BackstageUserPrincipal>;
  },
): Promise<TodoItem[]> {
  const entity = await this.#catalog.getEntityByRef(input.entityRef, {
    credentials: options.credentials,
  });
  if (!entity) {
    throw new NotFoundError('Entity not found');
  }

  const forEntityRef = stringifyEntityRef(entity);
  const entityDisplay = entity.metadata.title ?? input.entityRef;
  const createdBy = options.credentials.principal.userEntityRef;
  const createdAt = new Date().toISOString();

  const todos: TodoItem[] = input.items.map(item => ({
    id: crypto.randomUUID(),
    title: `[${entityDisplay}] ${item.title}`,
    createdBy,
    forEntityRef,
    dueAt: item.dueAt,
    createdAt,
  }));

  await this.#database('todo').insert(
    todos.map(todo => this.toDatabaseRow(todo)),
  );
  return todos;
}
```

서비스에서 `@backstage/errors`의 `NotFoundError`를 가져온다.
그런 다음 라우트를 추가한다.
`POST /todos`의 Component 조회와 소유권 검사를 공유 헬퍼로 옮겨 두 라우트가 같은 규칙을 적용하게 한다.

```ts title="plugins/todo-backend/src/router.ts"
const MAX_BATCH_SIZE = 20;

const todoBatchSchema = z.object({
  entityRef: z.string(),
  items: z
    .array(
      z.object({
        title: z.string(),
        dueAt: z.string().datetime().optional(),
      }),
    )
    .min(1)
    .max(MAX_BATCH_SIZE),
});

async function assertOwnsEntity(
  entityRef: string,
  credentials: BackstageCredentials<BackstageUserPrincipal>,
) {
  const entity = await catalog.getEntityByRef(entityRef, { credentials });
  if (!entity) {
    throw new NotFoundError('Entity not found');
  }

  // 읽기 정책과 같은 조회이므로 생성자가 다시 읽을 수 없는 TODO는
  // 생성 단계에서 절대 받아들이지 않는다. 플레이스홀더 Component도
  // 제외하고, 요청 문자열이 아니라 정규 참조를 비교한다.
  const { ownershipEntityRefs } = await userInfo.getUserInfo(credentials);
  const ownedEntityRefs = await listOwnedEntityRefs({
    catalog,
    auth,
    ownershipEntityRefs,
  });
  if (!ownedEntityRefs.includes(stringifyEntityRef(entity))) {
    throw new NotAllowedError(
      'Only the owning Group may create TODOs for this entity',
    );
  }
}

router.post('/todos/batch', async (req, res) => {
  const parsed = todoBatchSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new InputError(parsed.error.toString());
  }

  const credentials = await httpAuth.credentials(req, { allow: ['user'] });
  await assertOwnsEntity(parsed.data.entityRef, credentials);

  const items = await todoList.createTodoBatch(parsed.data, { credentials });
  res.status(201).json({ items });
});
```

권한 장의 `listOwnedEntityRefs`와 `@backstage/catalog-model`의 `stringifyEntityRef`를 가져오고, 권한 장에서처럼 라우터에서 `auth`를 쓸 수 있게 한다.
`POST /todos`에서도 권한 장의 인라인 검사 대신 `assertOwnsEntity`를 호출한다.
검색 장에서 `/todos/index`를 등록한 것처럼, `/todos/batch`를 파라미터가 있는 `/todos/:id` 라우트보다 먼저 등록한다.

### 3단계: `todo:create` 구현

액션은 Component 참조와 TODO 제목 목록을 받는다.
사용자가 템플릿을 실행하면 액션은 그 사용자의 아이덴티티를 todo 백엔드에 전달한다.
그러면 todo 백엔드가 프론트엔드에서 쓰는 것과 같은 소유권 검사를 적용할 수 있다.

액션의 `schema`는 템플릿이 제공해야 하는 값과 액션이 반환하는 값을 설명한다.
스캐폴더는 이 정보를 **Installed actions** 페이지에 보여준다.

```ts title="plugins/scaffolder-backend-module-todo/src/actions/createTodoAction.ts"
import type {
  AuthService,
  DiscoveryService,
} from '@backstage/backend-plugin-api';
import { InputError } from '@backstage/errors';
import { createTemplateAction } from '@backstage/plugin-scaffolder-node';

export function createTodoAction(options: {
  auth: AuthService;
  discovery: DiscoveryService;
}) {
  return createTemplateAction({
    id: 'todo:create',
    description: 'Creates TODOs for a Catalog Component',
    schema: {
      input: z =>
        z.object({
          entityRef: z
            .string()
            .describe('Catalog entity ref that the TODOs concern'),
          items: z
            .array(
              z.object({
                title: z.string(),
                dueAt: z.string().datetime().optional(),
              }),
            )
            .min(1)
            .max(20),
        }),
      output: z =>
        z.object({
          ids: z.array(z.string()),
        }),
    },
    async handler(ctx) {
      const baseUrl = await options.discovery.getBaseUrl('todo');
      const { token } = await options.auth.getPluginRequestToken({
        onBehalfOf: await ctx.getInitiatorCredentials(),
        targetPluginId: 'todo',
      });

      const response = await fetch(`${baseUrl}/todos/batch`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          entityRef: ctx.input.entityRef,
          items: ctx.input.items,
        }),
        signal: ctx.signal,
      });

      if (!response.ok) {
        throw new InputError(
          `Failed to create TODOs: ${response.status} ${response.statusText}`,
        );
      }

      const { items } = await response.json();
      const ids: string[] = items.map((todo: { id: string }) => todo.id);

      ctx.output('ids', ids);
    },
  });
}
```

`POST /todos/batch` 라우트는 권한 장의 소유권 검사를 수행해야 한다.
액션은 제한 없는 백엔드 서비스가 아니라 템플릿을 시작한 사용자로서 요청을 보낸다.
템플릿에서 선택한 Component가 그 검사를 우회하게 두면 안 된다.

### 4단계: 액션 등록

```ts title="plugins/scaffolder-backend-module-todo/src/module.ts"
import {
  coreServices,
  createBackendModule,
} from '@backstage/backend-plugin-api';
import { scaffolderActionsExtensionPoint } from '@backstage/plugin-scaffolder-node';
import { createTodoAction } from './actions/createTodoAction';

export const scaffolderModuleTodo = createBackendModule({
  pluginId: 'scaffolder',
  moduleId: 'todo',
  register(env) {
    env.registerInit({
      deps: {
        actions: scaffolderActionsExtensionPoint,
        auth: coreServices.auth,
        discovery: coreServices.discovery,
      },
      async init({ actions, auth, discovery }) {
        actions.addActions(createTodoAction({ auth, discovery }));
      },
    });
  },
});
```

`yarn new`가 이미 모듈을 `packages/backend/src/index.ts`에 추가했다.
이 줄이 있는지 확인하고 없을 때만 추가한다.
같은 모듈을 두 번 등록하면 백엔드가 시작되지 않는다.

```ts
backend.add(
  import('@internal/backstage-plugin-scaffolder-backend-module-todo'),
);
```

백엔드를 다시 시작하고 `http://localhost:3000/create/actions`를 연다.
**Installed actions** 페이지에서 `todo:create`를 검색해 예상한 입력과 출력이 표시되는지 확인한다.

### 5단계: 온보딩 템플릿 만들기

[엔티티 선택기](../../../features/software-templates/ui-options-examples.md#entitypicker)로 사용자가 기존 Component를 고르게 한다.

```yaml title="templates/todo-onboarding/template.yaml"
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: todo-onboarding
  title: Add component onboarding TODOs
spec:
  owner: group:default/backstage-admins
  type: service
  parameters:
    - title: Select a component
      required:
        - entityRef
      properties:
        entityRef:
          title: Component
          type: string
          ui:field: EntityPicker
          ui:options:
            catalogFilter:
              kind: Component
  steps:
    - id: createTodos
      name: Create onboarding TODOs
      action: todo:create
      input:
        entityRef: ${{ parameters.entityRef }}
        items:
          - title: Review the component documentation
          - title: Configure production monitoring
  output:
    text:
      - title: Created TODOs
        content: ${{ steps.createTodos.output.ids | join(', ') }}
```

이 항목들에는 `dueAt` 값이 없으므로 리마인더 알림이 생기지 않는다.
알림을 테스트하려면 항목에 `dueAt` 날짜·시각을 추가한다.

`app-config.yaml`의 카탈로그 로케이션에 템플릿 파일을 추가해 템플릿을 등록한다.
로컬 파일 경로는 백엔드 패키지 기준으로 해석되므로, 이 경로는 `packages/backend`에서 리포지터리 최상위의 `templates` 디렉터리를 가리킨다.

```yaml title="app-config.yaml"
catalog:
  locations:
    - type: file
      target: ../../templates/todo-onboarding/template.yaml
      rules:
        - allow: [Template]
```

`catalog.locations`가 이미 있다면 `catalog` 블록을 하나 더 만들지 말고 새 목록 항목만 추가한다.
템플릿의 `spec.owner`에 있는 `group:default/backstage-admins`도 카탈로그에 있는 Group으로 바꾼다.

### 6단계: 워크플로 확인

1. 컴포넌트를 소유한 Group의 구성원으로 로그인한다.
2. **Create**를 열고 **Add component onboarding TODOs**를 실행해 그 컴포넌트를 선택한다.
3. 템플릿 태스크가 만들어진 TODO ID를 보고하는지 확인한다.
4. 컴포넌트의 **Todos** 탭을 열어 두 항목이 모두 나타나는지 확인한다.
5. 제목 중 하나를 검색해 결과가 그 탭을 여는지 확인한다.
6. 소유자가 아닌 사용자로 템플릿을 실행해 todo 백엔드가 생성 요청을 거부하는지 확인한다.

소유자가 아닌 사용자에게 액션이 성공한다면 먼저 액션이 템플릿을 시작한 사용자의 아이덴티티를 보내는지 확인한다.
그런 다음 `POST /todos/batch`가 권한 장의 Component 소유권 규칙을 적용하는지 확인한다.

### 정리

`todo:create` 스캐폴더 액션을 등록하고, 선택한 Component에 온보딩 TODO를 만드는 소프트웨어 템플릿에서 사용했다.
액션이 템플릿을 시작한 사용자의 아이덴티티를 함께 전달하므로 todo 백엔드가 평소의 생성 검사를 적용할 수 있다.

소유 Group의 구성원은 템플릿을 실행할 수 있고, 소유자가 아닌 사용자는 이 액션으로 todo 플러그인의 권한을 우회할 수 없다.

## 다음 단계

[액션과 MCP](006-mcp.md)에서는 같은 소유자 인가 TODO 워크플로를 MCP 도구로 노출한다.
