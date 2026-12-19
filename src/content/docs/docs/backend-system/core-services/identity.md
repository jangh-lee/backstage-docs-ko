---
title: 아이덴티티 서비스
description: 아이덴티티(Identity) 서비스 문서
sidebar:
  label: 아이덴티티
---

:::note

이 서비스는 사용 중단(deprecated)되었다. 아마 [인증 서비스](./auth.md)를 찾고 있을 것이다. 백엔드 플러그인에서 사용자의 엔티티 참조와 소유권 클레임을 가져오는 방법이 궁금하다면 [사용자 정보 서비스](./user-info.md) 문서를 참고한다.

:::

백엔드 플러그인을 다루다 보면 `auth-backend` 플러그인과 상호작용해 Backstage 토큰을 인증하고, 토큰을 분해해 사용자의 엔티티 참조나 소유권 클레임을 꺼내야 할 때가 있다.

## 서비스 사용하기

다음 예시는 `example` 백엔드 플러그인에서 아이덴티티 서비스를 받아, 들어오는 요청에서 사용자의 엔티티 참조와 소유권 클레임을 가져오는 방법을 보여 준다.

```ts
import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { Router } from 'express';

createBackendPlugin({
  pluginId: 'example',
  register(env) {
    env.registerInit({
      deps: {
        identity: coreServices.identity,
        http: coreServices.httpRouter,
      },
      async init({ http, identity }) {
        const router = Router();
        router.get('/test-me', (request, response) => {
          // 아이덴티티 서비스로 요청에서 헤더를 꺼내 사용자를 가져온다
          const {
            identity: { userEntityRef, ownershipEntityRefs },
          } = await identity.getIdentity({
            request,
          });

          // 디코딩하고 검증한 값을 사용자에게 돌려보낸다
          response.json({
            userEntityRef,
            ownershipEntityRefs,
          });
        });

        http.use(router);
      },
    });
  },
});
```

## 서비스 설정하기

`identity` 코어 서비스를 설정할 때 선택적으로 넘길 수 있는 추가 설정이 있다.

- `issuer` - JWT 토큰 검증에 쓸 발급자(issuer)를 선택적으로 지정한다
- `algorithms` - JWT 토큰 검증에 쓸 `alg` 헤더. 기본값은 `ES256`이다. 지원하는 알고리즘은 [`jose` 라이브러리 문서](https://github.com/panva/jose)에서 자세히 볼 수 있다

이 추가 옵션은 다음과 같이 `createBackend`를 호출할 때 코어 서비스 재정의를 추가해 설정할 수 있다.

```ts
import { identityServiceFactory } from '@backstage/backend-app-api';

const backend = createBackend();

backend.add(
  identityServiceFactory({
    issuer: 'backstage',
    algorithms: ['ES256', 'RS256'],
  }),
);
```
