---
title: 4. 페이지네이션된 데이터 접근 인가
description: Backstage 플러그인에서 페이지네이션된 데이터에 대한 접근을 인가하는 방법을 설명한다
---

`GET /todos`를 인가하는 일은 update 엔드포인트와 비슷하다. 각 리소스의 특성을 근거로 접근을 인가할 수 있어야 하기 때문이다. 다만 이 엔드포인트에서는 리소스 목록을 인가해야 한다.

한 가지 방법은 배치 기능으로 모든 todo를 인가한 다음, 결정이 `ALLOW`인 항목만 반환하는 것이다.

```ts
router.get('/todos', async (req, res) => {
  /* highlight-add-next-line */
  const credentials = await httpAuth.credentials(req, { allow: ['user'] });

  /* highlight-remove-next-line */
  res.json(getAll());
  /* highlight-add-start */
  const items = getAll();
  const decisions = await permissions.authorize(
    items.map(({ id }) => ({
      permission: todoListReadPermission,
      resourceRef: id,
    })),
    { credentials },
  );

  const filteredItems = decisions.filter(
    decision => decision.result === AuthorizeResult.ALLOW,
  );
  res.json(filteredItems);
  /* highlight-add-end */
});
```

이 방식은 단순한 경우에는 동작하지만 단점이 있다. 모든 요소를 먼저 가져와서 하나씩 인가해야 한다. 그러면 지금은 데이터 소스가 처리하는 페이지네이션 같은 문제를 플러그인 구현이 처리해야 한다.

이런 상황을 피하도록 권한 프레임워크는 데이터 소스 자체에서 항목을 필터링하는 기능을 지원한다. 이 튜토리얼에서는 그 동작을 쓰는 데 필요한 단계를 설명한다.

:::note

