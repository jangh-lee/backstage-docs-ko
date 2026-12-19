---
title: OIDC 프로바이더 처음부터 설정하기
description: 이 절에서는 Backstage OIDC 프로바이더를 활성화하고 사용하는 방법을 설명한다.
---

::::note
이 문서는 새 Backstage 앱의 기본값인 새 프론트엔드 시스템을 기준으로 작성했다.
Backstage 앱이 아직 기존 프론트엔드 시스템을 쓴다면
[이 가이드의 기존 프론트엔드 시스템 버전](./oidc--old.md)을
읽는다.
::::

이 절에서는 Backstage OIDC 프로바이더를 활성화하고 사용하는 방법을 설명한다.

## 요약

OIDC는 구현체가 많은 프로토콜이다. 사용자 대부분은 OIDC **프로토콜**이 무엇인지 모르겠지만, 조직에서 쓰는 OIDC **구현체**는 알아볼 것이다. Backstage는 범용 `oidc` 인가 전략을 제공한다. 사용자가 Backstage 로그인 페이지에서 알아볼 수 있도록 이 전략에 조직의 OIDC 구현체 이름과 브랜딩을 붙이는 것이 좋다.

예를 들어 조직에서 [Keycloak](https://www.keycloak.org)을 쓴다면 OIDC 프로바이더에 `Keycloak`이라는 이름을 붙이고 사용자에게 `Sign In using Keycloak`으로 로그인하라고 안내한다.

## 단계

Backstage OIDC 프로바이더는 기본으로 활성화되어 있지 않다. 다음을 해야 한다.

1. OIDC 백엔드 모듈을 설치하고 설정한다.
1. `app-config.yaml`에서 프로바이더를 설정한다.
1. 로그인 리졸버를 설정한다.
1. Backstage 로그인 페이지에 프로바이더를 추가한다.

단순하게 설명하기 위해 Backstage 설치에 OIDC 프로바이더가 하나만 있다고 가정한다.

이제 각 단계를 자세히 설명한다.

### 백엔드 설치

백엔드에 OIDC 프로바이더를 추가하려면 프로바이더 모듈을 설치한다.

```bash title="from your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-auth-backend-module-oidc-provider
```

그런 다음 `packages/backend/src/index.ts`에서 백엔드에 추가한다.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-auth-backend'));
/* highlight-add-next-line */
backend.add(import('@backstage/plugin-auth-backend-module-oidc-provider'));
```

### 설정

OIDC 프로바이더(예: Keycloak)에 Backstage용 OIDC 클라이언트 애플리케이션을 등록한다. 그런 다음 `app-config.yaml`에 프로바이더 설정을 추가한다.

```yaml title="app-config.yaml"
auth:
  environment: development
  session:
    secret: ${AUTH_SESSION_SECRET}
  providers:
    oidc:
      development:
        metadataUrl: https://example.com/.well-known/openid-configuration
        clientId: ${AUTH_OIDC_CLIENT_ID}
        clientSecret: ${AUTH_OIDC_CLIENT_SECRET}
        signIn:
          resolvers:
            - resolver: emailMatchingUserEntityProfileEmail
```

`${}`로 감싼 부분은 YAML에서 바로 값을 바꿔 넣거나 환경 변수로 제공할 수 있다.

#### 필수 파라미터

이 파라미터는 항상 설정해야 한다.

- `clientId`: OIDC 프로바이더에서 받은 클라이언트 ID다.
- `clientSecret`: 클라이언트 ID에 연결된 클라이언트 시크릿이다.
- `metadataUrl`: OpenID Connect 메타데이터 문서 URL이다. 예: `https://example.com/.well-known/openid-configuration`.

OIDC 프로바이더는 `auth.session.secret`도 **함께** 설정해야 한다.

#### 선택 파라미터

이 파라미터에는 암묵적인 기본값이 있다. 무엇을 하는지 잘 알지 못한다면 덮어쓰지 않는다.

- `callbackUrl`: OIDC 프로바이더가 쓰는 기본 콜백 URL을 덮어쓴다.
- `timeout`: OIDC 프로바이더 호출의 기본 타임아웃을 덮어쓴다.
- `tokenEndpointAuthMethod`
- `tokenSignedResponseAlg`
- `additionalScopes`: 기본 `openid profile
email` 스코프에 더해 추가 스코프를 요청한다. `scope`를 직접 설정하지 않는다.
  OIDC 프로바이더는 `scope`가 들어간 설정을 거부한다.
- `prompt`: `auto`를 권장한다. 그러면 사용자에게 활성 세션이 없을 때 브라우저가
  아이덴티티 프로바이더에 로그인을 요청한다.
- `sessionDuration`: 사용자 세션의 수명이다.
- `startUrlSearchParams`: OIDC 인가 시작 URL에 붙일 검색(쿼리) 파라미터
  딕셔너리다. 아이덴티티 프로바이더의 동작을 바꾸려는 경우가 아니면 정의하지 않는다.
  (예를 들어 `organization` 파라미터를 설정해 사용자를 조직에서 선호하는 특정
  로그인 옵션으로 안내할 수 있다.) **참고:** 시작 URL은 브라우저가 제어하므로 이
  기능은 Backstage 사용자 경험을 개선하는 용도로만 쓴다.

:::note[설정 다시 불러오기]
Backstage는 아직 인증 프로바이더 설정의 핫 리로딩을 지원하지 않는다. 이 YAML 파일을 바꾸면 Backstage를 다시 시작해야 한다.
:::

### 리졸버

리졸버는 OIDC 프로바이더의 사용자 아이덴티티를 Backstage 사용자 아이덴티티에 매핑한다.

기본 OIDC 프로바이더에는 고를 수 있는 내장 리졸버가 있으며, `app-config.yaml`의 `auth.providers.oidc.<environment>.signIn.resolvers` 아래에 설정한다.

```yaml title="app-config.yaml"
auth:
  providers:
    oidc:
      development:
        # ...
        signIn:
          resolvers:
            - resolver: emailMatchingUserEntityProfileEmail
```

내장 리졸버 중 맞는 것이 없으면 사용자 정의 리졸버를 작성할 수 있다. 자세한 내용은 [사용자 정의 리졸버 만들기](./identity-resolver.md#building-custom-resolvers)를 참고한다.

다음 예제는 OIDC `sub` 클레임으로 사용자를 매핑하는 사용자 정의 리졸버다.

```ts title="packages/backend/src/index.ts"
/* highlight-add-start */
import { createBackendModule } from '@backstage/backend-plugin-api';
import {
  authProvidersExtensionPoint,
  createOAuthProviderFactory,
} from '@backstage/plugin-auth-node';
import { oidcAuthenticator } from '@backstage/plugin-auth-backend-module-oidc-provider';
import {
  stringifyEntityRef,
  DEFAULT_NAMESPACE,
} from '@backstage/catalog-model';

const myAuthProviderModule = createBackendModule({
  pluginId: 'auth',
  moduleId: 'custom-oidc-provider',
  register(reg) {
    reg.registerInit({
      deps: { providers: authProvidersExtensionPoint },
      async init({ providers }) {
        providers.registerProvider({
          providerId: 'oidc',
          factory: createOAuthProviderFactory({
            authenticator: oidcAuthenticator,
            async signInResolver(info, ctx) {
              const userRef = stringifyEntityRef({
                kind: 'User',
                name: info.result.fullProfile.userinfo.sub,
                namespace: DEFAULT_NAMESPACE,
              });
              return ctx.issueToken({
                claims: {
                  sub: userRef,
                  ent: [userRef],
                },
              });
            },
          }),
        });
      },
    });
  },
});
/* highlight-add-end */

// ...
backend.add(import('@backstage/plugin-auth-backend'));
/* highlight-add-start */
// 기본 OIDC 모듈 대신 사용자 정의 모듈을 쓴다
backend.add(myAuthProviderModule);
/* highlight-add-end */
```

리졸버를 더 알아보려면 [아이덴티티 리졸버](./identity-resolver.md) 페이지를 참고한다.

### 로그인 페이지에 프로바이더 추가하기

마지막 단계는 프론트엔드의 로그인 페이지가 OIDC 프로바이더를 쓰도록 설정하는 것이다.

OIDC에는 `@backstage/core-plugin-api`에 내장된 인증 API 참조가 없으므로, 사용자 정의 참조를 만들고 `SignInPageBlueprint`로 연결해야 한다. 다음 예제는 `packages/app/src/App.tsx`에서 Keycloak 브랜드의 OIDC 프로바이더를 설정하는 방법이다.

```tsx title="packages/app/src/App.tsx"
import { createApp } from '@backstage/frontend-defaults';
/* highlight-add-start */
import {
  OpenIdConnectApi,
  ProfileInfoApi,
  BackstageIdentityApi,
  SessionApi,
} from '@backstage/core-plugin-api';
import { OAuth2 } from '@backstage/core-app-api';
import { SignInPageBlueprint } from '@backstage/plugin-app-react';
import { SignInPage } from '@backstage/core-components';
import {
  createApiRef,
  createFrontendModule,
  configApiRef,
  discoveryApiRef,
  oauthRequestApiRef,
  ApiBlueprint,
} from '@backstage/frontend-plugin-api';

const keycloakAuthApiRef = createApiRef<
  OpenIdConnectApi & ProfileInfoApi & BackstageIdentityApi & SessionApi
>().with({
  id: 'auth.keycloak',
});

const keycloakAuthApi = ApiBlueprint.make({
  name: 'keycloak',
  params: defineParams =>
    defineParams({
      api: keycloakAuthApiRef,
      deps: {
        discoveryApi: discoveryApiRef,
        oauthRequestApi: oauthRequestApiRef,
        configApi: configApiRef,
      },
      factory: ({ discoveryApi, oauthRequestApi, configApi }) =>
        OAuth2.create({
          configApi,
          discoveryApi,
          oauthRequestApi,
          environment: configApi.getOptionalString('auth.environment'),
          provider: {
            id: 'oidc',
            title: 'Keycloak',
            icon: () => null,
          },
          defaultScopes: ['openid', 'profile', 'email'],
        }),
    }),
});

const signInPage = SignInPageBlueprint.make({
  params: {
    loader: async () => props =>
      (
        <SignInPage
          {...props}
          provider={{
            id: 'keycloak-auth-provider',
            title: 'Keycloak',
            message: 'Sign In using Keycloak',
            apiRef: keycloakAuthApiRef,
          }}
        />
      ),
  },
});
/* highlight-add-end */

export default createApp({
  features: [
    // ...
    /* highlight-add-start */
    createFrontendModule({
      pluginId: 'app',
      extensions: [keycloakAuthApi, signInPage],
    }),
    /* highlight-add-end */
  ],
});
```

API 참조의 `id`(예: `'auth.keycloak'`)와 `SignInPage` 프로바이더 설정에 쓰는 `id`(예: `'keycloak-auth-provider'`)는 원하는 대로 바꿀 수 있다. 하지만 `OAuth2.create`에 넘기는 `provider.id`는 백엔드의 Backstage 범용 OIDC 인증 전략과 맞도록 `'oidc'`로 유지해야 한다.

:::note
`app-config.yaml` 최상위에 `enableExperimentalRedirectFlow: true`를 추가하면 팝업 없이 리다이렉트 흐름으로 로그인하도록 설정할 수 있다.
:::

로그인 설정을 더 알아보려면 [로그인 설정](./index.md#sign-in-configuration)을 참고한다.
