---
title: 검색과 통합
slug: docs/golden-path/plugins/integrations/search
description: 비공개 결과를 노출하지 않고 플러그인 데이터를 검색 가능하게 만들기
sidebar:
  label: 검색
---

## 검색

### Backstage 검색이란?

[Backstage 검색](../../../features/search/README.md)은 여러 Backstage 플러그인의 정보를 검색창 하나로 찾게 해 준다.
검색 대상 항목 하나를 [**문서**](../../../features/search/concepts.md#documents-and-indices)라고 한다.
이 가이드에서는 TODO 하나가 문서 하나가 된다.

검색은 문서를 [검색 인덱스](../../../features/search/concepts.md#documents-and-indices)에 저장한다.
빠른 텍스트 검색을 위해 만든 데이터베이스와 비슷하다.
[**콜레이터(collator)**](../../../features/search/concepts.md#collators)는 플러그인의 데이터를 그 인덱스로 복사하는 작은 백엔드 프로세스다.
[프론트엔드 결과 컴포넌트](../../../features/search/how-to-guides.md#how-to-render-search-results-using-extensions)는 검색 결과에서 각 일치 항목이 어떻게 보일지 정한다.

이 가이드는 다음 경로를 추가한다.

```text
TODOs in the todo backend
  -> TODO collator copies them into Search
  -> user searches
  -> todo.read removes results the user may not see
```

검색은 검색할 때마다 todo 백엔드에 묻지 않는다.
콜레이터가 모든 TODO를 미리 인덱스로 복사해 둔다.
검색은 일치 항목을 보여주기 전에 [권한](002-permissions.md)에서 만든 `todo.read` 권한으로 로그인한 사용자가 그 TODO를 읽을 수 있는지 확인한다.

## TODO 인덱싱

### 사전 준비

시작하기 전에 다음을 확인한다.

- [권한](002-permissions.md)을 마친다.
- 소유자에게 보이는 TODO를 하나 이상, 눈에 띄는 제목으로 준비한다.

### 진행 내용

다음 작업을 한다.

1. 검색 안에서 TODO가 어떤 모습인지 정의한다.
2. 검색 콜레이터에 TODO를 전달하는 백엔드 라우트를 추가한다.
3. 콜레이터를 만들고 등록한다.
4. 각 TODO 결과에 `todo.read`를 적용하도록 검색에 알린다.
5. 검색 결과에서 TODO 일치 항목이 어떻게 보일지 정한다.
6. 소유자와 소유자가 아닌 사용자로 검색을 테스트한다.

`@internal/backstage-plugin-todo-common` 패키지는 [권한](002-permissions.md)에서 만든 것이다.
검색 백엔드 모듈을 만든다.

```shell
yarn new --select backend-plugin-module --option pluginId=search
```

안내가 나오면 모듈 이름을 `todo`로 정한다. 필요한 패키지를 설치한다.

```shell
yarn workspace @internal/backstage-plugin-todo-common add @backstage/plugin-search-common
yarn workspace @internal/backstage-plugin-search-backend-module-todo add @backstage/catalog-model @backstage/plugin-search-backend-node @backstage/plugin-search-common @internal/backstage-plugin-todo-common
yarn workspace @internal/backstage-plugin-todo add @backstage/plugin-search-react @internal/backstage-plugin-todo-common
```

### 1단계: 문서 유형 정의

콜레이터는 `IndexableDocument` 객체를 내보낸다.
검색과 결과 컴포넌트에 필요한 TODO 전용 필드를 추가한다.

```ts title="plugins/todo-common/src/TodoSearchDocument.ts"
import type { IndexableDocument } from '@backstage/plugin-search-common';

export interface TodoSearchDocument extends IndexableDocument {
  id: string;
  forEntityRef: string;
  createdAt: string;
}

export const TODO_SEARCH_TYPE = 'todo';
```

타입과 상수를 `plugins/todo-common/src/index.ts`에서 내보낸다.
백엔드와 프론트엔드가 모두 이를 가져다 써서 TODO 검색 문서의 이름과 형태를 일치시킨다.

### 2단계: 인덱싱을 위해 TODO 노출

콜레이터는 TODO를 검색으로 복사하기 전에 모든 TODO를 읽을 방법이 필요하다.
요청은 로그인한 사용자가 아니라 검색 백엔드에서 오므로 서비스 자격 증명만 받는다.
서비스 주체만으로는 충분하지 않다.
모든 백엔드 플러그인과 todo 플러그인을 호출할 수 있는 모든 외부 액세스 토큰도 조건을 충족해 비공개 TODO를 읽을 수 있기 때문이다.
플러그인 간 토큰은 백엔드가 서명하고 호출한 플러그인의 ID를 담고 있으므로, 호출자가 `search` 플러그인인지도 함께 확인한다.

```ts title="plugins/todo-backend/src/router.ts"
import { NotAllowedError } from '@backstage/errors';

router.get('/todos/index', async (req, res) => {
  const credentials = await httpAuth.credentials(req, { allow: ['service'] });
  if (credentials.principal.subject !== 'plugin:search') {
    throw new NotAllowedError('Only the search plugin may index TODOs');
  }
  res.json(await todoList.listTodos());
});
```

이 검사만으로는 모든 [외부 액세스](../../../auth/service-to-service-auth.md) 토큰을 걸러내지 못한다.
JWKS 토큰의 subject에는 `external:` 접두사가 붙지만, `static`과 `legacy` 토큰은 설정의 `subject` 값을 그대로 쓴다.
`subject: plugin:search`로 설정한 static 토큰은 이 검사를 통과한다.
앱에 외부 액세스를 설정한다면 모든 항목에 `todo` 플러그인을 제외한 비어 있지 않은 `accessRestrictions` 허용 목록을 지정해야 한다.
그래야 그 토큰이 이 라우트에 닿기 전에 거부된다.
빈 `accessRestrictions: []`는 접근을 거부하지 않는다.
설정이 없는 것으로 취급되어 토큰은 제한 없이 유지된다.
`plugin:`으로 시작하는 외부 액세스 subject는 절대 설정하지 않는다.

이 라우트는 스캐폴딩된 `router.get('/todos/:id', ...)` 라우트보다 먼저 등록한다.
Express는 등록한 순서대로 라우트를 매칭하므로 파라미터가 있는 라우트가 앞에 있으면 `/todos/index`를 ID가 `index`인 TODO로 가로채고, 인덱싱 핸들러는 실행되지 않는다.

이 라우트를 프론트엔드에서 사용하지 않는다.
비공개 TODO를 포함한 모든 TODO를 검색에 반환하기 때문이다.
검색은 사용자에게 일치 항목을 반환하기 전에 `todo.read`를 적용한다.

### 3단계: 콜레이터 작성

```ts title="plugins/search-backend-module-todo/src/TodoCollatorFactory.ts"
import { Readable } from 'node:stream';
import type {
  AuthService,
  DiscoveryService,
} from '@backstage/backend-plugin-api';
import { parseEntityRef } from '@backstage/catalog-model';
import type { DocumentCollatorFactory } from '@backstage/plugin-search-common';
import {
  TODO_SEARCH_TYPE,
  type TodoSearchDocument,
} from '@internal/backstage-plugin-todo-common';

type TodoListResponse = {
  items: {
    id: string;
    title: string;
    forEntityRef: string;
    createdAt: string;
  }[];
};

export class TodoCollatorFactory implements DocumentCollatorFactory {
  readonly type = TODO_SEARCH_TYPE;

  constructor(
    private readonly options: {
      auth: AuthService;
      discovery: DiscoveryService;
    },
  ) {}

  async getCollator(): Promise<Readable> {
    return Readable.from(this.execute());
  }

  private async *execute(): AsyncGenerator<TodoSearchDocument> {
    const { items } = await this.listTodos();

    for (const todo of items) {
      const { kind, namespace, name } = parseEntityRef(todo.forEntityRef);
      yield {
        id: todo.id,
        title: todo.title,
        text: `TODO for ${todo.forEntityRef}`,
        location: `/catalog/${namespace}/${kind}/${name}/todos?${new URLSearchParams(
          { todo: todo.id },
        )}`,
        forEntityRef: todo.forEntityRef,
        createdAt: todo.createdAt,
      };
    }
  }

  private async listTodos(): Promise<TodoListResponse> {
    const baseUrl = await this.options.discovery.getBaseUrl('todo');
    const { token } = await this.options.auth.getPluginRequestToken({
      onBehalfOf: await this.options.auth.getOwnServiceCredentials(),
      targetPluginId: 'todo',
    });
    const response = await fetch(`${baseUrl}/todos/index`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      throw new Error(
        `Failed to fetch TODOs: ${response.status} ${response.statusText}`,
      );
    }
    return response.json();
  }
}
```

결과의 location은 카탈로그 장에서 추가한 참조 엔티티의 **Todos** 탭을 연다.
`todo` 쿼리 파라미터는 모든 TODO에 고유한 location을 부여한다.
검색은 location을 문서 키로 쓰므로 location이 같은 TODO끼리는 서로 덮어쓰게 된다.

### 4단계: 콜레이터와 권한 등록

`todo.read` 권한을 콜레이터가 만드는 문서에 연결한다.
이렇게 하면 검색이 TODO 결과를 보여주기 전에 어떤 권한을 확인해야 하는지 알게 된다.

```diff title="plugins/search-backend-module-todo/src/TodoCollatorFactory.ts"
+import { todoReadPermission } from '@internal/backstage-plugin-todo-common';

 export class TodoCollatorFactory implements DocumentCollatorFactory {
   readonly type = TODO_SEARCH_TYPE;
+  readonly visibilityPermission = todoReadPermission;

   // ...

       yield {
         id: todo.id,
         title: todo.title,
         text: `TODO for ${todo.forEntityRef}`,
         location: `/catalog/${namespace}/${kind}/${name}/todos?${new URLSearchParams({ todo: todo.id })}`,
         forEntityRef: todo.forEntityRef,
         createdAt: todo.createdAt,
+        authorization: { resourceRef: todo.id },
       };
```

콜레이터를 검색에 등록하고 실행 주기를 정한다.

```ts title="plugins/search-backend-module-todo/src/module.ts"
import {
  coreServices,
  createBackendModule,
} from '@backstage/backend-plugin-api';
import { searchIndexRegistryExtensionPoint } from '@backstage/plugin-search-backend-node/alpha';
import { TodoCollatorFactory } from './TodoCollatorFactory';

export const searchModuleTodo = createBackendModule({
  pluginId: 'search',
  moduleId: 'todo',
  register(env) {
    env.registerInit({
      deps: {
        auth: coreServices.auth,
        discovery: coreServices.discovery,
        scheduler: coreServices.scheduler,
        indexRegistry: searchIndexRegistryExtensionPoint,
      },
      async init({ auth, discovery, scheduler, indexRegistry }) {
        indexRegistry.addCollator({
          schedule: scheduler.createScheduledTaskRunner({
            frequency: { minutes: 10 },
            timeout: { minutes: 5 },
            initialDelay: { seconds: 30 },
          }),
          factory: new TodoCollatorFactory({ auth, discovery }),
        });
      },
    });
  },
});
```

`yarn new`가 이미 모듈을 `packages/backend/src/index.ts`에 추가했다.
이 줄이 있는지 확인하고 없을 때만 추가한다.
같은 모듈을 두 번 등록하면 백엔드가 시작되지 않는다.

```ts
backend.add(import('@internal/backstage-plugin-search-backend-module-todo'));
```

### 5단계: TODO 결과 렌더링

검색 결과에 TODO를 표시하는 컴포넌트를 만든다.

```tsx title="plugins/todo/src/components/TodoSearchResultListItem.tsx"
import { Link } from '@backstage/core-components';
import type { BaseSearchResultListItemProps } from '@backstage/plugin-search-react/alpha';
import type { TodoSearchDocument } from '@internal/backstage-plugin-todo-common';

export function TodoSearchResultListItem({
  result,
}: BaseSearchResultListItemProps) {
  const todo = result as TodoSearchDocument | undefined;
  if (!todo) {
    return null;
  }

  return (
    <div>
      <Link to={todo.location}>{todo.title}</Link>
      <div>{todo.forEntityRef}</div>
    </div>
  );
}
```

TODO 프론트엔드 플러그인에 등록한다.

```ts title="plugins/todo/src/plugin.tsx"
import { SearchResultListItemBlueprint } from '@backstage/plugin-search-react/alpha';
import { TODO_SEARCH_TYPE } from '@internal/backstage-plugin-todo-common';

export const todoSearchResultListItem = SearchResultListItemBlueprint.make({
  params: {
    predicate: result => result.type === TODO_SEARCH_TYPE,
    component: () =>
      import('./components/TodoSearchResultListItem').then(
        m => m.TodoSearchResultListItem,
      ),
  },
});

export const todoPlugin = createFrontendPlugin({
  pluginId: 'todo',
  extensions: [page, todoEntityContent, todoSearchResultListItem],
  routes: { root: rootRouteRef },
});
```

### 6단계: 검색 확인

1. Backstage를 시작하고, 테스트 Group이 소유한 컴포넌트에 눈에 띄는 제목의 TODO를 만든다.
2. 콜레이터가 처음 실행될 때까지 기다린다. 위 스케줄에서는 약 30초 뒤에 시작한다.
3. Group 구성원으로 로그인해 그 제목을 검색한다.
4. TODO 결과가 나타나고 컴포넌트의 **Todos** 탭이 열리는지 확인한다.
5. 소유자가 아닌 사용자로 로그인해 같은 검색을 반복한다.
6. 보호된 TODO가 나타나지 않는지 확인한다.

두 사용자 모두 결과가 보이지 않으면 검색 백엔드 로그에서 TODO 콜레이터의 오류를 확인한다.
두 사용자 모두 결과가 보이면 콜레이터가 `todoReadPermission`을 쓰고 있고 `authorization.resourceRef`가 TODO ID로 설정되어 있는지 확인한다.
이 두 값이 각 검색 문서를 권한 장에서 만든 권한에 연결한다.

### 정리

TODO를 검색 문서로 정의하고, 이를 검색 인덱스로 복사하는 콜레이터를 추가했다.
각 문서는 `todo.read`에 연결되며, TODO 결과 컴포넌트는 일치하는 TODO가 검색 페이지에 어떻게 보일지 정한다.

이제 소유자는 검색으로 자신의 TODO를 찾을 수 있고, 다른 사용자에게는 보호된 결과가 보이지 않는다.

## 더 읽을거리

프로덕션 확장, 페이지네이션, 데코레이터 파이프라인, 엔진 선택, 스케줄 조정은 [검색 개념](../../../features/search/concepts.md), [콜레이터](../../../features/search/collators.md), [검색 엔진](../../../features/search/search-engines.md)을 참고한다.
