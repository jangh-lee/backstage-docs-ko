---
title: Auth0 인증 프로바이더
description: Backstage에 Auth0를 인증 프로바이더로 추가하기
sidebar:
  label: Auth0
---

Backstage `core-plugin-api` 패키지에는 OAuth로 사용자를 인증하는 Auth0 인증
프로바이더가 들어 있다.

## Auth0 애플리케이션 만들기

1. [Auth0 대시보드](https://manage.auth0.com/dashboard/)에 로그인한다.
2. **Applications**로 이동한다.
3. 애플리케이션을 만든다.
   - Name: Backstage(또는 사용자 정의 앱 이름)
   - Application type: 단일 페이지 웹 애플리케이션(Single Page Web Application)
4. Settings 탭을 클릭한다.
5. `Application URIs` > `Allowed Callback URLs` 아래에 다음을 추가한다.
   `http://localhost:7007/api/auth/auth0/handler/frame`
6. `Save Changes`를 클릭한다.

## 설정

그런 다음 `app-config.yaml`의 최상위 `auth` 설정 아래에 프로바이더 설정을 추가한다.

```yaml
auth:
  environment: development
  providers:
    auth0:
      development:
        clientId: ${AUTH_AUTH0_CLIENT_ID}
        clientSecret: ${AUTH_AUTH0_CLIENT_SECRET}
        domain: ${AUTH_AUTH0_DOMAIN_ID}
        audience: ${AUTH_AUTH0_AUDIENCE}
        connection: ${AUTH_AUTH0_CONNECTION}
        connectionScope: ${AUTH_AUTH0_CONNECTION_SCOPE}
        organization: ${AUTH_AUTH0_ORGANIZATION_ID}
        ## 사용자에게 프롬프트를 표시할지 Auth0가 결정하게 하려면 주석을 해제한다
        # prompt: auto
        ## 사용자 세션 수명을 설정하려면 주석을 해제한다
        # sessionDuration: { hours: 24 } # `ms` 라이브러리 형식(예: '24h', '2 days'), ISO 기간, 코드에서 쓰는 "사람이 읽는 기간"을 지원한다
  session:
    secret: ${AUTH_SESSION_SECRET}
```

Auth0 프로바이더는 다음 설정 키로 이루어진 구조다.

- `clientId`: Auth0 Application 페이지에서 확인할 수 있는 애플리케이션 클라이언트 ID.
- `clientSecret`: Auth0 Application 페이지에서 확인할 수 있는 애플리케이션
  클라이언트 시크릿.
- `domain`: Auth0 Application 페이지에서 확인할 수 있는 애플리케이션 도메인.

이 밖에도 동작하려면 다음 설정이 필요하다.

- `session.secret`: 세션 시크릿은 애플리케이션이 세션 상태를 유지하려고 설정하는 쿠키에 서명하거나 쿠키를 암호화하는 데 쓰는 키다. 여기서 'your session secret'은 애플리케이션만 아는 길고 복잡하며 고유한 문자열로 바꿔야 한다.

Auth0는 세션이 필요하므로 세션에 시크릿 키를 지정해야 한다.

### 선택 항목

- `audience`: 토큰의 대상 수신자.
- `connection`: 소셜 아이덴티티 프로바이더 이름. 사용할 수 있는 소셜 커넥션은 [Auth0 Social Connections](https://marketplace.auth0.com/features/social-connections)에서 확인한다.
- `connectionScope`: 대화형 토큰 요청에 넣을 추가 스코프. 항상 `connection` 파라미터와 함께 사용해야 한다.
- `prompt`: Auth0로 보내는 프롬프트를 제어한다. `auto`로 설정하면 이 파라미터를
  생략하고 사용자에게 프롬프트를 표시할지 Auth0가 결정한다. 다른 값은 Auth0로
  그대로 전달된다. 기본값은 `consent`다.
- `sessionDuration`: 사용자 세션의 수명.
- `organization`: 로그인 흐름에서 대상으로 삼을 특정 조직 ID를 지정한다.

<a id="resolvers"></a>

### 리졸버

이 프로바이더에는 바로 쓸 수 있는 리졸버가 몇 가지 내장되어 있다.

- `emailMatchingUserEntityProfileEmail`: 인증 프로바이더에서 받은 이메일 주소를 `spec.profile.email` 값이 일치하는 User 엔티티와 매칭한다. 일치하는 항목이 없으면 `NotFoundError`를 던진다.
- `emailLocalPartMatchingUserEntityName`: 인증 프로바이더에서 받은 이메일 주소의 [로컬 파트](https://en.wikipedia.org/wiki/Email_address#Local-part)를 `name` 값이 일치하는 User 엔티티와 매칭한다. 일치하는 항목이 없으면 `NotFoundError`를 던진다.

:::note

리졸버는 순서대로 시도하며, `NotFoundError`를 던질 때만 건너뛴다.

:::

이 리졸버들이 요구에 맞지 않으면 사용자 정의 리졸버를 만들 수 있다. 방법은 로그인 아이덴티티와 리졸버 문서의 [사용자 정의 리졸버 만들기](../identity-resolver.md#building-custom-resolvers) 절에서 다룬다.

## 백엔드 설치

백엔드에 프로바이더를 추가하려면 먼저 다음 명령을 실행해 패키지를 설치한다.

```bash title="from your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-auth-backend-module-auth0-provider
```

그런 다음 다음 줄을 추가한다.

```ts title="packages/backend/src/index.ts"
import { createBackend } from '@backstage/backend-defaults';
//...
backend.add(import('@backstage/plugin-auth-backend'));
// highlight-add-next-line
backend.add(import('@backstage/plugin-auth-backend-module-auth0-provider'));
//...
```

## Backstage 프론트엔드에 프로바이더 추가하기

프론트엔드에 프로바이더를 추가하려면 [로그인 페이지에 프로바이더 추가하기](../index.md#sign-in-configuration)에 나온 대로
`auth0AuthApi` 참조와 `SignInPage` 컴포넌트를 추가한다.
