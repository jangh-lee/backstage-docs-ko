---
title: 3. 리소스 권한 확인 추가
description: Backstage 플러그인에 리소스 권한 확인을 추가하는 방법을 설명한다
---

특정 [리소스](../../references/glossary.md#resource-permission-plugin)를 수정(또는 다른 작업)할 때, 권한 프레임워크는 리소스 자체의 특성을 근거로 결정할 수 있게 한다. 예를 들어 리소스를 소유한 사용자에게는 작업을 허용하고 그렇지 않은 사용자에게는 거부하는 정책을 작성할 수 있다.

## 수정 권한 만들기

[이전 절](./02-adding-a-basic-permission-check.md)의 `plugins/todo-list-common/src/permissions.ts` 파일에 새 권한을 추가한다.

```ts title="plugins/todo-list-common/src/permissions.ts"
import { createPermission } from '@backstage/plugin-permission-common';

/* highlight-add-next-line */
export const TODO_LIST_RESOURCE_TYPE = 'todo-item';

export const todoListCreatePermission = createPermission({
  name: 'todo.list.create',
  attributes: { action: 'create' },
});

/* highlight-add-start */
export const todoListUpdatePermission = createPermission({
  name: 'todo.list.update',
  attributes: { action: 'update' },
  resourceType: TODO_LIST_RESOURCE_TYPE,
});
/* highlight-add-end */

/* highlight-remove-next-line */
export const todoListPermissions = [todoListCreatePermission];
/* highlight-add-start */
export const todoListPermissions = [
  todoListCreatePermission,
  todoListUpdatePermission,
];
/* highlight-add-end */
```

`todoListCreatePermission`과 달리 `todoListUpdatePermission` 권한에는 `resourceType` 필드가 있다. 이 필드는 이 권한이 `'todo-item'` 유형의 리소스 맥락에서 인가되도록 만들어졌음을 권한 프레임워크에 알린다. 리소스 유형에는 원하는 문자열을 쓸 수 있고, 리소스 유형마다 같은 값을 일관되게 쓰기만 하면 된다.

## 수정 권한의 인가 설정

먼저 `plugins/todo-list-backend/src/plugin.ts`를 수정해 새 권한을 플러그인에 추가한다.

```ts title="plugins/todo-list-backend/src/plugin.ts"
/* highlight-remove-next-line */
import { todoListCreatePermission } from '@internal/plugin-todo-list-common';
/* highlight-add-start */
import {
  todoListCreatePermission,
  todoListUpdatePermission,
} from '@internal/plugin-todo-list-common';
/* highlight-add-end */

// ...

/* highlight-remove-next-line */
permissionsRegistry.addPermissions([todoListCreatePermission]);
/* highlight-add-start */
permissionsRegistry.addPermissions([
  todoListCreatePermission,
  todoListUpdatePermission,
]);
/* highlight-add-end */

// ...
```

다음으로 이전 절과 같은 방식으로 `plugins/todo-list-backend/src/service/router.ts`를 수정한다.

```ts title="plugins/todo-list-backend/src/service/router.ts"
/* highlight-remove-next-line */
import { todoListCreatePermission } from '@internal/plugin-todo-list-common';
/* highlight-add-start */
import {
  todoListCreatePermission,
  todoListUpdatePermission,
} from '@internal/plugin-todo-list-common';
/* highlight-add-end */

router.put('/todos', async (req, res) => {
  /* highlight-add-start */
  const credentials = await httpAuth.credentials(req, { allow: ['user'] });
  /* highlight-add-end */

  if (!isTodoUpdateRequest(req.body)) {
    throw new InputError('Invalid payload');
  }
  /* highlight-add-start */
  const decision = (
    await permissions.authorize(
      [{ permission: todoListUpdatePermission, resourceRef: req.body.id }],
      { credentials },
    )
  )[0];

  if (decision.result !== AuthorizeResult.ALLOW) {
    throw new NotAllowedError('Unauthorized');
  }
  /* highlight-add-end */

  res.json(update(req.body));
});
```

**중요:** `resourceRef` 필드를 추가로 전달하고, 값으로 todo 항목의 `id`를 쓴다는 점에 주목한다.

이렇게 하면 리소스의 특성을 근거로 결정할 수 있다. 다만 정책 작성자는 권한 정책 안에서 리소스 참조에 접근할 수 없다는 점이 중요하다. 대신 정책이 조건부 결정을 반환하므로, 이제 플러그인에서 이를 지원해야 한다.

<a id="adding-support-for-conditional-decisions"></a>

## 조건부 결정 지원 추가

빠진 모듈을 설치한다.

```bash
$ yarn workspace @internal/plugin-todo-list-backend add zod@4
```

`plugins/todo-list-backend/src/service/rules.ts` 파일을 새로 만들고 다음 코드를 추가한다.

```typescript title="plugins/todo-list-backend/src/service/rules.ts"
import {
  createPermissionResourceRef,
  createPermissionRule,
} from '@backstage/plugin-permission-node';
import { TODO_LIST_RESOURCE_TYPE } from '@internal/plugin-todo-list-common';
import * as z from 'zod';
import { Todo, TodoFilter } from './todos';

export const todoListPermissionResourceRef = createPermissionResourceRef<
  Todo,
  TodoFilter
>().with({
  pluginId: 'todolist',
  resourceType: TODO_LIST_RESOURCE_TYPE,
});

export const isOwner = createPermissionRule({
  name: 'IS_OWNER',
  description: 'Should allow only if the todo belongs to the user',
  resourceRef: todoListPermissionResourceRef,
  paramsSchema: z.object({
    userId: z.string().describe('User ID to match on the resource'),
  }),
  apply: (resource: Todo, { userId }) => {
    return resource.author === userId;
  },
  toQuery: ({ userId }) => {
    return {
      property: 'author',
      values: [userId],
    };
  },
});

export const rules = { isOwner };
```

`todoListPermissionResourceRef`는 리소스 유형과 관련된 타입과 상수를 캡슐화하는 유틸리티이다. 이 리소스를 위해 만드는 모든 규칙에서 리소스 타입과 쿼리 타입이 일관되도록 보장한다.

:::note

Backstage 통합 담당자가 정의한 사용자 정의 규칙을 지원하려면 `todoListPermissionResourceRef`를 백엔드 패키지에서 내보내야 한다. 서드파티 모듈을 만들 수 있게 하려면 `*-node` 패키지에서 내보내야 한다.

:::

새 `isOwner` 규칙을 만들었다. `resourceRef`가 붙은 인가 요청에 조건부 응답이 반환될 때마다 권한 프레임워크가 이 규칙을 자동으로 사용한다.
구체적으로 `apply` 함수는 전달된 리소스를 인가해야 하는지 판단하는 데 쓴다.

`toQuery` 함수는 일단 건너뛴다. 다음 절에서 다시 다룬다.

이제 `PermissionsRegistryService`로 새 리소스 유형을 권한 시스템에 추가한다. 다음을 제공해야 한다.

- `getResources`: `authorize`에 전달될 것으로 예상하는 형식 그대로 `resourceRefs` 배열을 받아, 이에 해당하는 리소스 배열을 반환하는 함수.
- `resourceType`: 위 권한 규칙에서 쓴 것과 같은 값.
- `permissions`: 플러그인이 받아들이는 권한의 목록.
- `rules`: 조건부 결정에서 지원하려는 모든 권한 규칙의 배열.

```ts title="plugins/todo-list-backend/src/plugin.ts"
// ...
import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { createRouter } from './service/router';
import {
  todoListCreatePermission,
  todoListUpdatePermission,
} from '@internal/plugin-todo-list-common';
/* highlight-add-start */
import { getTodo } from './todos';
import { todoListPermissionResourceRef, rules } from './rules';
/* highlight-add-end */

// ...

/* highlight-remove-start */
permissionsRegistry.addPermissions([
  todoListCreatePermission,
  todoListUpdatePermission,
]);
/* highlight-remove-end */
/* highlight-add-start */
permissionsRegistry.addResourceType({
  resourceRef: todoListPermissionResourceRef,
  permissions: [todoListCreatePermission, todoListUpdatePermission],
  rules: Object.values(rules),
  getResources: async resourceRefs => {
    return Promise.all(resourceRefs.map(getTodo));
  },
});
/* highlight-add-end */
```

## 정책 작성자용 유틸리티 제공

새 리소스 유형과 이에 대응하는 규칙을 만들었으니, 정책 작성자가 이를 참조할 수 있도록 유틸리티를 내보내야 한다.

`plugins/todo-list-backend/src/conditionExports.ts` 파일을 새로 만들고 다음 코드를 추가한다.

```typescript title="plugins/todo-list-backend/src/conditionExports.ts"
import { TODO_LIST_RESOURCE_TYPE } from '@internal/plugin-todo-list-common';
import { createConditionExports } from '@backstage/plugin-permission-node';
import { todoListPermissionResourceRef, rules } from './service/rules';

const { conditions, createConditionalDecision } = createConditionExports({
  resourceRef: todoListPermissionResourceRef,
  rules,
});

export const todoListConditions = conditions;

export const createTodoListConditionalDecision = createConditionalDecision;
```

`plugins/todo-list-backend/src/index.ts`를 수정해 `todoListConditions`와 `createTodoListConditionalDecision`이 `todo-list-backend` 패키지에서 내보내지는지 확인한다.

```ts title="plugins/todo-list-backend/src/index.ts"
export * from './service/router';
/* highlight-add-next-line */
export * from './conditionExports';
export { exampleTodoListPlugin } from './plugin';
```

## 인가된 update 엔드포인트 테스트

권한 정책의 handle 함수로 돌아가, 새 권한을 `isOwner` 조건으로 인가해 보자. [시작하기](../getting-started.md) 단계에서 만든 권한 정책 모듈의 `CustomPolicy` 클래스를 수정한다.

```ts
import {
  PermissionPolicy,
  PolicyQuery,
  PolicyQueryUser,
} from '@backstage/plugin-permission-node';
import {
  AuthorizeResult,
  PolicyDecision,
  isPermission,
} from '@backstage/plugin-permission-common';
import { UserInfoService } from '@backstage/backend-plugin-api';
/* highlight-remove-next-line */
import { todoListCreatePermission } from '@internal/plugin-todo-list-common';
/* highlight-add-start */
import {
  todoListCreatePermission,
  todoListUpdatePermission,
} from '@internal/plugin-todo-list-common';
import {
  todoListConditions,
  createTodoListConditionalDecision,
} from '@internal/plugin-todo-list-backend';
/* highlight-add-end */

export class CustomPolicy implements PermissionPolicy {
  constructor(private readonly userInfo: UserInfoService) {}

  async handle(
    request: PolicyQuery,
    /* highlight-remove-next-line */
    _user?: PolicyQueryUser,
    /* highlight-add-next-line */
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    if (isPermission(request.permission, todoListCreatePermission)) {
      return {
        result: AuthorizeResult.ALLOW,
      };
    }
    /* highlight-add-start */
    if (isPermission(request.permission, todoListUpdatePermission)) {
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
    /* highlight-add-end */

    return {
      result: AuthorizeResult.ALLOW,
    };
  }
}
```

이제 들어오는 모든 update 요청에 _조건부 결정_을 반환한다. 이는 다음과 같은 뜻이다.

> 권한 프레임워크야, 나 혼자서는 결정을 내릴 수 없어. ID가 `todolist`인 플러그인에 가서 이 조건들을 적용해 달라고 요청해 줘.

모든 것이 기대대로 동작하는지 확인하려면, 본인이 만들지 않은 항목을 수정하려 할 때마다 UI에 오류가 보여야 한다. 성공이다!
