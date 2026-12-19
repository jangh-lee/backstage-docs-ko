---
title: 5. 인가가 적용된 프론트엔드 컴포넌트
description: 프론트엔드 컴포넌트를 인가 뒤에 두는 방법
---

이전 절에서는 권한 프레임워크로 플러그인의 백엔드 API 라우트를 보호하는 방법을 배웠다. 표시할 데이터를 반환하는 대부분의 라우트(예: `GET /todos` 라우트)는 백엔드가 빈 목록이나 `404`를 반환하면 되므로 프론트엔드를 추가로 바꿀 필요가 없다. 하지만 상태를 변경하는 동작을 일으키는 UI 요소는 사용자에게 권한이 없을 때 숨기거나 비활성화하는 것이 일반적이다.

todo 목록 애플리케이션의 "Add" 버튼을 예로 들어 보자. 사용자가 이 버튼을 누르면 프론트엔드가 백엔드의 `/todos` 라우트에 `POST` 요청을 보낸다. 사용자가 todo를 추가하려 하지만 인가되지 않았다면, 동작을 실행해 오류를 마주하기 전까지는 이를 알 방법이 없다. 이는 좋지 않은 사용자 경험이다. add 버튼을 비활성화하면 더 나아진다.

:::note

프론트엔드 컴포넌트를 인가 뒤에 두는 것은 백엔드 라우트를 인가 뒤에 두는 일을 대신할 수 없다. 프론트엔드의 인가 확인은 사용자 경험을 개선하기 위해 해당 백엔드 인가에 _더해_ 써야 한다. 백엔드 라우트를 인가 뒤에 두지 않으면, 해당 프론트엔드 컴포넌트를 비활성화했더라도 악의적인 사용자가 그 라우트에 요청을 보낼 수 있다.

:::

## `usePermission` 사용

먼저 필요한 패키지를 추가한다.

```bash
$ yarn workspace @internal/plugin-todo-list \
  add @backstage/plugin-permission-react @internal/plugin-todo-list-common
```

`plugins/todo-list/src/components/TodoListPage/TodoListPage.tsx`에서 다음과 같이 변경한다.

```tsx title="plugins/todo-list/src/components/TodoListPage/TodoListPage.tsx"
import {
  alertApiRef,
  discoveryApiRef,
  fetchApiRef,
  useApi,
} from '@backstage/core-plugin-api';
/* highlight-add-start */
import { usePermission } from '@backstage/plugin-permission-react';
import { todoListCreatePermission } from '@internal/plugin-todo-list-common';
/* highlight-add-end */

function AddTodo({ onAdd }: { onAdd: (title: string) => any }) {
  const title = useRef('');
  /* highlight-add-next-line */
  const { loading: loadingPermission, allowed: canAddTodo } = usePermission({
    permission: todoListCreatePermission,
  });

  return (
    <>
      <Typography variant="body1">Add todo</Typography>
      <Box
        component="span"
        alignItems="flex-end"
        display="flex"
        flexDirection="row"
      >
        <TextField
          placeholder="Write something here..."
          onChange={e => (title.current = e.target.value)}
        />
        {/* highlight-remove-start */}
        <Button variant="contained" onClick={handleAdd}>
          Add
        </Button>
        {/* highlight-remove-end */}
        {/* highlight-add-start */}
        {!loadingPermission && (
          <Button
            disabled={!canAddTodo}
            variant="contained"
            onClick={() => onAdd(title.current)}
          >
            Add
          </Button>
        )}
        {/* highlight-add-end */}
      </Box>
    </>
  );
}
```

