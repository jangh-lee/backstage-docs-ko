---
title: 카탈로그와 통합하기
slug: docs/golden-path/plugins/integrations/catalog
description: 플러그인을 Backstage 소프트웨어 카탈로그와 통합하는 방법
sidebar:
  label: 카탈로그
---

## 소프트웨어 카탈로그

### 소프트웨어 카탈로그란?

[소프트웨어 카탈로그](../../../features/software-catalog/index.md)는
조직의 소프트웨어, 팀, 사람을 담은 Backstage의 디렉터리다.
카탈로그의 각 항목을
[**엔티티**](../../../features/software-catalog/descriptor-format.md#overall-shape-of-an-entity)라고 한다.
예를 들어 서비스는
[Component 엔티티](../../../features/software-catalog/system-model.md#component)가 될 수 있고,
팀은 [Group 엔티티](../../../features/software-catalog/system-model.md#group)가 될 수 있다.

모든 엔티티에는 [엔티티 참조](../../../features/software-catalog/references.md)라는
고유한 주소가 있다. 엔티티 참조는 엔티티의 종류, 선택 사항인 네임스페이스, 이름을 합친 값이다.
예를 들어 `component:default/petstore`는 `petstore` Component를 가리킨다.

할 일 플러그인은 이 주소를 각 TODO에 저장해 TODO가 어느 카탈로그 엔티티에 관한 것인지 기록한다.
TODO는 계속 할 일 플러그인의 데이터베이스에 있고, 카탈로그에는 Component만 저장된다.

## 카탈로그 엔티티의 할 일 보여 주기

각 TODO에 엔티티 참조를 `forEntityRef`라는 필드로 저장한다. 사용자가 Component 페이지를 열면
프론트엔드가 `forEntityRef`가 그 Component를 가리키는 TODO를 할 일 백엔드에 요청한다.

### 사전 준비

이 가이드를 시작하기 전에 다음이 있어야 한다.

- [할 일 영속화하기](../backend/003-persistence.md)에서 만든, 데이터베이스 영속성이 있는 할 일 백엔드 플러그인.
- 할 일 API를 노출하는 `plugins/todo-backend/src/router.ts` 파일.
- 할 일 읽기와 쓰기를 맡는 `plugins/todo-backend/src/services/TodoListService.ts` 파일.
- `TodoList` 컴포넌트와 `plugins/todo/src/plugin.tsx` 파일이 있는 할 일 프론트엔드 플러그인.
- Backstage UI에서 열 수 있는, 소프트웨어 카탈로그의 엔티티 하나 이상.

### 개념 모델

소프트웨어 컴포넌트의 할 일을 추적하는 것이라고 생각하면 된다.

Backstage에서 소프트웨어 컴포넌트는 보통 개발자가 매일 작업하는 코드베이스나 서비스를 나타낸다.
예를 들어 `component:default/petstore`는 한 팀이 리포지터리에 커밋하는 서비스일 수 있다.
할 일 플러그인에 "새 인증 API로 마이그레이션"이라는 작업이 있다면, 이 작업은 따로 떨어진
할 일 목록에 있을 때보다 `petstore` 컴포넌트 페이지에 나타날 때 더 쓸모 있다.

이 연결을 만들려면 컴포넌트의 엔티티 참조를 할 일에 저장한다. 지금 `TodoListService.ts`는
각 할 일을 `id`, `title`, `createdBy`, `createdAt` 같은 필드로 저장한다. 이 가이드에서는
`forEntityRef` 필드를 하나 더 추가한다. 이 필드는 "이 할 일은 어느 소프트웨어 컴포넌트를 위한 것인가?"에 답한다.

```text
todo row
  id: todo-1
  title: Migrate to the new auth API
  createdBy: user:default/alice
  forEntityRef: component:default/petstore
```

카탈로그는 Component와 그 페이지를 맡고, 할 일 백엔드는 TODO 레코드를 맡는다.
`forEntityRef` 필드는 둘을 잇는 링크일 뿐이다. TODO는 Component를 가리키지만 카탈로그가
TODO를 저장하거나 관리할 필요는 없다.

### 결과 미리 보기

세 단계로 진행한다.

1. 할 일을 엔티티 참조와 연결한다.
2. 주어진 엔티티 참조의 할 일을 반환하는 라우트를 노출한다.
3. 엔티티 페이지의 탭으로 할 일을 렌더링한다.

끝나면 각 Component 페이지에 **Todos** 탭이 생긴다. 이 탭은 Component의 TODO를 보여 주고, 없으면 빈 상태 메시지를 보여 준다.

코드 조각에서 쓰는 카탈로그 패키지를 설치한다.

```shell
yarn workspace @internal/backstage-plugin-todo-backend add @backstage/catalog-model
yarn workspace @internal/backstage-plugin-todo add @backstage/catalog-model @backstage/plugin-catalog-react
```

### 1단계: 할 일을 엔티티 참조와 연결하기

플러그인이 TODO를 만들 때마다 엔티티 참조를 함께 저장한다.
기존 `createdBy` 필드는 "누가 이 TODO를 만들었는가?"에 답하고,
`forEntityRef`는 "이 TODO는 어느 Component에 관한 것인가?"에 답한다.

`@backstage/catalog-model`의 `stringifyEntityRef`로 카탈로그 엔티티를 일관된 형식의 참조로 바꾼다.
이 참조를 다시 `kind`, `namespace`, `name`으로 나눠야 할 때는 `parseEntityRef`를 쓴다.

[할 일 영속화하기](../backend/003-persistence.md)에서 소개한 `TodoItem` 인터페이스에 필드를 추가한다.

```diff title="plugins/todo-backend/src/services/TodoListService.ts"
 export interface TodoItem {
   title: string;
   id: string;
   createdBy: string;
+  forEntityRef: string; // 예: 'component:default/petstore'
   createdAt: string;
 }
```

데이터베이스에도 대응하는 컬럼을 추가한다. 앞선 장에서 이미 TODO를 만들었을 수 있다.
[Git에서 추적하는 할 일](../backend/004-reading-from-source.md)의 소스 동기화로 찾은 TODO는
발견된 Component를 이미 `entity_ref`로 저장하고 있으므로, 마이그레이션이 그 값을 새 컬럼으로 복사한다.
그 밖의 기존 TODO는 직접 만든 것이라 아직 Component가 없으므로, 실제 엔티티와 일치하지 않는
자리 표시자 참조를 받는다. 이런 행은 Component 페이지에 나타나지 않고, 소유권 기반 정책도
Component를 통해 이 행에 접근 권한을 줄 수 없다. 나타나게 하려면 나중에 실제 Component에 지정한다.

```js title="plugins/todo-backend/migrations/<timestamp>_add_for_entity_ref.js"
const existingTodoEntityRef = 'component:default/legacy-todo-without-entity';

exports.up = async knex => {
  await knex.schema.alterTable('todo', table => {
    table
      .string('for_entity_ref')
      .notNullable()
      .defaultTo(existingTodoEntityRef)
      .index();
  });

  // 스캔한 TODO는 출처 Component를 이미 기록하고 있다.
  await knex('todo')
    .whereNotNull('entity_ref')
    .update({ for_entity_ref: knex.ref('entity_ref') });
};

exports.down = async knex => {
  await knex.schema.alterTable('todo', table => {
    table.dropColumn('for_entity_ref');
  });
};
```

기본값은 예전에 직접 만든 행에 SQLite와 PostgreSQL 모두에서 유효한 참조를 준다.
아래의 생성 라우트는 새 TODO에 항상 `for_entity_ref`를 명시적으로 넣는다.

이전 장의 소스 동기화는 이 필드 없이 TODO를 만들므로, 스캔한 Component로 `forEntityRef`를 설정하게 한다.

```diff title="plugins/todo-backend/src/services/TodoListService.ts"
         discovered.push({
           todo: {
             id: crypto.randomUUID(),
             title: author?.trim() ? `${text} (comment by ${author.trim()})` : text,
             createdBy: options.credentials.principal.userEntityRef,
+            forEntityRef: entityRef,
             createdAt: new Date().toISOString(),
           },
```

`TodoListService`의 행 타입과 매퍼가 새 필드를 담도록 수정한다.

```diff title="plugins/todo-backend/src/services/TodoListService.ts"
 interface TodoDatabaseRow {
   title: string;
   id: string;
   created_by: string;
+  for_entity_ref: string;
   created_at: string;
 }

 private toDatabaseRow(todo: TodoItem): TodoDatabaseRow {
   return {
     id: todo.id,
     title: todo.title,
     created_by: todo.createdBy,
+    for_entity_ref: todo.forEntityRef,
     created_at: todo.createdAt,
   };
 }

 private fromDatabaseRow(row: TodoDatabaseRow): TodoItem {
   return {
     id: row.id,
     title: row.title,
     createdBy: row.created_by,
+    forEntityRef: row.for_entity_ref,
     createdAt: row.created_at,
   };
 }
```

백엔드가 TODO를 만들 때 `entityRef`를 필수이며 비어 있지 않은 값으로 만든다. 저장하기 전에
카탈로그에서 엔티티를 조회하고 `stringifyEntityRef`를 쓴다. 이렇게 하면 모든 TODO가 같은 형식으로
참조를 저장한다.

```diff title="plugins/todo-backend/src/router.ts"
 const todoSchema = z.object({
   title: z.string(),
-  entityRef: z.string().optional(),
+  entityRef: z.string().min(1),
 });
```

```diff title="plugins/todo-backend/src/services/TodoListService.ts"
+import { stringifyEntityRef } from '@backstage/catalog-model';

   async createTodo(
     input: {
       title: string;
-      entityRef?: string;
+      entityRef: string;
     },
     options: {
       credentials: BackstageCredentials<BackstageUserPrincipal>;
     },
   ): Promise<TodoItem> {
     let title = input.title;
+    let forEntityRef = input.entityRef;

     if (input.entityRef) {
       const entity = await this.#catalog.getEntityByRef(
         input.entityRef,
@@
       const entityDisplay = entity.metadata.title ?? input.entityRef;
       title = `[${entityDisplay}] ${input.title}`;
+      forEntityRef = stringifyEntityRef(entity);
     }

     const id = crypto.randomUUID();
@@
       title,
       id,
       createdBy,
+      forEntityRef,
       createdAt: new Date().toISOString(),
     };
```

단일 엔티티의 할 일을 반환하는 조회 메서드를 추가한다.

```ts title="plugins/todo-backend/src/services/TodoListService.ts"
async listTodosForEntity(request: {
  forEntityRef: string;
}): Promise<{ items: TodoItem[] }> {
  const rows = await this.#database('todo')
    .where({ for_entity_ref: request.forEntityRef })
    .select();

  return { items: rows.map(row => this.fromDatabaseRow(row)) };
}
```

데이터베이스에서 정확히 일치하는 조회가 동작하도록 모든 참조를 소문자 `kind:namespace/name` 형식으로 통일한다. TODO가 트래커, 코드 스캔, 체크리스트 파일에서도 들어온다면 각 TODO를 처음 저장할 때 Component 참조를 추가한다.

**이 단계가 끝나면 보이는 결과:** 플러그인이 만들거나 반환하는 모든 할 일에 이제 `forEntityRef`가 있다. 할 일을 `console.log`로 출력하거나 저장소를 직접 조회하면 레코드가 다음과 같아야 한다.

```json
{
  "id": "todo-1",
  "title": "Migrate to the new auth API",
  "createdBy": "user:default/alice",
  "forEntityRef": "component:default/petstore",
  "createdAt": "2026-05-27T12:00:00.000Z"
}
```

`forEntityRef`가 없거나 `undefined`이거나 행마다 대소문자가 다르면, 다음 단계로 넘어가기 전에 여기서 고친다. 다음 단계는 정확히 일치하는 값에 의존한다.

### 2단계: "이 엔티티의 할 일" 라우트 노출하기

Component 페이지에는 그 Component의 TODO를 반환하는 백엔드 호출이 하나 필요하다. 엔티티의 `kind`,
`namespace`, `name`을 URL의 서로 다른 부분에 넣는다. 이 라우트는 다음과 같이 동작한다.

1. URL에서 세 값을 읽는다.
2. 카탈로그에 해당 Component가 있는지 확인한다.
3. 엔티티 참조를 일관된 형식으로 만든다.
4. `forEntityRef`가 일치하는 TODO를 반환한다.

먼저 플러그인 설정에 카탈로그 서비스를 추가한다.

```diff title="plugins/todo-backend/src/plugin.ts"
+import { catalogServiceRef } from '@backstage/plugin-catalog-node';

 // ...

       deps: {
         httpAuth: coreServices.httpAuth,
         httpRouter: coreServices.httpRouter,
+        catalog: catalogServiceRef,
         todoList: todoListServiceRef,
       },
-      async init({ httpAuth, httpRouter, todoList }) {
+      async init({ httpAuth, httpRouter, catalog, todoList }) {
         httpRouter.use(
           await createRouter({
             httpAuth,
+            catalog,
             todoList,
           }),
         );
```

```ts
// plugins/todo-backend/src/router.ts
/* highlight-add-start */
import { catalogServiceRef } from '@backstage/plugin-catalog-node';
import { stringifyEntityRef } from '@backstage/catalog-model';
/* highlight-add-end */

export async function createRouter({
  httpAuth,
  catalog,
  todoList,
}: {
  httpAuth: HttpAuthService;
  /* highlight-add-start */
  catalog: typeof catalogServiceRef.T;
  /* highlight-add-end */
  todoList: typeof todoListServiceRef.T;
}): Promise<express.Router> {
  const router = Router();
  router.use(express.json());

  /* highlight-add-start */
  router.get('/todos/by-entity/:kind/:namespace/:name', async (req, res) => {
    const credentials = await httpAuth.credentials(req);
    const { kind, namespace, name } = req.params;

    const entity = await catalog.getEntityByRef(
      { kind, namespace, name },
      { credentials },
    );
    if (!entity) {
      res.status(404).json({ error: 'Entity not found' });
      return;
    }

    const result = await todoList.listTodosForEntity({
      forEntityRef: stringifyEntityRef(entity),
    });
    res.json(result);
  });
  /* highlight-add-end */

  // ... 기존 라우트 ...

  return router;
}
```

카탈로그 조회는 Component가 있는지 확인한다. 또 줄여 쓰거나 대소문자가 다른 입력을
`component:default/petstore` 같은 일관된 참조로 바꾼다. 카탈로그에는 여전히 Component만 저장되고,
일치하는 TODO는 할 일 데이터베이스에 저장된다.

**이 단계가 끝나면 보이는 결과:** `yarn start`를 실행한 상태에서 새 라우트를 호출한다.
아래 명령은 로컬 게스트 사용자로 로그인해 Backstage 토큰을 받고, 그 토큰으로 TODO를 요청한다.

```shell
curl http://localhost:7007/api/todo/todos/by-entity/component/default/petstore \
  -H "Authorization: Bearer $(curl -s http://localhost:7007/api/auth/guest/refresh | jq -r '.backstageIdentity.token')"
```

출력은 다음과 비슷하다.

```json
{
  "items": [
    {
      "id": "todo-1",
      "title": "Migrate to the new auth API",
      "createdBy": "user:default/alice",
      "forEntityRef": "component:default/petstore",
      "createdAt": "2026-05-27T12:00:00.000Z"
    }
  ]
}
```

TODO가 없는 Component의 응답은 `{"items":[]}`이고, 없는 Component의 응답은 `404 Entity not found`다. `403` 응답은 로그인한 사용자가 그 Component를 읽을 수 없다는 뜻이다.

### 3단계: 엔티티 페이지에 할 일 렌더링하기

프론트엔드에서는 `useEntity`가 사용자가 보고 있는 Component 페이지를 제공한다. 그 Component의 참조를 만들어 새 할 일 라우트를 호출한다. 아래 컴포넌트는 로딩 중에는 진행 표시를, 요청이 실패하면 오류를, TODO가 없으면 빈 상태 메시지를, 그 밖에는 TODO 목록을 보여 준다.

```tsx
// plugins/todo/src/components/EntityTodoContent.tsx
import {
  EmptyState,
  Progress,
  ResponseErrorPanel,
} from '@backstage/core-components';
import { parseEntityRef, stringifyEntityRef } from '@backstage/catalog-model';
import { fetchApiRef, useApi } from '@backstage/frontend-plugin-api';
import { useEntity } from '@backstage/plugin-catalog-react';
import useAsync from 'react-use/esm/useAsync';
import { TodoList, type TodoItem } from './TodoList';

export const EntityTodoContent = () => {
  const { entity } = useEntity();
  const { fetch } = useApi(fetchApiRef);

  const entityRef = stringifyEntityRef(entity);
  const {
    value: todos,
    loading,
    error,
  } = useAsync(async (): Promise<TodoItem[]> => {
    const { kind, namespace, name } = parseEntityRef(entityRef);
    const response = await fetch(
      `plugin://todo/todos/by-entity/${encodeURIComponent(
        kind,
      )}/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}`,
    );

    if (!response.ok) {
      throw new Error(
        `Failed to fetch todos: ${response.status} ${response.statusText}`,
      );
    }

    const data = await response.json();
    return data.items;
  }, [entityRef, fetch]);

  if (loading) return <Progress />;
  if (error) return <ResponseErrorPanel error={error} />;
  if (!todos?.length) {
    return <EmptyState missing="data" title="No todos for this entity" />;
  }

  return <TodoList todos={todos} />;
};
```

