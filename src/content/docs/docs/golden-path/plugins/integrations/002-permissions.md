---
title: 권한 프레임워크와 통합
slug: docs/golden-path/plugins/integrations/permissions
description: Backstage 소프트웨어 카탈로그의 소유권으로 플러그인 리소스 제한
sidebar:
  label: 권한
---

## 권한

### 권한 프레임워크란?

[Backstage 권한 프레임워크](../../../permissions/overview.md)는 "이 사용자가 이 TODO를 읽을 수 있는가?" 같은 질문에 답한다.
todo 플러그인은 이 질문을 `todo.read`라는 [권한](../../../permissions/concepts.md#permission)으로 나타낸다.
Backstage 앱은 누구를 허용할지 결정하는 [**권한 정책**](../../../permissions/concepts.md#policy)을 제공한다.

정책은 요청을 허용하거나 거부하거나 [조건](../../../permissions/concepts.md#conditional-decisions)을 반환할 수 있다.
조건은 "일치하는 TODO에 대해서만 요청을 허용한다"는 뜻이다.
이 가이드는 로그인한 사용자의 Group이 소유한 Component에 연결된 TODO만 남기는 조건을 쓴다.

검사는 다음과 같이 동작한다.

```text
Groups the user belongs to
  -> Components owned by those Groups
  -> TODOs connected to those Components
```

같은 `todo.read` 검사가 todo API, Component 페이지의 **Todos** 탭, 검색 결과, 알림의 링크를 보호한다.

## 카탈로그 소유자로 TODO 제한

### 사전 준비

시작하기 전에 [카탈로그](001-catalog.md)를 먼저 마친다.
각 TODO에는 형식이 일관된 `forEntityRef`가 있어야 하고, todo 백엔드가 Component 하나에 대한 레코드를 나열할 수 있어야 한다.

이 예시는 앱에 [권한 시작하기](../../../permissions/getting-started.md)에서 설명한 권한 백엔드와 정책 모듈이 있다고 가정한다.

### 진행 내용

다음 작업을 한다.

1. 읽기 작업에 `todo.read`라는 이름을 붙인다.
2. 허용된 Component에 연결된 TODO를 알아보는 규칙을 만든다.
3. 그 규칙을 todo 백엔드에 등록한다.
4. 백엔드가 TODO를 반환할 때마다 규칙을 적용한다.
5. 사용자가 자신의 Group이 소유한 Component의 TODO를 읽을 수 있다고 앱에 알린다.
6. 사용자가 TODO를 만들 때도 같은 소유권 검사를 적용한다.
7. 소유자와 소유자가 아닌 사용자로 결과를 테스트한다.

todo 플러그인용 공통 패키지를 만든다.
이 패키지에는 백엔드, 앱, 이후 장에서 모두 가져다 쓰는 권한 정의가 들어간다.

```shell
yarn new --select plugin-common-library --option pluginId=todo --option owner=
```

`yarn new`는 라이브러리를 그것을 쓰는 패키지에 추가하지 않는다.
따라서 권한 패키지를 추가하고, 공통 패키지는 가져다 쓰는 곳에 설치한다.

```shell
yarn workspace @internal/backstage-plugin-todo-common add @backstage/plugin-permission-common
yarn workspace @internal/backstage-plugin-todo-backend add @backstage/plugin-permission-common @backstage/plugin-permission-node @internal/backstage-plugin-todo-common
yarn workspace backend add @backstage/catalog-model @backstage/plugin-catalog-node @internal/backstage-plugin-todo-common
```

### 1단계: 권한 정의

공유 권한 정의를 만든다.

```ts title="plugins/todo-common/src/permissions.ts"
import { createPermission } from '@backstage/plugin-permission-common';

export const TODO_RESOURCE_TYPE = 'todo-item';

export const todoReadPermission = createPermission({
  name: 'todo.read',
  attributes: { action: 'read' },
  resourceType: TODO_RESOURCE_TYPE,
});

export const todoPermissions = [todoReadPermission];
```

공통 패키지에서 내보낸다.

```ts title="plugins/todo-common/src/index.ts"
export * from './permissions';
```

`createdBy` 필드는 여전히 TODO를 만든 사람을 기록하지만 접근 권한을 주지는 않는다.
사용자는 자신의 Group이 `todo.forEntityRef`가 가리키는 Component를 소유할 때만 TODO를 읽을 수 있다.

### 2단계: Component 규칙 정의

앱 정책은 현재 사용자가 접근할 수 있는 Component 목록을 만든다.
이 [규칙](../../../permissions/concepts.md#resources-and-rules)은 TODO의 `forEntityRef`가 그 목록에 있는지 확인한다.
TODO 하나를 메모리에서 검사할 수도 있고, 같은 검사를 데이터베이스 쿼리로 바꿀 수도 있다.

```ts title="plugins/todo-backend/src/rules.ts"
import type { AuthService } from '@backstage/backend-plugin-api';
import { stringifyEntityRef } from '@backstage/catalog-model';
import type { catalogServiceRef } from '@backstage/plugin-catalog-node';
import {
  createPermissionResourceRef,
  createPermissionRule,
} from '@backstage/plugin-permission-node';
import { TODO_RESOURCE_TYPE } from '@internal/backstage-plugin-todo-common';
import * as z from 'zod';
import type { TodoItem } from './services/TodoListService';

export type TodoQuery = {
  key: 'for_entity_ref';
  values: string[];
};

export const todoResourceRef = createPermissionResourceRef<
  TodoItem,
  TodoQuery
>().with({
  pluginId: 'todo',
  resourceType: TODO_RESOURCE_TYPE,
});

// 카탈로그 장의 마이그레이션이 실제 Component가 없는 TODO에 지정한
// 플레이스홀더와 같아야 한다. 누구나 이 이름으로 Component를 등록할 수 있으므로
// 규칙은 이것을 소유한 Component로 취급하면 안 된다.
export const UNASSIGNED_ENTITY_REF =
  'component:default/legacy-todo-without-entity';

// 사용자가 어떤 Component를 소유하는지 정하는 유일한 곳이다. 앱 정책은 읽기에,
// 생성 라우트는 쓰기에 이것을 쓰므로 사용자가 볼 수 있는 대상에 대해
// 둘의 판단이 어긋나지 않는다.
export async function listOwnedEntityRefs(options: {
  catalog: typeof catalogServiceRef.T;
  auth: AuthService;
  ownershipEntityRefs: string[];
}): Promise<string[]> {
  // 필터 값이 비어 있으면 모든 엔티티와 일치하므로, 대신 아무것도 소유하지 않는 것으로 처리한다.
  if (options.ownershipEntityRefs.length === 0) {
    return [];
  }
  const credentials = await options.auth.getOwnServiceCredentials();
  const { items } = await options.catalog.getEntities(
    {
      filter: { 'relations.ownedBy': options.ownershipEntityRefs },
      fields: ['kind', 'metadata.namespace', 'metadata.name'],
    },
    { credentials },
  );
  return items
    .map(stringifyEntityRef)
    .filter(ref => ref !== UNASSIGNED_ENTITY_REF);
}

export const hasEntityRef = createPermissionRule({
  name: 'HAS_ENTITY_REF',
  description: 'Allow TODOs that reference one of the supplied entities',
  resourceRef: todoResourceRef,
  paramsSchema: z.object({
    entityRefs: z.array(z.string()).describe('Allowed Catalog entity refs'),
  }),
  apply(todo, { entityRefs }) {
    return (
      todo.forEntityRef !== UNASSIGNED_ENTITY_REF &&
      entityRefs.includes(todo.forEntityRef)
    );
  },
  toQuery({ entityRefs }) {
    return {
      key: 'for_entity_ref',
      values: entityRefs.filter(ref => ref !== UNASSIGNED_ENTITY_REF),
    };
  },
});

export const rules = { hasEntityRef };
```

`apply`는 이미 불러온 TODO 하나를 검사한다.
`toQuery`는 백엔드가 TODO 목록을 불러올 때 쓸 같은 데이터베이스 필터를 만든다.
둘은 같은 레코드를 허용해야 한다.

### 3단계: 권한 프레임워크에 TODO 등록

권한 용어에서 [**리소스**](../../../permissions/concepts.md#resources-and-rules)는 보호 대상 항목이다.
TODO를 리소스 유형으로 등록하고, 권한, 규칙, ID로 TODO를 불러오는 함수도 함께 등록한다.

```ts title="plugins/todo-backend/src/plugin.ts"
import { todoReadPermission } from '@internal/backstage-plugin-todo-common';
import { todoResourceRef, rules } from './rules';

// 플러그인 init 함수 안에서:
permissionsRegistry.addResourceType({
  resourceRef: todoResourceRef,
  permissions: [todoReadPermission],
  rules: Object.values(rules),
  getResources: async resourceRefs =>
    Promise.all(
      resourceRefs.map(ref =>
        todoList.getTodo({ id: ref }).catch(() => undefined),
      ),
    ),
});
```

`coreServices.permissions`와 `coreServices.permissionsRegistry`를 플러그인의 초기화 의존성에 추가하고 두 서비스를 `createRouter`에 전달한다.
이 등록은 권한 프레임워크가 특정 레코드 하나를 검사해야 할 때 TODO를 어떻게 불러올지 알려 준다.

앱 정책이 `hasEntityRef` 규칙을 쓸 수 있게 하는 헬퍼를 만든다.

```ts title="plugins/todo-backend/src/conditionExports.ts"
import { createConditionExports } from '@backstage/plugin-permission-node';
import { todoResourceRef, rules } from './rules';

const { conditions, createConditionalDecision } = createConditionExports({
  resourceRef: todoResourceRef,
  rules,
});

export const todoConditions = conditions;
export const createTodoConditionalDecision = createConditionalDecision;
```

이 헬퍼와 다음 단계의 `listOwnedEntityRefs`를 `plugins/todo-backend/src/index.ts`에서 다시 내보낸다.

### 4단계: TODO를 반환할 때 권한 적용

라우트가 TODO를 반환하기 전에 로그인한 사용자가 무엇을 읽을 수 있는지 권한 프레임워크에 묻는다.
답에는 위에서 만든 Component 조건이 포함될 수 있다.

```ts title="plugins/todo-backend/src/router.ts"
import type { BackstageCredentials } from '@backstage/backend-plugin-api';
import { stringifyEntityRef } from '@backstage/catalog-model';
import { NotAllowedError, NotFoundError } from '@backstage/errors';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { createConditionTransformer } from '@backstage/plugin-permission-node';
import { todoReadPermission } from '@internal/backstage-plugin-todo-common';
import { todoResourceRef } from './rules';

const transformConditions = createConditionTransformer(
  permissionsRegistry.getPermissionRuleset(todoResourceRef),
);

async function getTodoReadFilter(credentials: BackstageCredentials) {
  const decision = (
    await permissions.authorizeConditional(
      [{ permission: todoReadPermission }],
      { credentials },
    )
  )[0];

  if (decision.result === AuthorizeResult.DENY) {
    throw new NotAllowedError();
  }

  return decision.result === AuthorizeResult.CONDITIONAL
    ? transformConditions(decision.conditions)
    : undefined;
}

router.get('/todos/by-entity/:kind/:namespace/:name', async (req, res) => {
  const credentials = await httpAuth.credentials(req, { allow: ['user'] });
  const entity = await catalog.getEntityByRef(req.params, { credentials });
  if (!entity) {
    throw new NotFoundError('Entity not found');
  }

  const result = await todoList.listTodosForEntity({
    forEntityRef: stringifyEntityRef(entity),
    filter: await getTodoReadFilter(credentials),
  });
  res.json(result);
});
```

스캐폴딩된 `GET /todos`와 `GET /todos/:id` 라우트도 보호한다.
보호하기 전에는 로그인한 사용자라면 누구나 이 라우트로 모든 TODO를 읽을 수 있고, 플러그인의 `/todo` 페이지도 마찬가지다.
두 라우트를 다음으로 바꾼다.

```ts title="plugins/todo-backend/src/router.ts"
router.get('/todos', async (req, res) => {
  const credentials = await httpAuth.credentials(req, { allow: ['user'] });
  const result = await todoList.listTodos({
    filter: await getTodoReadFilter(credentials),
  });
  res.json(result);
});

router.get('/todos/:id', async (req, res) => {
  const credentials = await httpAuth.credentials(req, { allow: ['user'] });
  const [decision] = await permissions.authorize(
    [{ permission: todoReadPermission, resourceRef: req.params.id }],
    { credentials },
  );
  if (decision.result !== AuthorizeResult.ALLOW) {
    throw new NotAllowedError();
  }
  res.json(await todoList.getTodo({ id: req.params.id }));
});
```

`GET /todos/:id`에서는 프레임워크가 `getResources`로 TODO를 불러와 그 레코드 하나에 같은 조건을 적용한다.

데이터베이스 쿼리는 두 필터를 모두 적용해야 한다.
페이지에서 선택한 Component와 권한 결정이 허용한 Component다.
`TodoQuery`는 Knex `whereIn` 절이 된다.

```ts title="plugins/todo-backend/src/services/TodoListService.ts"
async listTodosForEntity(request: {
  forEntityRef: string;
  filter?: PermissionCriteria<TodoQuery>;
}): Promise<{ items: TodoItem[] }> {
  const query = this.#database<TodoDatabaseRow>('todo').where({
    for_entity_ref: request.forEntityRef,
  });

  if (request.filter) {
    this.applyPermissionFilter(query, request.filter);
  }

  const rows = await query.select();
  return { items: rows.map(row => this.fromDatabaseRow(row)) };
}

async listTodos(
  request: { filter?: PermissionCriteria<TodoQuery> } = {},
): Promise<{ items: TodoItem[] }> {
  const query = this.#database<TodoDatabaseRow>('todo');

  if (request.filter) {
    this.applyPermissionFilter(query, request.filter);
  }

  const rows = await query.select();
  return { items: rows.map(row => this.fromDatabaseRow(row)) };
}
```

`filter`는 선택 사항이다.
다음 장의 검색 인덱싱 라우트처럼 신뢰할 수 있는 백엔드 호출자가 여전히 모든 TODO를 나열할 수 있게 하기 위해서다.
사용자에게 응답하는 라우트는 항상 필터를 전달해야 한다.

권한 조건은 "and", "or", "not"으로 조합할 수 있다.
권한 프레임워크가 만드는 모든 형태가 같은 의미의 Knex 쿼리가 되도록 다음 헬퍼를 `TodoListService`에 추가한다.

```ts title="plugins/todo-backend/src/services/TodoListService.ts"
import type { PermissionCriteria } from '@backstage/plugin-permission-common';
import {
  isAndCriteria,
  isNotCriteria,
  isOrCriteria,
} from '@backstage/plugin-permission-node';
import type { Knex } from 'knex';
import type { TodoQuery } from '../rules';

private applyPermissionFilter(
  query: Knex.QueryBuilder,
  filter: PermissionCriteria<TodoQuery>,
  negate = false,
): void {
  if (isNotCriteria(filter)) {
    this.applyPermissionFilter(query, filter.not, !negate);
    return;
  }

  if ('key' in filter) {
    if (negate) {
      query.whereNotIn(filter.key, filter.values);
    } else {
      query.whereIn(filter.key, filter.values);
    }
    return;
  }

  const applyGroup = (subQuery: Knex.QueryBuilder) => {
    if (isOrCriteria(filter)) {
      for (const subFilter of filter.anyOf ?? []) {
        subQuery.orWhere(innerQuery =>
          this.applyPermissionFilter(innerQuery, subFilter),
        );
      }
    } else if (isAndCriteria(filter)) {
      for (const subFilter of filter.allOf ?? []) {
        subQuery.andWhere(innerQuery =>
          this.applyPermissionFilter(innerQuery, subFilter),
        );
      }
    }
  };

  if (negate) {
    query.andWhereNot(applyGroup);
  } else {
    query.andWhere(applyGroup);
  }
}
```

### 5단계: 앱 정책에서 소유권 확인

todo 플러그인은 Component 참조로 필터링하는 방법은 알지만 누가 Component를 소유하는지는 결정하지 않는다.
앱 정책은 로그인한 사용자의 Group이 소유한 Component가 무엇인지 카탈로그에 묻고, 그 목록을 todo 규칙에 넘긴다.

```ts title="packages/backend/src/extensions/permissionsPolicyExtension.ts"
import {
  coreServices,
  createBackendModule,
  type AuthService,
} from '@backstage/backend-plugin-api';
import { catalogServiceRef } from '@backstage/plugin-catalog-node';
import {
  AuthorizeResult,
  isPermission,
  type PolicyDecision,
} from '@backstage/plugin-permission-common';
import {
  PermissionPolicy,
  type PolicyQuery,
  type PolicyQueryUser,
} from '@backstage/plugin-permission-node';
import { policyExtensionPoint } from '@backstage/plugin-permission-node/alpha';
import { todoReadPermission } from '@internal/backstage-plugin-todo-common';
import {
  createTodoConditionalDecision,
  listOwnedEntityRefs,
  todoConditions,
} from '@internal/backstage-plugin-todo-backend';

class CatalogOwnerTodoPolicy implements PermissionPolicy {
  constructor(
    private readonly catalog: typeof catalogServiceRef.T,
    private readonly auth: AuthService,
  ) {}

  async handle(
    request: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    if (isPermission(request.permission, todoReadPermission)) {
      const ownershipEntityRefs = user?.info.ownershipEntityRefs ?? [];
      if (ownershipEntityRefs.length === 0) {
        return { result: AuthorizeResult.DENY };
      }
      const entityRefs = await listOwnedEntityRefs({
        catalog: this.catalog,
        auth: this.auth,
        ownershipEntityRefs,
      });

      return createTodoConditionalDecision(
        request.permission,
        todoConditions.hasEntityRef({ entityRefs }),
      );
    }

    return { result: AuthorizeResult.ALLOW };
  }
}

export default createBackendModule({
  pluginId: 'permission',
  moduleId: 'catalog-owner-todos',
  register(reg) {
    reg.registerInit({
      deps: {
        auth: coreServices.auth,
        catalog: catalogServiceRef,
        policy: policyExtensionPoint,
      },
      async init({ auth, catalog, policy }) {
        policy.setPolicy(new CatalogOwnerTodoPolicy(catalog, auth));
      },
    });
  },
});
```

새 앱은 `@backstage/plugin-permission-backend-module-allow-all-policy`를 등록하는데, 권한 백엔드는 정책을 하나만 받는다.
`packages/backend/src/index.ts`에서 그 등록을 지우고 그 자리에 정책 모듈을 로드한다.

```ts
backend.add(import('./extensions/permissionsPolicyExtension'));
```

이 예시의 마지막 `ALLOW`는 대체하는 allow-all 정책의 동작과 같으므로 `todo.read`가 아닌 다른 권한은 모두 계속 허용된다.
앱이 이미 사용자 정의 정책을 쓰고 있다면 이 예시로 대체하지 않는다.
대신 그 정책에 `todo.read` 분기를 추가하고 다른 권한에 대한 기존 결정은 그대로 둔다.

정책은 이 결정을 내릴 때마다 카탈로그에 현재 소유자를 묻는다.
Component가 다른 Group으로 넘어가면 TODO 레코드를 갱신하지 않아도 접근 권한이 바뀐다.

### 6단계: TODO 생성 보호

새 TODO는 아직 존재하지 않으므로 앱이 `todo.read`를 적용할 수 없다.
대신 선택한 Component를 먼저 조회해 로그인한 사용자가 그 Component를 소유한 Group 중 하나에 속하는지 확인한다.
그런 뒤에 TODO를 만든다.

```ts title="plugins/todo-backend/src/router.ts"
router.post('/todos', async (req, res) => {
  const parsed = todoSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new InputError(parsed.error.toString());
  }

  const credentials = await httpAuth.credentials(req, { allow: ['user'] });
  const entity = await catalog.getEntityByRef(parsed.data.entityRef, {
    credentials,
  });
  if (!entity) {
    throw new NotFoundError('Entity not found');
  }

  // 읽기 정책과 같은 조회를 쓴다. 그러면 사용자가 만들 수 있는 것은
  // 모두 다시 읽을 수 있는 것이 되고, 플레이스홀더는 제외된다.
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

  const result = await todoList.createTodo(parsed.data, { credentials });
  res.status(201).json(result);
});
```

`rules.ts`에서 `listOwnedEntityRefs`를 내보내고, `@backstage/catalog-model`의 `stringifyEntityRef`와 함께 여기서 가져온다.
`userInfo: coreServices.userInfo`와 `auth: coreServices.auth`를 플러그인 의존성에 추가하고 둘 다 `createRouter`에 전달한다.

정책과 이 라우트가 같은 함수를 호출하므로, 생성이 받아들인 TODO는 항상 생성자가 다시 읽을 수 있는 TODO다.
이 함수는 카탈로그 장의 플레이스홀더를 제외하므로, 그 이름으로 Component를 등록한 사용자도 실제 Component에 할당된 적 없는 TODO에는 접근할 수 없다.
라우트는 요청 문자열이 아니라 불러온 엔티티의 정규 참조를 비교한다.
`component:legacy-todo-without-entity` 같은 축약형도 같은 Component로 해석되기 때문이다.

이 검사는 카탈로그의 Component에서 소유권을 읽는다.
TODO는 계속 `forEntityRef`만 저장하고 소유자의 사본을 따로 저장하지 않는다.
스캐폴더 같은 다른 기능은 로그인한 사용자의 아이덴티티를 함께 전달해야 이 생성 검사로 모든 진입 지점을 보호할 수 있다.

### 7단계: 소유자 기반 접근 확인

`ownedBy` 관계가 알려진 Group을 가리키는 컴포넌트를 사용한다.

게스트 프로바이더로 검사를 두 번에 나누어 실행한다.
먼저 게스트가 카탈로그의 `guest` User로 확인되게 한다. 이 User는 `guests` Group에 속한다.

```yaml title="app-config.local.yaml"
auth:
  providers:
    guest:
      userEntityRef: user:default/guest
```

소유자 검사에는 `group:default/guests`가 소유한 Component를 사용한다.
소유자가 아닌 경우의 검사에는 같은 설정을 소유권 참조가 없는 아이덴티티로 바꾼다.

```yaml title="app-config.local.yaml"
auth:
  providers:
    guest:
      userEntityRef: user:development/non-owner
      ownershipEntityRefs: []
```

설정을 바꿀 때마다 Backstage를 다시 시작하고 다시 로그인해 새 아이덴티티가 쓰이게 한다.
앱에 실제 로그인 아이덴티티가 이미 여러 개 있다면 게스트 설정을 바꾸는 대신 소유자와 소유자가 아닌 사용자를 사용한다.

1. 소유 Group의 구성원으로 로그인해 컴포넌트의 ref로 TODO를 만든다.
2. 컴포넌트의 **Todos** 탭을 열어 TODO가 보이는지 확인한다.
3. Group 밖의 사용자로 같은 페이지를 열어 TODO가 보이지 않는지 확인한다.
4. 소유자가 아닌 사용자로 TODO를 직접 요청해 접근이 거부되는지 확인한다.
5. 소유자가 아닌 사용자로 플러그인의 `/todo` 페이지를 열어 소유자의 TODO가 하나도 보이지 않는지 확인한다. 그런 다음 터미널에서 TODO를 나열한다.

   ```shell
   curl -i http://localhost:7007/api/todo/todos \
     -H "Authorization: Bearer $(curl -s http://localhost:7007/api/auth/guest/refresh | jq -r '.backstageIdentity.token')"
   ```

   응답은 `403` 또는 `{"items":[]}`다. 소유자의 TODO가 들어 있으면 안 된다.

6. 소유자가 아닌 사용자로 컴포넌트에 TODO를 만들어 보고 요청이 거부되는지 확인한다.
7. 컴포넌트의 소유 Group을 다른 Group으로 바꾸고 카탈로그 엔티티를 갱신한다.
   이전 소유자는 더 이상 TODO를 읽을 수 없고 새 소유 Group의 구성원은 읽을 수 있는지 확인한다.

마지막 검사는 TODO를 만들었다고 영구적인 접근 권한이 생기지 않는다는 것을 확인한다.
현재 카탈로그 소유권이 읽기와 생성을 모두 제어한다.

### 정리

권한 프레임워크에 `todo.read`가 todo 플러그인에서 무엇을 뜻하는지 알려 주었다.
이제 모든 라우트가 TODO 목록과 개별 TODO에 같은 규칙을 적용하고, 카탈로그의 현재 소유권이 누가 TODO를 읽거나 만들 수 있는지 결정한다.

TODO를 만들었다고 영구적인 접근 권한이 생기지는 않는다.
Component가 다른 소유 Group으로 넘어가면 접근 권한도 함께 넘어간다.

## 다음 단계

이제 TODO API에는 `forEntityRef`에 기반한 인가 규약이 하나 있다.
[검색](003-search.md)에서는 `todo.read`를 다시 사용해 권한이 없는 TODO가 검색 결과에서도 빠지게 한다.