여기서는 [`usePermission` 훅](https://backstage.io/api/stable/functions/_backstage_plugin-permission-react.usePermission.html)으로 권한 정책과 통신해, 이 사용자가 todo 목록 항목을 만들 수 있는지에 대한 결정을 받는다.

이렇게 간단하다. 정책을 바꿔 비활성화된 버튼을 테스트해 보자. [시작하기](../getting-started.md) 단계에서 만든 권한 정책 모듈의 `CustomPolicy` 클래스를 수정한다.

```ts
if (isPermission(request.permission, todoListCreatePermission)) {
  return {
    /* highlight-remove-next-line */
    result: AuthorizeResult.ALLOW,
    /* highlight-add-next-line */
    result: AuthorizeResult.DENY,
  };
}
```

이제 프론트엔드에서 todo 항목을 만들 수 없다.

## `RequirePermission` 사용

비활성화 상태를 보여 주는 것이 사용자에게 도움이 되는 신호일 수 있지만, 요소를 숨기는 편이 나은 경우도 있다. 이럴 때는 제공되는 [`RequirePermission` 컴포넌트](https://backstage.io/api/stable/functions/_backstage_plugin-permission-react.RequirePermission.html)를 쓸 수 있다.

```tsx title="plugins/todo-list/src/components/TodoListPage/TodoListPage.tsx"
import {
  alertApiRef,
  discoveryApiRef,
  fetchApiRef,
  useApi,
} from '@backstage/core-plugin-api';
/* highlight-remove-next-line */
import { usePermission } from '@backstage/plugin-permission-react';
/* highlight-add-next-line */
import { RequirePermission } from '@backstage/plugin-permission-react';
import { todoListCreatePermission } from '@internal/plugin-todo-list-common';

export const TodoListPage = () => {
  // ..
  <Grid container spacing={3} direction="column">
    {/* highlight-remove-start */}
    <Grid item>
      <AddTodo onAdd={handleAdd} />
    </Grid>
    {/* highlight-remove-end */}
    {/* highlight-add-start */}
    <RequirePermission permission={todoListCreatePermission} errorPage={<></>}>
      <Grid item>
        <AddTodo onAdd={handleAdd} />
      </Grid>
    </RequirePermission>
    {/* highlight-add-end */}
    <Grid item>
      <TodoList key={key} onEdit={setEdit} />
    </Grid>
  </Grid>;
};

function AddTodo({ onAdd }: { onAdd: (title: string) => any }) {
  const title = useRef('');
  /* highlight-remove-next-line */
  const { loading: loadingPermission, allowed: canAddTodo } = usePermission({
    permission: todoListCreatePermission,
  });

  return (
    <>
      <Typography variant="body1">Add todo</Typography>
      <Box
        component="span"
        alignItems="flex-end"
        display="flex"
        flexDirection="row"
      >
        <TextField
          placeholder="Write something here..."
          onChange={e => (title.current = e.target.value)}
        />
        {/* highlight-remove-start */}
        {!loadingPermission && (
          <Button
            disabled={!canAddTodo}
            variant="contained"
            onClick={() => onAdd(title.current)}
          >
            Add
          </Button>
        )}
        {/* highlight-remove-end */}
        {/* highlight-add-start */}
        <Button variant="contained" onClick={() => onAdd(title.current)}>
          Add
        </Button>
        {/* highlight-add-end */}
      </Box>
    </>
  );
}
```

이제 todo 목록 항목을 추가하는 컴포넌트가 아예 렌더링되지 않는다. 성공이다!

`RequirePermission`으로 라우트 접근을 막을 수도 있다. `packages/app/src/App.tsx`에서는 다음과 같이 쓴다.

```tsx title="packages/app/src/App.tsx"
/* highlight-add-start */
import { RequirePermission } from '@backstage/plugin-permission-react';
import { todoListCreatePermission } from '@internal/plugin-todo-list-common';
/* highlight-add-end */

const routes = (
  <FlatRoutes>
    <Route path="/search" element={<SearchPage />}>
      {searchPage}
    </Route>
    <Route path="/settings" element={<UserSettingsPage />} />
    {/* highlight-add-next-line */}
    <Route path="/todo-list" element={
      {/* You might want to create a "read" permission for this, we are just using this one as an example */}
      {/* highlight-add-start */}
      <RequirePermission permission={todoListCreatePermission}>
        <TodoListPage />
      </RequirePermission>
      {/* highlight-add-end */}
    }>
      {/* ... */}
    </Route>
  </FlatRoutes>
);
```

이제 `https://localhost:3000/todo-list`로 이동하려 할 때 권한이 없으면 오류 페이지가 나온다.