컴포넌트가 준비되면
[`EntityContentBlueprint`](../../../frontend-system/building-plugins/03-common-extension-blueprints.md)를
내보내고 플러그인에 등록한다.

```diff title="plugins/todo/src/plugin.tsx"
+import { EntityContentBlueprint } from '@backstage/plugin-catalog-react/alpha';

 // ...

+export const todoEntityContent = EntityContentBlueprint.make({
+  params: {
+    path: 'todos',
+    title: 'Todos',
+    loader: () =>
+      import('./components/EntityTodoContent').then(m => (
+        <m.EntityTodoContent />
+      )),
+  },
+});
+
 export const todoPlugin = createFrontendPlugin({
   pluginId: 'todo',
-  extensions: [page],
+  extensions: [page, todoEntityContent],
  routes: {
    root: rootRouteRef,
  },
});
```

**이 단계가 끝나면 보이는 결과:** `yarn start`로 예제 앱을 시작하고 카탈로그에서 아무 컴포넌트(예: `/catalog/default/component/petstore`)를 열면 엔티티 헤더에 **Todos** 탭이 나타나야 한다.

- 할 일이 있는 엔티티에서는 탭에 목록이 나타난다.
- 할 일이 없는 엔티티에서는 오류나 빈 페이지 대신 "No todos for this entity"가 나타난다.
- 다른 엔티티로 이동하면 그 엔티티의 할 일을 불러와야 한다.

