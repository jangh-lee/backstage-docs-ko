---
title: OIDC 프로바이더 처음부터 설정하기(기존 프론트엔드 시스템)
description: 이 절에서는 Backstage OIDC 프로바이더를 활성화하고 사용하는 방법을 설명한다.
---

::::note
이 문서는 아직 기존 프론트엔드 시스템을 쓰는 Backstage 앱을 위한 것이다.
앱이 새 프론트엔드 시스템을 쓴다면 [현재 가이드](./oidc.md)를 읽는다.
::::

이 절에서는 Backstage OIDC 프로바이더를 활성화하고 사용하는 방법을 설명한다.

## 요약

OIDC는 구현체가 많은 프로토콜이다. 사용자 대부분은 OIDC **프로토콜**이 무엇인지 모르겠지만, 조직에서 쓰는 OIDC **구현체**는 알아볼 것이다. Backstage는 범용 `oidc` 인가 전략을 제공한다. 사용자가 Backstage 로그인 페이지에서 알아볼 수 있도록 이 전략에 조직의 OIDC 구현체 이름과 브랜딩을 붙이는 것이 좋다.

예를 들어 조직에서 [Keycloak](https://www.keycloak.org)을 쓴다면 OIDC 프로바이더에 `Keycloak`이라는 이름을 붙이고 사용자에게 `Sign In using Keycloak`으로 로그인하라고 안내한다.

## 단계

Backstage OIDC 프로바이더는 기본으로 활성화되어 있지 않다. 프로바이더를 직접 활성화하고, 어떤 OIDC 서버를 쓸지 알려 줘야 한다.

Backstage OIDC 프로바이더를 활성화하려면 다음을 한다.

- 프로바이더를 식별할 API 참조를 만든다.
- 인증을 처리할 API 팩토리를 만든다.
- 인증에 쓸 인증 프로바이더를 추가하거나 기존 것을 재사용한다.
- 인증 결과를 처리할 리졸버를 추가하거나 기존 것을 재사용한다.
- 서드 파티 인증 솔루션에 접근하도록 프로바이더를 설정한다.
- Backstage 로그인 페이지에 프로바이더를 추가한다.

단순하게 설명하기 위해 Backstage 설치에 OIDC 프로바이더가 하나만 있다고 가정한다. (Backstage에 OIDC 프로바이더가 여러 개 필요하다면 단계가 달라진다.)

이제 각 단계를 자세히 설명한다.

### API 참조

API 참조는 **의존성 주입**을 위해 존재한다. (자세한 설명은 [유틸리티 API][4]를 참고한다.)

이 예제에서는 `packages/app/src/apis.ts` 파일에 API 참조를 바로 만든다. 참조를 반드시 이 파일에 둘 필요는 없다. API 팩토리가 있는 곳에서 가져올 수 있고, 애플리케이션의 다른 부분에서도 쉽게 접근할 수 있어 어떤 패키지나 플러그인이든 필요할 때 API 인스턴스를 주입할 수 있다면 어디든 괜찮다.

```ts
export const keycloakAuthApiRef: ApiRef<
  OpenIdConnectApi & ProfileInfoApi & BackstageIdentityApi & SessionApi
> = createApiRef({
  id: 'auth.keycloak',
});
```

API 참조의 `id`는 다른 참조와 겹치지만 않으면 무엇이든 된다. Backstage는 사용자 정의 프로바이더를 가리키는 사용자 정의 이름을 쓰기를 권장한다.

:::note[TypeScript 참고]
이 API 참조와 TypeScript 타입을 내보내므로 앱 어디서든 이 참조를 가져올 수 있어야 한다.
타입은 API를 주입할 때 DI에서 어떤 인스턴스를 받는지 TypeScript에 알려 준다.
이 경우에는 인증용 API를 정의하므로, 이 인스턴스가 다음 4가지 API
인터페이스를 따른다고 TS에 알려 준다.

- 인증을 처리하는 OIDC API
- 해당 인증 프로바이더에서 사용자 프로필 정보를 요청하는 Profile API
- 사용자 프로필을 처리하고 Backstage 아이덴티티와 연결하는 Backstage identity API
- 사용자가 로그인해 있는 동안의 세션을 처리하는 Session API

:::

### API 팩토리(와 인증 프로바이더)

Backstage API 팩토리는 Backstage 의존성 주입 시스템의 일부다. 팩토리 함수는 Backstage 앱의 무언가가 이 팩토리가 제공하는 API 인스턴스를 처음 사용하려 할 때 한 번 실행된다. 그 뒤로는 DI 시스템이 인스턴스를 캐시해 두고 이후 조회에 쓴다.

`packages/app/src/apis.ts` 파일의 `apis` 배열에 새 API 팩토리를 추가하자. 내부적으로 OIDC 인증 프로바이더를 쓰도록 지정한다.

```ts title="packages/app/src/apis.ts"
/* highlight-add-next-line */
import { OAuth2 } from '@backstage/core-app-api';

export const apis: AnyApiFactory[] = [
  /* highlight-add-start */
  createApiFactory({
    api: keycloakAuthApiRef,
    deps: {
      discoveryApi: discoveryApiRef,
      oauthRequestApi: oauthRequestApiRef,
      configApi: configApiRef,
    },
    factory: ({ discoveryApi, oauthRequestApi, configApi }) =>
      // 인증을 OAuth2 전략에 위임한다
      OAuth2.create({
        configApi,
        discoveryApi,
        oauthRequestApi,
        provider: {
          // 이 값은 반드시 'oidc'여야 한다
          // Keycloak 브랜드의 로그인 프로바이더를 Backstage의 범용 OIDC 인증 전략에 연결한다
          id: 'oidc',
          title: 'Keycloak',
          icon: () => null,
        },
        environment: configApi.getOptionalString('auth.environment'),
        defaultScopes: ['openid', 'profile', 'email'],
        popupOptions: {
          // 선택 사항. 로그인 창 크기를 지정할 때 쓴다
          size: {
            fullscreen: true,
          },
          /**
           * 또는 팝업 너비와 높이를 지정한다
           * size: {
              width: 1000,
              height: 1000,
            }
           */
        },
      }),
  }),
  /* highlight-add-end */
];
```

### 리졸버

리졸버는 서드 파티(이 경우 Keycloak)의 사용자 아이덴티티를 Backstage 사용자 아이덴티티에 매핑한다.

기본 OIDC 프로바이더에는 고를 수 있는 내장 리졸버가 있다. 다음과 같이 설정한다.

```yaml title="app-config.yaml"
auth:
  environment: development
  providers:
    oidc:
      development:
        # ...
        signIn:
          resolvers:
            - resolver: emailMatchingUserEntityProfileEmail
```

내장 리졸버 중 맞는 것이 없으면 사용자 정의 리졸버를 직접 작성할 수도 있다.

먼저 OIDC 프로바이더 모듈을 설치한다.

```bash
yarn --cwd packages/backend add @backstage/plugin-auth-backend-module-oidc-provider
```

그런 다음 아래와 같이 사용자 정의 리졸버를 만든다.

```ts title="in packages/backend/src/index.ts"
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
  // 대상 플러그인이 auth이므로 이 ID는 정확히 "auth"여야 한다
  pluginId: 'auth',
  // 이 ID는 고유해야 하지만 무엇이든 된다
  moduleId: 'keycloak-auth-provider',
  register(reg) {
    reg.registerInit({
      deps: { providers: authProvidersExtensionPoint },
      async init({ providers }) {
        providers.registerProvider({
          // 이 ID는 실제 프로바이더 설정과 일치해야 한다. 예를 들어
          // auth.providers.keycloak을 가리킨다면 이 값은 "keycloak"이어야 한다.
          providerId: 'keycloak',
          // OAuth 기반이 아니라 프록시 기반 프로바이더라면
          // createProxyAuthProviderFactory를 대신 쓴다
          factory: createOAuthProviderFactory({
            // 인증기에 대한 자세한 내용은 https://backstage.io/docs/auth/add-auth-provider/#adding-an-oauth-based-provider 를 참고한다
            authenticator: oidcAuthenticator,
            async signInResolver(info, ctx) {
              const userRef = stringifyEntityRef({
                kind: 'User',
                name: info.result.fullProfile.userinfo.sub,
                namespace: DEFAULT_NAMESPACE,
              });
              return ctx.issueToken({
                claims: {
                  sub: userRef, // 사용자 자신의 아이덴티티
                  ent: [userRef], // 사용자가 소유권을 주장하는 근거가 되는 아이덴티티 목록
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
//...
backend.add(import('@backstage/plugin-auth-backend'));
/* highlight-add-next-line */
backend.add(myAuthProviderModule);
//...
```

리졸버를 더 알아보려면 [아이덴티티 리졸버][1] 페이지를 참고한다.

### 설정

이제 Backstage에서 Keycloak 브랜드의 OIDC 인증 프로바이더가 Keycloak 서버와 통신할 수 있도록 설정한다.

첫 단계는 Keycloak 서버에 Backstage용 OIDC 클라이언트 앱을 등록하는 것이다.

다음으로 프로바이더를 설정한다. `plugins/auth-backend/src/providers/oidc/provider.ts`에 있는 프로바이더 코드를 보면 `app-config.yaml`에 다음 파라미터가 필요하다.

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
```

`${}`로 감싼 부분은 YAML에서 바로 값을 바꿔 넣거나 환경 변수로 제공할 수 있다.

#### 필수 파라미터

이 파라미터는 항상 설정해야 한다.

- `clientId`: Overview 페이지에서 가져온다.
- `clientSecret`: 시크릿을 만들 때만 볼 수 있다. 잃어버리면 새 시크릿을
  만들어야 한다.
- `metadataUrl`: Overview > Endpoints 탭에서 OpenID Connect metadata document URL을 가져온다.

OIDC 프로바이더는 `auth.session.secret`도 **함께** 설정해야 한다.

#### 선택 파라미터

이 파라미터에는 암묵적인 기본값이 있다. 무엇을 하는지 잘 알지 못한다면 덮어쓰지 않는다.

- `authorizationUrl`과 `tokenUrl`: 브라우저에서 `metadataUrl`을 열면 그 JSON 어딘가에
  이 두 URL이 들어 있다.
- `tokenEndpointAuthMethod`
- `tokenSignedResponseAlg`
- `scope`: 프로바이더 팩토리에서 `defaultScopes`를 지정하지 않았을 때만 쓴다.
  사실상 같은 것이다.
- `prompt`: `auto`를 권장한다. 그러면 사용자에게 활성 세션이 없을 때 브라우저가
  IDP에 로그인을 요청한다.
- `sessionDuration`: 사용자 세션의 수명이다.
- `startUrlSearchParams`: OIDC 인가 시작 URL에 붙일 검색(쿼리) 파라미터
  딕셔너리다. 아이덴티티 프로바이더의 동작을 바꾸려는 경우가 아니면 정의하지 않는다.
  (예를 들어 `organization` 파라미터를 설정해 사용자를 조직에서 선호하는 특정
  로그인 옵션으로 안내할 수 있다.) **참고:** 시작 URL은 브라우저가 제어하므로 이
  기능은 Backstage 사용자 경험을 개선하는 용도로만 쓴다.

:::note[설정 다시 불러오기]
Backstage는 아직 인증 프로바이더 설정의 핫 리로딩을 지원하지 않는다. 이 YAML 파일을 바꾸면 Backstage를 다시 시작해야 한다.
:::

### 로그인 페이지

마지막 단계는 사용자가 새 프로바이더로 로그인할 수 있도록 로그인 페이지에 프로바이더를 추가하는 것이다.

Backstage 표준 [`SignInPage`][3] 컴포넌트를 쓴다면 다음과 같이 `providers` 배열에 추가한다.

```ts title="in packages/app/src/identityProviders.ts"
export const providers = [
  // 다른 프로바이더...
  {
    id: 'keycloak-auth-provider',
    title: 'Keycloak',
    message: 'Sign In using Keycloak',
    apiRef: keycloakAuthApiRef,
  },
];
```

:::note
이 단계는 대부분의 인증 프로바이더에 적용된다. 프로바이더마다 주로
다른 점은 API 팩토리의 내용, 인증 프로바이더 팩토리의 코드, 리졸버,
그리고 각 프로바이더가 YAML 설정이나 환경 변수로 요구하는 변수다.
:::

[1]: ./identity-resolver.md
[3]: ./index.md#sign-in-configuration
[4]: ../api/utility-apis.md
