---
title: Backstage의 인증
description: Backstage 인증 소개
---

:::note
이 문서는 [새 프론트엔드 시스템](../frontend-system/index.md) 기준으로 작성했다. 기존 프론트엔드 시스템을 쓴다면 [해당 문서](./index--old.md)를 읽는 것이 좋다.
:::

Backstage의 인증 시스템은 두 가지 목적을 따로 수행한다. 하나는 사용자 로그인과 식별이고, 다른 하나는 서드파티 리소스에 대한 접근 위임이다. Backstage에는 인증 프로바이더를 몇 개든 설정할 수 있지만, 보통 그중 하나만 로그인에 쓰고 나머지는 외부 리소스 접근을 제공하는 데 쓴다.

:::note

Backstage의 아이덴티티 관리와 로그인 페이지는 새 백엔드 시스템을 쓰고 설정에 `backend.auth.dangerouslyDisableDefaultAuthPolicy`를 지정하지 않았을 때만 외부 접근을 막는다. 이 경우에도 프론트엔드 번들은 외부 접근으로부터 보호되지 않으며, 보호하려면 [실험적 기능인 공개 진입점](../tutorials/enable-public-entry.md)를 써야 한다. 자세한 내용은 [위협 모델](../overview/threat-model.md#operator-responsibilities)을 참고한다.

:::

## 내장 인증 프로바이더

Backstage 코어 라이브러리에는 널리 쓰이는 인증 프로바이더가 많이 들어 있다.

- [Auth0](auth0/provider.md)
- [Atlassian](atlassian/provider.md)
- [Azure](microsoft/provider.md)
- [Azure Easy Auth](microsoft/azure-easyauth.md)
- [Bitbucket](bitbucket/provider.md)
- [Bitbucket Server](bitbucketServer/provider.md)
- [Cloudflare Access](cloudflare/provider.md)
- [GitHub](github/provider.md)
- [GitLab](gitlab/provider.md)
- [Google](google/provider.md)
- [Google IAP](google/gcp-iap-auth.md)
- [Keycloak](keycloak/provider.md) (커뮤니티 유지 관리)
- [Okta](okta/provider.md)
- [OAuth 2 사용자 정의 프록시](oauth2-proxy/provider.md)
- [OneLogin](onelogin/provider.md)
- [OpenShift](openshift/provider.md)
- [VMware Cloud](vmware-cloud/provider.md)

이 내장 프로바이더는 필요한 스코프, 콜백 등을 포함해 특정 서비스의 인증 흐름을 처리한다. 각 프로바이더를 Backstage 앱에 추가하는 방법은 비슷하다.

<a id="configuring-authentication-providers"></a>

## 인증 프로바이더 설정

각 내장 프로바이더는 `app-config.yaml`의 `auth` 섹션 아래에 설정 블록이 있다. 다음은 GitHub 프로바이더 예시다.

```yaml
auth:
  environment: development
  providers:
    github:
      development:
        clientId: ${AUTH_GITHUB_CLIENT_ID}
        clientSecret: ${AUTH_GITHUB_CLIENT_SECRET}
```

어떤 설정이 필요한지는 프로바이더별 문서를 참고한다.

여러 인증 방법을 지원한다면 `providers` 키에 인증 프로바이더를 여러 개 둘 수 있다. 각 프로바이더에는 인증 환경(development, production 등)별 설정을 둘 수도 있다. 덕분에 인증 백엔드 하나가 여러 환경을 지원할 수 있다. 예를 들어 로컬 프론트엔드를 배포된 백엔드에 연결해 실행할 수 있다. 로컬 `auth.environment` 설정과 일치하는 프로바이더 설정이 선택된다.

<a id="sign-in-configuration"></a>

## 로그인 설정

인증 프로바이더를 로그인에 쓰려면 프론트엔드 앱과 `auth` 백엔드 플러그인 양쪽에서 설정해야 한다. 백엔드 앱 설정 방법은 [로그인 아이덴티티와 리졸버](./identity-resolver.md)를 참고한다. 이 절의 나머지 부분에서는 프론트엔드 앱의 로그인 설정을 다룬다.

로그인은 사용자 정의 `SignInPage` 앱 컴포넌트를 제공해서 설정한다. 이 컴포넌트는 앱의 다른 어떤 라우트보다 먼저 렌더링되며, 현재 사용자의 아이덴티티를 제공하는 역할을 한다. `SignInPage`는 페이지와 컴포넌트를 몇 개든 렌더링할 수 있고, 백그라운드에서 로직을 실행하면서 빈 화면만 보여 줄 수도 있다. 하지만 결국에는 `onSignInSuccess` 콜백 prop으로 유효한 Backstage 사용자 아이덴티티를 제공해야 하며, 그러면 앱의 나머지 부분이 렌더링된다.

원한다면 `@backstage/core-components`가 제공하는 `SignInPage` 컴포넌트를 쓸 수 있다. 이 컴포넌트는 `SignInProviderConfig` 정의를 담은 `provider` 또는 `providers`(배열) prop을 받는다.

다음 GitHub 예시는 `packages/app/src/App.tsx`에 추가해야 하는 내용을 보여 주며, 어떤 내장 프로바이더에도 맞게 바꿔 쓸 수 있다.

```tsx title="packages/app/src/App.tsx"
import { createApp } from '@backstage/frontend-defaults';
import catalogPlugin from '@backstage/plugin-catalog/alpha';
import { navModule } from './modules/nav';

/* highlight-add-start */
import { githubAuthApiRef } from '@backstage/core-plugin-api';
import { SignInPageBlueprint } from '@backstage/plugin-app-react';
import { SignInPage } from '@backstage/core-components';
import { createFrontendModule } from '@backstage/frontend-plugin-api';

const signInPage = SignInPageBlueprint.make({
  params: {
    loader: async () => props =>
      (
        <SignInPage
          {...props}
          provider={{
            id: 'github-auth-provider',
            title: 'GitHub',
            message: 'Sign in using GitHub',
            apiRef: githubAuthApiRef,
          }}
        />
      ),
  },
});
/* highlight-add-end */

export default createApp({
  features: [
    catalogPlugin,
    navModule,
    /* highlight-add-start */
    createFrontendModule({
      pluginId: 'app',
      extensions: [signInPage],
    }),
    /* highlight-add-end */
  ],
});
```

:::note

`app-config.yaml` 최상위에 `enableExperimentalRedirectFlow: true`를 추가하면 팝업 없이 리디렉션 흐름으로 로그인하도록 설정할 수 있다.

:::

### 여러 프로바이더 사용하기

`providers` prop으로 여러 로그인 방법을 활성화할 수도 있다. 예를 들어 게스트 접근을 허용할 수 있다.

```tsx title="packages/app/src/App.tsx"
import { githubAuthApiRef } from '@backstage/core-plugin-api';
import { SignInPageBlueprint } from '@backstage/plugin-app-react';
import { SignInPage } from '@backstage/core-components';
import { createFrontendModule } from '@backstage/frontend-plugin-api';

const signInPage = SignInPageBlueprint.make({
  params: {
    loader: async () => props =>
      (
        <SignInPage
          {...props}
          /* highlight-add-start */
          providers={[
            'guest',
            {
              id: 'github-auth-provider',
              title: 'GitHub',
              message: 'Sign in using GitHub',
              apiRef: githubAuthApiRef,
            },
          ]}
          /* highlight-add-end */
        />
      ),
  },
});

export default createApp({
  features: [
    catalogPlugin,
    navModule,
    /* highlight-add-start */
    createFrontendModule({
      pluginId: 'app',
      extensions: [signInPage],
    }),
    /* highlight-add-end */
  ],
});
```

### 조건에 따라 로그인 프로바이더 렌더링하기

위 예시에는 게스트와 GitHub 로그인 옵션이 모두 있다. 프로덕션이 아닌 환경에서는 유용하지만, 프로덕션에서는 게스트 접근을 제공하지 않으려는 경우가 대부분이다. 설정 정보를 활용하면 조건에 따라 프로바이더를 쉽게 렌더링할 수 있다.

```tsx title="packages/app/src/App.tsx"
import {
  configApiRef,
  githubAuthApiRef,
  useApi,
} from '@backstage/core-plugin-api';
import { SignInPageBlueprint } from '@backstage/plugin-app-react';
import { SignInPage } from '@backstage/core-components';
import { createFrontendModule } from '@backstage/frontend-plugin-api';

const signInPage = SignInPageBlueprint.make({
  params: {
    /* highlight-add-start */
    loader: async () => props => {
      const configApi = useApi(configApiRef);
      if (configApi.getString('auth.environment') === 'development') {
        return (
          <SignInPage
            {...props}
            providers={[
              'guest',
              {
                id: 'github-auth-provider',
                title: 'GitHub',
                message: 'Sign in using GitHub',
                apiRef: githubAuthApiRef,
              },
            ]}
          />
        );
      }

      return (
        <SignInPage
          {...props}
          provider={{
            id: 'github-auth-provider',
            title: 'GitHub',
            message: 'Sign in using GitHub',
            apiRef: githubAuthApiRef,
          }}
        />
      );
    },
    /* highlight-add-end */
  },
});

export default createApp({
  features: [
    catalogPlugin,
    navModule,
    /* highlight-add-start */
    createFrontendModule({
      pluginId: 'app',
      extensions: [signInPage],
    }),
    /* highlight-add-end */
  ],
});
```

<a id="sign-in-with-proxy-providers"></a>

## 프록시 프로바이더로 로그인하기

일부 인증 프로바이더는 이른바 "프록시" 프로바이더로, 인증 프록시 뒤에서 쓰도록 만들어졌다. [Amazon Application Load Balancer](https://github.com/backstage/backstage/blob/master/contrib/docs/tutorials/aws-alb-aad-oidc-auth.md), [Azure EasyAuth](./microsoft/azure-easyauth.md), [Cloudflare Access](./cloudflare/provider.md), [Google Identity-Aware Proxy](./google/gcp-iap-auth.md), [OAuth2 Proxy](./oauth2-proxy/provider.md)가 여기에 속한다.

프록시 프로바이더를 쓸 때는 다른 로그인 페이지를 쓰게 된다. 프록시에 로그인하고 나면 사용자가 더 할 일이 없기 때문이다. 로그인 페이지는 인증 프로바이더의 `/refresh` 엔드포인트를 호출해 기존 세션을 가져오기만 하면 되며, `ProxiedSignInPage`가 바로 이 일을 한다. `ProxiedSignInPage`를 설정하려면 다음과 같이 프로바이더 ID만 넘기면 된다.

```tsx title="packages/app/src/App.tsx"
import { SignInPageBlueprint } from '@backstage/plugin-app-react';
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { ProxiedSignInPage } from '@backstage/core-components';

const signInPage = SignInPageBlueprint.make({
  params: {
    loader: async () => props =>
      <ProxiedSignInPage {...props} provider="awsalb" />,
  },
});

export default createApp({
  features: [
    catalogPlugin,
    navModule,
    createFrontendModule({
      pluginId: 'app',
      extensions: [signInPage],
    }),
  ],
});
```

인증 백엔드의 프로바이더가 `x-provider-token` 같은 추가 헤더를 요구하면, 이제 `ProxiedSignInPage`의 선택 prop인 `headers`로 설정할 수 있다.

예시:

```tsx
<ProxiedSignInPage
  {...props}
  provider="my-custom-provider"
  /* highlight-next-line */
  headers={{ 'x-some-key': someValue }}
/>
```

헤더를 비동기로 반환할 수도 있다.

```tsx
<ProxiedSignInPage
  {...props}
  provider="my-custom-provider"
  /* highlight-start */
  headers={async () => {
    const someValue = await someFn();
    return { 'x-some-key': someValue };
  }}
  /* highlight-end */
/>
```

이 방법의 단점은 로컬 개발 환경을 설정하기가 번거로울 수 있다는 것이다. 이를 피하려면 앱이 실행되는 환경에 따라 로그인 페이지를 동적으로 고르고, 로컬 개발에서는 (로그인이 아예 필요하다면) 다른 로그인 방법을 쓰면 된다. 구체적인 설정에 따라 `process.env.NODE_ENV` 환경 변수를 보거나, 현재 위치의 `hostname`을 확인하거나, 설정 API로 설정값을 읽어서 로그인 방법을 고를 수 있다. 예시는 다음과 같다.

```tsx title="packages/app/src/App.tsx"
import { configApiRef, useApi } from '@backstage/core-plugin-api';
import { SignInPageBlueprint } from '@backstage/plugin-app-react';
import { ProxiedSignInPage, SignInPage } from '@backstage/core-components';
import {
  createFrontendModule,
  googleAuthApiRef,
} from '@backstage/frontend-plugin-api';

const signInPage = SignInPageBlueprint.make({
  params: {
    loader: async () => props => {
      const configApi = useApi(configApiRef);
      if (configApi.getString('auth.environment') === 'development') {
        return (
          <SignInPage
            {...props}
            provider={{
              id: 'google-auth-provider',
              title: 'Google',
              message: 'Sign In using Google',
              apiRef: googleAuthApiRef,
            }}
          />
        );
      }

      return <ProxiedSignInPage {...props} provider="gcpiap" />;
    },
  },
});

export default createApp({
  features: [
    catalogPlugin,
    navModule,
    createFrontendModule({
      pluginId: 'app',
      extensions: [signInPage],
    }),
  ],
});
```

이처럼 여러 인증 프로바이더를 쓸 때는 어떤 방법을 쓰든 같은 아이덴티티로 판단되도록 각 로그인 리졸버를 설정하는 것이 중요하다.

## 플러그인 개발자를 위한 안내

Backstage 프론트엔드 코어 API는 플러그인 개발자가 사용자 아이덴티티와 서드파티 리소스에 접근할 때 쓰는 유틸리티 API를 제공한다.

### 플러그인 개발자를 위한 아이덴티티

플러그인 개발자가 사용자 아이덴티티에 접근하는 주된 창구는 하나다. `@backstage/core-plugin-api`가 `identityApiRef`로 내보내는 `IdentityApi`다.

`IdentityApi`는 프론트엔드에서 로그인한 사용자의 아이덴티티에 접근하게 해 준다. 사용자의 엔티티 참조, 간단한 프로필 정보, 그리고 Backstage 안에서 인증된 호출을 할 때 사용자를 식별하는 Backstage 토큰을 제공한다.

백엔드 플러그인을 호출할 때는 `@backstage/core-plugin-api`가 `fetchApiRef`로 내보내는 `FetchApi`를 쓰는 것을 권장한다. `FetchApi`는 요청에 Backstage 토큰을 자동으로 넣어 주므로 `IdentityApi`를 직접 다룰 필요가 없다.

### 서드파티 리소스 접근하기

Backstage에서 서드파티 서비스와 통신하는 흔한 패턴은 사용자-서버(user-to-server) 요청이다. 플러그인이 수명이 짧은 OAuth 액세스 토큰을 요청해 외부 서비스 호출을 인증하는 방식이다. 이 호출은 서비스에 직접 하거나 백엔드 플러그인 또는 서비스를 거쳐서 할 수 있다.

사용자-서버 호출에 기대면 프론트엔드와 백엔드 사이의 결합도를 낮게 유지하고, 플러그인이 서드파티 서비스를 쓰는 진입 장벽을 크게 낮출 수 있다. 예를 들어 액세스 토큰을 서버 쪽에 저장하는 세션 기반 시스템과 비교해 보자. 그런 방식에서는 인증 백엔드 플러그인, 그 세션 저장소, 다른 백엔드 플러그인이나 별도 서비스 사이에 훨씬 깊은 결합이 필요하다. Backstage의 목표 중 하나는 새 플러그인을 최대한 쉽게 만들 수 있게 하는 것이며, 사용자-서버 OAuth 기반 인증 방식은 여기에 도움이 된다.

프론트엔드 플러그인은 서비스 프로바이더별 [유틸리티 API](../api/utility-apis.md)로 서드파티 서비스 접근을 요청한다. 이 API는 모두 `githubAuthApiRef`처럼 `*AuthApiRef` 접미사가 붙는다. 전체 프로바이더 목록은 [@backstage/core-plugin-api](https://backstage.io/api/stable/modules/_backstage_core-plugin-api.index.html#alertapiref) 참조 문서를 확인한다.

## 사용자 정의 인증 프로바이더

OAuth2와 SAML용 범용 인증 프로바이더가 있다. 이 표준을 따르는 사용자 정의 인증 프로바이더를 구현할 때 필요한 코드 양을 줄여 준다.

Backstage는 내부적으로 [Passport](http://www.passportjs.org/)를 쓴다. Passport에는 다양한 프로바이더를 위한 인증 전략 라이브러리가 폭넓게 갖춰져 있다. Passport가 지원하는 새 인증 방법을 추가하는 방법은 [인증 프로바이더 추가](add-auth-provider.md)를 참고한다.

<a id="custom-scmauthapi-implementation"></a>

## 사용자 정의 ScmAuthApi 구현

기본 `ScmAuthApi`는 `github`, `gitlab`, `azure`(Azure DevOps), `bitbucketServer`, `bitbucketCloud` 통합을 제공하며, 새 프론트엔드 시스템이 자동으로 만들고 등록한다.

이 통합 중 일부만 필요하다면 [`ScmAuthApi`](https://backstage.io/api/stable/interfaces/_backstage_integration-react.ScmAuthApi.html)를 직접 구현해야 한다. 이 API는 접근하는 리소스에 따라 여러 SCM 시스템을 범용적으로 인증하는 데 쓰이며, 예를 들어 스캐폴더(Scaffolder, 소프트웨어 템플릿)와 Catalog Import 플러그인이 사용한다.

첫 단계는 기본 프로바이더를 만드는 코드를 지우는 것이다.

```ts title="packages/app/src/apis.ts"
import {
  ScmIntegrationsApi,
  scmIntegrationsApiRef,
  /* highlight-add-next-line */
  ScmAuth,
} from '@backstage/integration-react';

export const apis: AnyApiFactory[] = [
  /* highlight-add-next-line */
  ScmAuth.createDefaultApiFactory(),
  // ...
];
```

그런 다음 다음과 같은 코드로 바꾼다. 이렇게 하면 GitHub 프로바이더만 있는 `ApiFactory`가 만들어진다.

```ts title="packages/app/src/apis.ts"
export const apis: AnyApiFactory[] = [
  createApiFactory({
    api: scmAuthApiRef,
    deps: {
      githubAuthApi: githubAuthApiRef,
    },
    factory: ({ githubAuthApi }) =>
      ScmAuth.merge(
        ScmAuth.forGithub(githubAuthApi),
      ),
  });
```

사용자 정의 인증 통합을 쓴다면 `ApiFactory`에 새 프로바이더를 추가할 수 있다.

첫 단계는 `xxxAuthApiRef` 이름 규칙을 따르는 새 인증 참조를 만드는 것이다. 아래 예시는 새 GitHub Enterprise 통합용이다. 이 용도로만 쓴다면 앱 안에 정의해도 되고, `@internal/apis` 같은 API용 공통 내부 패키지 안에 정의해도 된다.

```ts
const gheAuthApiRef: ApiRef<OAuthApi & ProfileInfoApi & SessionApi> =
  createApiRef({
    id: 'internal.auth.ghe',
  });
```

이 새 API 참조는 API 팩토리를 정의해야만 동작한다. 예시는 다음과 같다.

```ts
createApiFactory({
  api: gheAuthApiRef,
  deps: {
    discoveryApi: discoveryApiRef,
    oauthRequestApi: oauthRequestApiRef,
    configApi: configApiRef,
  },
  factory: ({ discoveryApi, oauthRequestApi, configApi }) =>
    GithubAuth.create({
      configApi,
      discoveryApi,
      oauthRequestApi,
      provider: { id: 'ghe', title: 'GitHub Enterprise', icon: () => null },
      defaultScopes: ['read:user'],
      environment: configApi.getOptionalString('auth.environment'),
    }),
});
```

그런 다음 새 API 참조로 ApiFactory에 새 프로바이더를 추가한다.

```ts
createApiFactory({
  api: scmAuthApiRef,
  deps: {
    gheAuthApi: gheAuthApiRef,
    githubAuthApi: githubAuthApiRef,
  },
  factory: ({ githubAuthApi, gheAuthApi }) =>
    ScmAuth.merge(
      ScmAuth.forGithub(githubAuthApi),
      ScmAuth.forGithub(gheAuthApi, {
        host: 'ghe.example.com',
      }),
    ),
});
```

마지막으로 프로바이더 ID(이 예시에서는 `ghe`)를 써서 `auth-backend`에도 프로바이더를 하나 더 추가하고 설정해야 한다.

```ts
import { providers } from '@backstage/plugin-auth-backend';

// packages/backend/src/plugins/auth.ts의 `createRouter`에 다음 옵션을 추가한다
providerFactories: {
  ghe: providers.github.create(),
},
```

새 백엔드 시스템에서는 이를 위해 `authProvidersExtensionPoint`를 활용할 수 있다.

```ts
// your-auth-plugin-module.ts
export const gheAuth = createBackendModule({
  // 대상 플러그인이 auth이므로 이 ID는 정확히 "auth"여야 한다
  pluginId: 'auth',
  // 이 ID는 고유해야 하지만 무엇이든 될 수 있다
  moduleId: 'ghe-auth-provider',
  register(reg) {
    reg.registerInit({
      deps: {
        providers: authProvidersExtensionPoint,
        logger: coreServices.logger,
      },
      async init({ providers, logger }) {
        providers.registerProvider({
          // 이 ID는 실제 프로바이더 설정과 일치해야 한다. 예를 들어
          // auth.providers.ghe를 가리킨다면 "ghe"여야 한다.
          providerId: 'ghe',
          factory: createOAuthProviderFactory({
            authenticator: githubAuthenticator,
            signInResolverFactories: {
              ...commonSignInResolvers,
            },
          }),
        });
      },
    });
  },
});

// backend index.ts
backend.add(gheAuth);
```

## 토큰 발급자 설정

기본적으로 Backstage 인증 백엔드는 발급하는 Backstage 토큰에 쓸 서명 키를 직접 생성하고 자동으로 관리한다. 하지만 이 키는 수명이 짧고 인스턴스를 재시작하면 유지되지 않는다.

대신 사용자가 직접 공개 키와 개인 키 파일을 제공해 발급 토큰에 서명할 수도 있다. 토큰 검증 구현이 키 목록을 공격적으로 캐시하고, 모르는 키 ID를 만나도 새 키를 가져오려 하지 않는 상황에서 유용하다. 이 기능을 켜려면 설정 파일에 다음 설정을 추가한다.

```yaml
auth:
  keyStore:
    provider: 'static'
    static:
      keys:
        # 최소 한 번은 선언해야 하며, 첫 번째 키가 서명에 쓰인다
        - keyId: 'primary'
          publicKeyFile: /path/to/public.key
          privateKeyFile: /path/to/private.key
          algorithm: # 선택 사항. 키 생성에 쓴 알고리즘이며 기본값은 ES256이다
          # 키를 더 추가해 두면 이후 키를 교체할 때 캐시가 이미 그 키를 알고 있게 된다
        - keyId: ...
```

개인 키는 PKCS#8 형식으로, 공개 키는 SPKI 형식으로 저장해야 한다. 다음 단계를 따라 openssl과 ES256 알고리즘으로 공개 키/개인 키 쌍을 생성할 수 있다.

ES256 알고리즘으로 개인 키를 생성한다.

```sh
openssl ecparam -name prime256v1 -genkey -out private.ec.key
```

PKCS#8 형식으로 변환한다.

```sh
openssl pkcs8 -topk8 -inform PEM -outform PEM -nocrypt -in private.ec.key -out private.key
```

공개 키를 추출한다.

```sh
openssl ec -inform PEM -outform PEM -pubout -in private.key -out public.key
```