탭이 보이지 않으면 `todoEntityContent`가 플러그인의 `extensions` 배열에 들어 있는지 확인한다. 탭은 있는데 비어 있으면 TODO 레코드의 `forEntityRef`를 카탈로그 URL에 나타난 Component 참조와 비교한다.

### 지금까지 한 일

엔티티 참조를 `forEntityRef`에 저장해 각 TODO를 카탈로그 Component와 연결했다.
이제 할 일 백엔드가 Component 하나의 TODO를 반환할 수 있고, 프론트엔드는 그 Component 페이지의
**Todos** 탭에 TODO를 보여 준다.

역할은 분명하게 나뉜다. 카탈로그는 Component를, 할 일 플러그인은 TODO 레코드를 맡는다.

### 더 읽을거리

이 가이드는 TODO를 할 일 플러그인에 두고 각 TODO에 카탈로그 엔티티 참조만 저장한다.
플러그인에 따라 카탈로그를 더 깊이 사용자 정의해야 할 수 있다. 필요할 때 다음 전문 가이드를 읽는다.

- [어노테이션](../../../features/software-catalog/descriptor-format.md#annotations-optional):
  기존 카탈로그 엔티티에 플러그인 전용 정보를 추가한다.
- [사용자 정의 프로세서](../../../features/software-catalog/external-integrations/processors.md):
  카탈로그가 엔티티 데이터를 읽을 때 데이터를 검사하거나 바꾼다.
- [모델 확장하기](../../../features/software-catalog/extending-the-model.md):
  새 종류의 카탈로그 엔티티를 추가한다.
