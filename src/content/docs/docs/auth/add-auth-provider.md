---
title: 새 프로바이더 모듈 기여하기
description: 새 인증 프로바이더를 추가하는 방법을 다루는 문서
---

:::note

이 문서는 주로 새 인증 프로바이더 지원을 추가하려는 기여자를 위한 것이다.
이 문서를 따라 직접 사용자 정의 프로바이더를 구현할 수도 있지만, 내장
프로바이더를 사용하는 것보다 훨씬 고급 작업이다.

:::

## 인증은 어떻게 동작하는가

Backstage 애플리케이션은 인증에 여러 외부 인증 프로바이더를 사용할 수 있다.
외부 프로바이더는 인증을 처리하는 `AuthProviderRouteHandlers` 인터페이스로
감싼다. 이 인터페이스는 메서드 네 개로 이루어진다. 각 메서드는 (기본적으로)
`/api/auth/[provider]/method` 엔드포인트에서 제공되며, `method`는 다음과 같은
작업을 수행한다.

```text
  /auth/[provider]/start -> Initiate a login from the web page
  /auth/[provider]/handler/frame -> Handle a finished authentication operation
  /auth/[provider]/refresh -> Refresh the validity of a login
  /auth/[provider]/logout -> Log out a logged-in user
```

흐름은 다음과 같다.

1. 사용자가 로그인을 시도한다.
2. `auth` 엔드포인트를 가리키는 팝업 창이 열린다. 이 엔드포인트는 초기 준비를
   한 뒤, 팝업 안에서 사용자를 외부 인증기(authenticator)로 리디렉션한다.
3. 인증기는 사용자를 검증하고 검증 결과(성공 또는 실패)를 래퍼의
   엔드포인트(`handler/frame`)로 반환한다.
4. `handler/frame`이 렌더링한 웹 페이지가 팝업 창을 연 웹 페이지에 알맞은
   응답을 보내고, 팝업이 닫힌다.
5. 사용자가 UI를 클릭해 로그아웃하면 웹 페이지가 사용자를 로그아웃하는 요청을
   보낸다.

## 직접 인증 래퍼 구현하기

모든 인증 래퍼의 핵심 인터페이스는 `AuthProviderRouteHandlers`다. 이
인터페이스에는 앞 절에서 설명한 API에 대응하는 메서드 네 개가 있다. 모든 인증
래퍼는 이 인터페이스를 구현해야 한다.

로그인을 시작하면 프론트엔드가 팝업 창을 띄워 사용자가 로그인을 시작할 수 있게
한다. 이 로그인 요청은 `/start` 엔드포인트로 가며, `start` 메서드가 처리한다.

`start` 메서드는 외부 인증 프로바이더로 리디렉션한다. 외부 인증 프로바이더는
요청을 인증하고 `/handler/frame` 엔드포인트로 다시 리디렉션하며, 이 엔드포인트는
`frameHandler` 메서드가 처리한다.

`frameHandler`는 HTML 응답을 반환한다. 이 응답에는 요청 결과를 담아 프론트엔드
창으로 `postMessage`를 보내는 스크립트가 들어 있다. `WebMessageResponse` 타입은
`postMessage`가 프론트엔드로 보내는 메시지다.

`postMessageResponse` 유틸리티 함수는 CORS가 제대로 처리되도록 `postMessage`
응답을 생성하는 로직을 감싼다. 이 함수는 `express.Response`, `WebMessageResponse`,
프론트엔드 URL(`appOrigin`)을 파라미터로 받아 스크립트와 메시지가 담긴 HTML
페이지를 반환한다.

### 인증 환경 분리

`env` 개념은 인증 백엔드가 동작하는 방식의 핵심이다. 인증 백엔드는 `env` 쿼리
파라미터로 애플리케이션이 실행 중인 환경(`development`, `staging`, `production`
등)을 식별한다. 각 런타임은 여러 환경을 동시에 지원할 수 있으며, `env`
파라미터에 따라 요청마다 알맞은 핸들러를 찾아 전달한다.

`OAuthEnvironmentHandler`는 `OAuthHandlers`를 감싸는 유틸리티 래퍼로, 여러
`env`를 지원하면서 `AuthProviderRouteHandlers` 인터페이스를 구현한다.

(같지만 환경이 다른) OAuth 프로바이더 인스턴스를 만들려면
`OAuthEnvironmentHandler.mapConfig`를 사용한다. 이 함수는 환경별 설정을 담은
맵 형태의 설정 오브젝트를 순회하는 헬퍼다. 사용 예는 기존 OAuth 프로바이더 중
하나를 참고한다.

