---
title: 권한 서비스
description: 권한(Permissions) 서비스 문서
sidebar:
  label: 권한
---

이 서비스를 사용하면 플러그인이 [권한 프레임워크](https://backstage.io/docs/permissions/overview)에 사용자 액션의 인가를 요청할 수 있다.

## 서비스 사용하기

다음 예시는 `example` 백엔드에서 권한 서비스를 받아, 사용자가 사용자 정의 권한 규칙에 따라 특정 액션을 수행할 수 있는지 확인하는 방법을 보여 준다.

```ts
import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { NotAllowedError } from '@backstage/errors';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import Router from 'express-promise-router';

export default createBackendPlugin({
  pluginId: 'example',
  register(env) {
    env.registerInit({
      deps: {
        permissions: coreServices.permissions,
        httpRouter: coreServices.httpRouter,
        httpAuth: coreServices.httpAuth,
      },
      async init({ permissions, httpRouter, httpAuth }) {
        const endpoints = Router();
        endpoints.get('/test-me', (request, response) => {
          // 원래 요청을 보낸 주체에 대해 주어진 권한의 결정이 무엇인지 권한
          // 프레임워크에 묻는다. `httpAuth` 서비스로 그 자격 증명을 꺼낸다.
          // 여기서는 권한 하나만 인가하므로 결과는 요소가 하나인 배열이다.
          const permissionResponse = await permissions.authorize(
            [{ permission: myCustomPermission }],
            { credentials: await httpAuth.credentials(request) },
          );

          if (permissionResponse[0].result !== AuthorizeResult.ALLOW) {
            throw new NotAllowedError(
              'You are not permitted to perform this action',
            );
          }

          // TODO: 실제 코드를 여기에 작성한다
        });

        httpRouter.use(endpoints);
      },
    });
  },
});
```
