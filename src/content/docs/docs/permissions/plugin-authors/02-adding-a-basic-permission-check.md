---
title: 2. 기본 권한 확인 추가
description: Backstage 플러그인에 기본 권한 확인을 추가하는 방법을 설명한다
---

권한 확인 결과가 [리소스](../../references/glossary.md#resource-permission-plugin)마다 달라질 필요가 없다면 _기본 권한 확인_을 쓸 수 있다. 이 방식에서는 권한을 정의하고, 그 권한으로 `authorize`를 호출하면 된다.

이 튜토리얼에서는 기본 권한 확인으로 todo-backend의 `create` 엔드포인트를 인가한다. 그러면 Backstage 통합 담당자가 [권한 정책](../../references/glossary.md#policy-permission-plugin)을 조정해, 사용자마다 todo를 만들 수 있는지 제어할 수 있다.

먼저 새 권한을 만들고, todo를 만들 때 권한 API로 그 권한을 넣어 `authorize`를 호출한다.

## 새 권한 만들기

`plugins/todo-list-common/src/permissions.ts` 파일을 열어 첫 번째 권한을 추가한다.

```ts title="plugins/todo-list-common/src/permissions.ts"
import { createPermission } from '@backstage/plugin-permission-common';

/* highlight-remove-start */
export const tempExamplePermission = createPermission({
  name: 'temp.example.noop',
  attributes: {},
/* highlight-remove-end */
/* highlight-add-start */
export const todoListCreatePermission = createPermission({
  name: 'todo.list.create',
  attributes: { action: 'create' },
/* highlight-add-end */
});

/* highlight-remove-next-line */
export const todoListPermissions = [tempExamplePermission];
/* highlight-add-next-line */
export const todoListPermissions = [todoListCreatePermission];
```

이 튜토리얼에서는 이 파일의 모든 권한을 자동으로 내보내도록 해 두었다(`plugins/todo-list-common/src/index.ts` 참고).

:::note

플러그인이 인가하는 모든 권한은 ["common-library" 패키지](https://backstage.io/docs/tooling/cli/build-system#package-roles)에서 내보내야 하므로 별도의 `todo-list-common` 패키지를 쓴다. 그러면 Backstage 통합 담당자가 프론트엔드 컴포넌트와 권한 정책에서 이 권한을 참조할 수 있다.

:::

## 새 권한으로 인가하기

다음 모듈을 설치한다.

```shell
$ yarn workspace @internal/plugin-todo-list-backend \
  add @backstage/plugin-permission-common @backstage/plugin-permission-node @internal/plugin-todo-list-common
```

`plugins/todo-list-backend/src/service/router.ts`를 수정한다.

```ts title="plugins/todo-list-backend/src/service/router.ts"
/* highlight-remove-start */
import { InputError } from '@backstage/errors';
import { LoggerService, HttpAuthService } from '@backstage/backend-plugin-api';
/* highlight-remove-end */
/* highlight-add-start */
import { InputError, NotAllowedError } from '@backstage/errors';
import { LoggerService, HttpAuthService, PermissionsService } from '@backstage/backend-plugin-api';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
/* highlight-add-end */

export interface RouterOptions {
  logger: LoggerService;
  httpAuth: HttpAuthService;
  /* highlight-add-next-line */
  permissions: PermissionsService;
}

export async function createRouter(
  options: RouterOptions,
): Promise<express.Router> {
  /* highlight-remove-next-line */
  const { logger, httpAuth } = options;
  /* highlight-add-next-line */
  const { logger, httpAuth, permissions } = options;

  const router = Router();
  router.use(express.json());

  router.get('/health', (_, response) => {
    logger.info('PONG!');
    response.json({ status: 'ok' });
  });

  router.get('/todos', async (_req, res) => {
    res.json(getAll());
  });

  router.post('/todos', async (req, res) => {
    let author: string | undefined = undefined;

    const user = await identity.getIdentity({ request: req });
    author = user?.identity.userEntityRef;
    /* highlight-add-start */
    const credentials = await httpAuth.credentials(req, { allow: ['user'] });
    const decision = (
      await permissions.authorize(
        [{ permission: todoListCreatePermission }],
        { credentials },
      )
    )[0];

    if (decision.result === AuthorizeResult.DENY) {
      throw new NotAllowedError('Unauthorized');
    }
    /* highlight-add-end */

    if (!isTodoCreateRequest(req.body)) {
      throw new InputError('Invalid payload');
    }

    const todo = add({ title: req.body.title, author });
    res.json(todo);
  });

  // ...
```

`plugins/todo-list-backend/src/plugin.ts`에서 `permissions` 서비스를 전달하고 새 권한을 플러그인에 등록한다.

```ts title="plugins/todo-list-backend/src/plugin.ts"
import { coreServices, createBackendPlugin } from '@backstage/backend-plugin-api';
import { createRouter } from './service/router';
/* highlight-add-next-line */
import { todoListCreatePermission } from '@internal/plugin-todo-list-common';

export const exampleTodoListPlugin = createBackendPlugin({
  pluginId: 'todolist',
  register(env) {
    env.registerInit({
      deps: {
        logger: coreServices.logger,
        httpAuth: coreServices.httpAuth,
        httpRouter: coreServices.httpRouter,
        /* highlight-add-next-line */
        permissions: coreServices.permissions,
        /* highlight-add-next-line */
        permissionsRegistry: coreServices.permissionsRegistry,
      },
      /* highlight-remove-next-line */
      async init({ logger, httpAuth, httpRouter }) {
      /* highlight-add-next-line */
      async init({ httpAuth, logger, httpRouter, permissions, permissionsRegistry }) {
        /* highlight-add-next-line */
        permissionsRegistry.addPermissions([todoListCreatePermission]);

        httpRouter.use(
          await createRouter({
            logger,
            httpAuth,
            /* highlight-add-next-line */
            permissions,
          }),
        );
        httpRouter.addAuthPolicy({
          path: '/health',
          allow: 'unauthenticated',
        });
      },
    });
  },
});
```

이것으로 플러그인 설정이 모두 끝났다. 권한을 거부해 이 로직을 테스트해 보자.

## 인가된 create 엔드포인트 테스트

위 로직을 테스트하려면 Backstage 인스턴스의 통합 담당자가 권한 정책을 바꿔, 새로 만든 권한에 `DENY`를 반환하게 해야 한다. [시작하기](../getting-started.md) 단계에서 만든 권한 정책 모듈의 `CustomPolicy` 클래스를 수정한다.

```ts
import {
  PolicyDecision,
  /* highlight-add-next-line */
  isPermission,
  AuthorizeResult,
} from '@backstage/plugin-permission-common';
import {
  PermissionPolicy,
  PolicyQuery,
  PolicyQueryUser,
} from '@backstage/plugin-permission-node';
/* highlight-add-next-line */
import { todoListCreatePermission } from '@internal/plugin-todo-list-common';

export class CustomPolicy implements PermissionPolicy {
  async handle(
    request: PolicyQuery,
    _user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    /* highlight-add-start */
    if (isPermission(request.permission, todoListCreatePermission)) {
      return {
        result: AuthorizeResult.DENY,
      };
    }
    /* highlight-add-end */

    return {
      result: AuthorizeResult.ALLOW,
    };
  }
}
```

이제 새 Todo 항목을 만들려고 하면 프론트엔드에 오류가 표시되어야 한다.

넘어가기 전에 결과를 다시 `ALLOW`로 되돌리자.

```ts
if (isPermission(request.permission, todoListCreatePermission)) {
  return {
    /* highlight-remove-next-line */
    result: AuthorizeResult.DENY,
    /* highlight-add-next-line */
    result: AuthorizeResult.ALLOW,
  };
}
```

여기까지 모두 동작하지만 `yarn tsc`를 실행하면 오류가 난다. 이를 고치자.

`plugins/todo-list-backend/src/service/router.test.ts`를 정리한다.

```ts title="plugins/todo-list-backend/src/service/router.test.ts"
import express from 'express';
import request from 'supertest';

import { createRouter } from './router';
import { mockServices } from '@backstage/backend-test-utils';

describe('createRouter', () => {
  let app: express.Express;

  beforeAll(async () => {
    const router = await createRouter({
      logger: mockServices.logger.mock(),
      httpAuth: mockServices.httpAuth.mock(),
      /* highlight-add-next-line */
      permissions: mockServices.permissions.mock(),
    });
    app = express().use(router);
  });

  beforeEach(() => {
    jest.resetAllMocks();
  });

  describe('GET /health', () => {
    it('returns ok', async () => {
      const response = await request(app).get('/health');

      expect(response.status).toEqual(200);
      expect(response.body).toEqual({ status: 'ok' });
    });
  });
});
```

이제 `yarn tsc`를 실행하면 오류가 더 이상 나지 않아야 한다.