다음과 같은 설정이 있다고 하자.

```yaml
development:
  clientId: abc
  clientSecret: secret
production:
  clientId: xyz
  clientSecret: supersecret
```

`OAuthEnvironmentHandler.mapConfig(config, envConfig => ...)`를 호출하면 최상위
`development`와 `production` 키로 설정을 나누고 각 블록을 `envConfig`로 넘긴다.

편의를 위해 `AuthProviderFactory`라는 팩토리 함수를 구현해야 한다. 이 함수는
주어진 프로바이더에 대한 `AuthProviderRouteHandlers`를 생성한다.

지원하는 모든 프로바이더는 여러 환경의 인증을 처리할 수 있는
`OAuthEnvironmentHandler`를 반환하는 `AuthProviderFactory`를 제공한다.

## Passport

지원하는 인증 [전략](http://www.passportjs.org/packages/)이 폭넓기 때문에
인증 플랫폼으로 [Passport](http://www.passportjs.org/)를 선택했다.

## 새 전략 프로바이더를 추가하는 방법

### 빠른 안내

[1.](#create-new-auth-provider-module) 필요에 따라 새 인증 프로바이더 모듈을 만들거나 [프록시 인증 기반 프로바이더를 추가한다](#creating-proxy-auth-based-provider).

[2.](#add-the-provider-to-the-backend) 백엔드에 프로바이더를 추가한다.

<a id="create-new-auth-provider-module"></a>

### 새 인증 프로바이더 모듈 만들기

이 예시에서는 foobar라는 가상 서비스용 인증 모듈을 만든다.

`yarn new`로 새 모듈을 만든다. `backend-module`을 고르고 플러그인 ID로
`auth-backend`, 모듈 ID로 `foobar-provider`를 입력한다.

모듈이 알맞은 passport 프로바이더를 의존성으로 갖고 있는지 확인한다.

```bash
cd plugins/auth-backend-backend-module-foobar-provider
yarn add passport-provider-a
yarn add @types/passport-provider-a
```

### OAuth 기반 프로바이더 추가하기

이제 `authProvidersExtensionPoint`로 인증 백엔드를 확장하는 새 모듈을 만든다.

```ts title="plugins/auth-backend-foobar-provider/src/module.ts"
import { createBackendModule } from '@backstage/backend-plugin-api';
import {
  authProvidersExtensionPoint,
  commonSignInResolvers,
  createOAuthProviderFactory,
} from '@backstage/plugin-auth-node';
import { providerAuthenticator } from './authenticator';

/** @public */
export const authModuleFoobarProvider = createBackendModule({
  pluginId: 'auth',
  moduleId: 'foobar',
  register(reg) {
    reg.registerInit({
      deps: {
        providers: authProvidersExtensionPoint,
      },
      async init({ providers }) {
        providers.registerProvider({
          providerId: 'foobar',
          factory: createOAuthProviderFactory({
            authenticator: providerAuthenticator,
            signInResolverFactories: {
              ...commonSignInResolvers,
            },
          }),
        });
      },
    });
  },
});
```

옵션을 설정할 수 있는 프로바이더 전용 리졸버가 필요하면
`createSignInResolverFactory`로 팩토리를 만들어 `signInResolverFactories`에
추가한다. `optionsSchema`는 동기식
[Standard Schema](https://standardschema.dev/) 검증과 draft-07 Standard JSON Schema
변환을 지원해야 한다. Zod를 쓴다면 `zod@^4.2.0`을 사용하고 `z`를 `zod`에서
가져온다. 도입 조직이 옵션 없이 `app-config.yaml`에서 리졸버를 선택할 수 있게
하려면 선택적(optional) 스키마를 사용한다.

이제 passport 패키지의 `Strategy`를 사용해 프로바이더의 실제 인증기를 구현해 보자.
인증기는 passport 전략을 만들고, 설정 파일의 시크릿을 사용해 인증 흐름을 처리한다.

```ts title="plugins/auth-backend-foobar-provider/src/authenticator.ts"
import { Strategy as ProviderStrategy } from 'passport-provider-a';
import {
  createOAuthAuthenticator,
  PassportOAuthAuthenticatorHelper,
  PassportOAuthDoneCallback,
  PassportProfile,
} from '@backstage/plugin-auth-node';

/** @public */
export const providerAuthenticator = createOAuthAuthenticator({
  defaultProfileTransform:
    PassportOAuthAuthenticatorHelper.defaultProfileTransform,
  scopes: {
    // 프로바이더가 요구하는 스코프
    required: ['openid', 'email', 'profile', 'offline_access'],
  },
  initialize({ callbackUrl, config }) {
    const clientId = config.getString('clientId');
    const clientSecret = config.getString('clientSecret');

    return PassportOAuthAuthenticatorHelper.from(
      new ProviderStrategy(
        {
          clientID: clientId,
          clientSecret: clientSecret,
          // ... 기타 옵션
        },
        (
          accessToken: string,
          refreshToken: string,
          params: any,
          fullProfile: PassportProfile,
          done: PassportOAuthDoneCallback,
        ) => {
          done(
            undefined,
            { fullProfile, params, accessToken },
            { refreshToken },
          );
        },
      ),
    );
  },

  async start(input, helper) {
    return helper.start(input);
  },

  async authenticate(input, helper) {
    return helper.authenticate(input);
  },

  async refresh(input, helper) {
    return helper.refresh(input);
  },
});
```

코드베이스에 이미 구현된 인증기의 예는 다음과 같다.

- [Google](https://github.com/backstage/backstage/blob/master/plugins/auth-backend-module-google-provider/src/authenticator.ts)
- [GitHub](https://github.com/backstage/backstage/blob/master/plugins/auth-backend-module-github-provider/src/authenticator.ts)
- [Okta](https://github.com/backstage/backstage/blob/master/plugins/auth-backend-module-okta-provider/src/authenticator.ts)

<a id="creating-proxy-auth-based-provider"></a>

### 프록시 인증 기반 프로바이더 만들기

프록시 인증 프로바이더는 Google IAP나 AWS ALB처럼 다른 프로바이더를 사용해 인증하는 프로바이더다. 이 두 프로바이더는 Backstage가 이미 지원한다는 점에 유의한다.

구현은 OAuth 프로바이더와 비슷하지만 `authenticator` 함수가 다르다. 코드베이스에는 프록시 프로바이더를 구현하는 예가 이미 있다. [auth-backend-module-gcp-iap-provider](https://github.com/backstage/backstage/tree/master/plugins/auth-backend-module-gcp-iap-provider)와 [auth-backend-module-aws-alb-provider](https://github.com/backstage/backstage/tree/master/plugins/auth-backend-module-aws-alb-provider)를 참고한다.

#### 검증 콜백

> 전략에는 검증 콜백(verify callback)이라는 것이 필요하다. 검증 콜백의 목적은
> 자격 증명을 가진 사용자를 찾는 것이다. Passport는 요청을 인증할 때 요청에 담긴
> 자격 증명을 파싱한다. 그런 다음 그 자격 증명을 인자로 검증 콜백을
> 호출한다[...]. 자격 증명이 유효하면 검증 콜백은 done을 호출해 인증된 사용자를
> Passport에 넘긴다.
>
> 자격 증명이 유효하지 않으면(예: 비밀번호가 틀리면) 인증 실패를 알리기 위해
> 사용자 대신 false를 넘겨 done을 호출해야 한다.
>
> <http://www.passportjs.org/docs/configure/>

<a id="add-the-provider-to-the-backend"></a>

### 백엔드에 프로바이더 추가하기

새 모듈을 추가하는 과정은 다른 종류의 모듈이나 백엔드 플러그인과 같다.

이 프로바이더를 내부에서만 쓴다면 `packages/backend/src/index.ts`에 추가하는 import 경로는 다음과 비슷하다.

```ts
backend.add(import('@internal/plugin-auth-backend-module-foobar-provider'));
```

이 모듈을 Backstage에 직접 기여한다면 다음과 같이 가져온다.

```ts
backend.add(import('@backstage/plugin-auth-backend-module-foobar-provider'));
```

이렇게 하면 `auth-backend`가 다음 엔드포인트를 자동으로 추가한다.

```ts
router.get('/auth/providerA/start');
router.get('/auth/providerA/handler/frame');
router.post('/auth/providerA/handler/frame');
router.post('/auth/providerA/logout');
router.get('/auth/providerA/refresh'); // if supported
router.post('/auth/providerA/refresh'); // if supported
```

보다시피 각 엔드포인트에는 `/auth`와 프로바이더 이름이 접두사로 붙는다.

### 새 프로바이더 테스트하기

`curl -i localhost:7007/api/auth/providerA/start`를 실행하면 `Location` 헤더가
있는 `302` 리디렉션이 반환되어야 한다. 이 헤더의 URL을 웹 브라우저에 붙여 넣으면
인가 흐름이 시작되어야 한다.