이런 방식으로 인가 필터링을 하려면 데이터 소스가 필터를 AND, OR, NOT 연산자로 논리적으로 결합할 수 있어야 한다. 권한 프레임워크가 반환하는 조건부 결정은 [중첩 객체](https://backstage.io/api/stable/types/_backstage_plugin-permission-common.PermissionCriteria.html)로 조건을 결합한다. 필터 API를 처음부터 구현한다면 상호 운용이 쉽도록 같은 형태를 쓰기를 권장한다. 그렇지 않다면 중첩 객체를 자체 형식으로 변환하는 함수를 구현해야 한다.

:::

## 읽기 권한 만들기

플러그인에 권한을 하나 더 추가한다.

```ts title="plugins/todo-list-backend/src/service/permissions.ts"
import { createPermission } from '@backstage/plugin-permission-common';

export const TODO_LIST_RESOURCE_TYPE = 'todo-item';

export const todoListCreatePermission = createPermission({
  name: 'todo.list.create',
  attributes: { action: 'create' },
});

export const todoListUpdatePermission = createPermission({
  name: 'todo.list.update',
  attributes: { action: 'update' },
  resourceType: TODO_LIST_RESOURCE_TYPE,
});

/* highlight-add-start */
export const todoListReadPermission = createPermission({
  name: 'todos.list.read',
  attributes: { action: 'read' },
  resourceType: TODO_LIST_RESOURCE_TYPE,
});
/* highlight-add-end */

export const todoListPermissions = [
  todoListCreatePermission,
  todoListUpdatePermission,
  /* highlight-add-start */
  todoListReadPermission,
  /* highlight-add-end */
];
```

## 조건부 정책 결정 사용

평소처럼 새 권한을 포함하도록 권한 통합을 먼저 수정한다.

```ts title="plugins/todo-list-backend/src/plugin.ts"
import {
  TODO_LIST_RESOURCE_TYPE,
  todoListCreatePermission,
  todoListUpdatePermission,
  /* highlight-add-next-line */
  todoListReadPermission,
} from '@internal/plugin-todo-list-common';

// ...

permissionsRegistry.addResourceType({
  resourceRef: todoListPermissionResourceRef,
  /* highlight-remove-next-line */
  permissions: [todoListCreatePermission, todoListUpdatePermission],
  /* highlight-add-next-line */
  permissions: [
    todoListCreatePermission,
    todoListUpdatePermission,
    todoListReadPermission,
  ],
  rules: Object.values(rules),
  getResources: async resourceRefs => {
    return Promise.all(resourceRefs.map(getTodo));
  },
});
```

지금까지는 결과를 반환하기 전에 조건부 결정을 평가하는 `PermissionsService.authorize` 메서드만 썼다. 이 단계에서는 플러그인 안에서 조건부 결정을 평가하려 하므로 `PermissionsService.authorizeConditional`을 대신 쓴다.

```ts title="plugins/todo-list-backend/src/service/router.ts"
/* highlight-add-start */
import {
  createConditionTransformer,
  ConditionTransformer,
} from '@backstage/plugin-permission-node';
/* highlight-add-end */
/* highlight-remove-next-line */
import { add, getAll, getTodo, update } from './todos';
/* highlight-add-next-line */
import { add, getAll, getTodo, TodoFilter, update } from './todos';
/* highlight-add-next-line */
import { todoListPermissionResourceRef } from './rules';
import {
  todoListCreatePermission,
  todoListUpdatePermission,
  /* highlight-add-next-line */
  todoListReadPermission,
} from '@internal/plugin-todo-list-common';

// ...

/* highlight-add-start */
const transformConditions = createConditionTransformer(
  permissionsRegistry.getPermissionRuleset(todoListPermissionResourceRef)
);
/* highlight-add-end */

/* highlight-remove-next-line */
router.get('/todos', async (_req, res) => {
/* highlight-add-start */
router.get('/todos', async (req, res) => {
  const credentials = await httpAuth.credentials(req, { allow: ['user'] });

  const decision = (
    await permissions.authorizeConditional([{ permission: todoListReadPermission }], {
      credentials,
    })
  )[0];

  if (decision.result === AuthorizeResult.DENY) {
    throw new NotAllowedError('Unauthorized');
  }

  if (decision.result === AuthorizeResult.CONDITIONAL) {
    const filter = transformConditions(decision.conditions);
    res.json(getAll(filter));
  } else {
    res.json(getAll());
  }
/* highlight-add-end */
  /* highlight-remove-next-line */
  res.json(getAll());
});
```

조건부 결정을 더 쉽게 처리하도록 권한 프레임워크는 `createConditionTransformer` 헬퍼를 제공한다. 이 함수는 권한 규칙 배열을 받아, 각 규칙에 정의된 `toQuery` 메서드로 조건을 플러그인에 필요한 형식으로 변환하는 트랜스포머 함수를 반환한다.

플러그인이 쓰는 `TodoFilter`가 조건 객체의 구조와 같으므로 조건 트랜스포머의 출력을 그대로 전달할 수 있다. 필터 구조가 달랐다면 API에 전달하기 전에 한 번 더 변환해야 한다.

## 인가된 read 엔드포인트 테스트

`todoListReadPermission` 권한을 받을 때마다 조건부 결과를 반환하도록 권한 정책을 수정한다. 이 경우 `todoListUpdatePermission`에 반환한 결정을 재사용할 수 있다. [시작하기](../getting-started.md) 단계에서 만든 권한 정책 모듈의 `CustomPolicy` 클래스를 수정한다.

```ts
import {
  AuthorizeResult,
  PolicyDecision,
  isPermission,
} from '@backstage/plugin-permission-common';
import {
  PermissionPolicy,
  PolicyQuery,
  PolicyQueryUser,
} from '@backstage/plugin-permission-node';
import { UserInfoService } from '@backstage/backend-plugin-api';
import {
  todoListCreatePermission,
  todoListUpdatePermission,
  /* highlight-add-next-line */
  todoListReadPermission,
} from '@internal/plugin-todo-list-common';
import {
  todoListConditions,
  createTodoListConditionalDecision,
} from '@internal/plugin-todo-list-backend';

export class CustomPolicy implements PermissionPolicy {
  constructor(private readonly userInfo: UserInfoService) {}

  async handle(
    request: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    if (isPermission(request.permission, todoListCreatePermission)) {
      return {
        result: AuthorizeResult.ALLOW,
      };
    }

    /* highlight-remove-next-line */
    if (isPermission(request.permission, todoListUpdatePermission)) {
    /* highlight-add-start */
    if (
      isPermission(request.permission, todoListUpdatePermission) ||
      isPermission(request.permission, todoListReadPermission)
    ) {
    /* highlight-add-end */
      const userEntityRef = user
        ? (await this.userInfo.getUserInfo(user.credentials)).userEntityRef
        : '';
      return createTodoListConditionalDecision(
        request.permission,
        todoListConditions.isOwner({
          userId: userEntityRef,
        }),
      );
    }

    return {
      result: AuthorizeResult.ALLOW,
    };
  }
}
```

권한 정책의 변경을 저장하면 UI에는 본인이 만든 todo 항목만 보여야 한다.
