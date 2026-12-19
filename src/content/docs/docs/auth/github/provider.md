---
title: GitHub 인증 프로바이더
description: Backstage에 GitHub OAuth를 인증 프로바이더로 추가하기
sidebar:
  label: GitHub
---

Backstage `core-plugin-api` 패키지에는 GitHub 또는 GitHub Enterprise OAuth로
사용자를 인증하는 GitHub 인증 프로바이더가 들어 있다.

<a id="create-an-oauth-app-on-github"></a>

## GitHub에서 OAuth 앱 만들기

GitHub 인증을 추가하려면 GitHub
[개발자 설정](https://github.com/settings/developers)에서 GitHub App이나 OAuth
App을 만들어야 한다. `Homepage URL`은 Backstage 프론트엔드를 가리켜야 하고,
`Authorization callback URL`은 인증 백엔드를 가리킨다.

GitHub App을 쓴다면 허용 스코프는 그 앱의 일부로 설정된다는 점에 유의한다. 즉
사용하는 플러그인이 어떤 스코프를 요구하는지 확인해야 하므로, 플러그인 README에서
그 정보를 꼭 확인한다.

로컬 개발용 설정은 다음과 같다.

- Application name: Backstage(또는 사용자 정의 앱 이름)
- Homepage URL: `http://localhost:3000`
- Authorization callback URL: `http://localhost:7007/api/auth/github/handler/frame`

### GitHub App과 GitHub OAuth App의 차이

GitHub App은 OAuth 스코프를 앱 설치 수준에서 처리한다. 따라서 프론트엔드에서
`getAccessToken`을 호출할 때 넘기는 `scope` 파라미터는 효과가 없다. 오픈 소스
플러그인에서 `getAccessToken`을 호출할 때는 그래도 알맞은 스코프를 넣어야 하며,
GitHub App에 필요한 스코프를 플러그인 README에도 문서화해야 한다.

## 설정

그런 다음 `app-config.yaml`의 최상위 `auth` 설정 아래에 프로바이더 설정을 추가한다.

```yaml
auth:
  environment: development
  providers:
    github:
      development:
        clientId: ${AUTH_GITHUB_CLIENT_ID}
        clientSecret: ${AUTH_GITHUB_CLIENT_SECRET}
        ## GitHub Enterprise를 사용한다면 주석을 해제한다
        # enterpriseInstanceUrl: ${AUTH_GITHUB_ENTERPRISE_INSTANCE_URL}
        ## 사용자 세션 수명을 설정하려면 주석을 해제한다
        # sessionDuration: { hours: 24 } # `ms` 라이브러리 형식(예: '24h', '2 days'), ISO 기간, 코드에서 쓰는 "사람이 읽는 기간"을 지원한다
        signIn:
          resolvers:
            # 다른 리졸버는 https://backstage.io/docs/auth/github/provider#resolvers 참고
            - resolver: userIdMatchingUserEntityAnnotation
```

GitHub 프로바이더는 다음 설정 키로 이루어진 구조다.

- `clientId`: GitHub에서 생성한 클라이언트 ID. 예:
  `b59241722e3c3b4816e2`
- `clientSecret`: 생성한 클라이언트 ID에 연결된 클라이언트 시크릿.
- `enterpriseInstanceUrl` (선택): GitHub Enterprise 인스턴스의 기본 URL. 예:
  `https://ghe.<company>.com`. GitHub Enterprise에서만 필요하다.
- `callbackUrl` (선택): GitHub가 OAuth 흐름을 시작할 때 사용할 콜백 URL. 예:
  `https://your-intermediate-service.com/handler`. Backstage가 직접 받는 쪽이
  아닐 때만 필요하다(예: OAuth 앱 하나를 여러 Backstage 인스턴스가 쓰는 경우).
- `sessionDuration` (선택): 사용자 세션의 수명.
- `signIn`: 로그인 과정의 설정. 인증 프로바이더의 사용자를 Backstage 카탈로그의
  사용자 엔티티와 매칭할 때 사용할 **리졸버**도 여기에 포함된다(보통 리졸버
  하나면 충분하다).

<a id="resolvers"></a>

### 리졸버

이 프로바이더에는 바로 쓸 수 있는 리졸버가 몇 가지 내장되어 있다.

- `emailMatchingUserEntityProfileEmail`: 인증 프로바이더에서 받은 이메일 주소를 `spec.profile.email` 값이 일치하는 User 엔티티와 매칭한다. 일치하는 항목이 없으면 `NotFoundError`를 던진다.
- `emailLocalPartMatchingUserEntityName`: 인증 프로바이더에서 받은 이메일 주소의 [로컬 파트](https://en.wikipedia.org/wiki/Email_address#Local-part)를 `name` 값이 일치하는 User 엔티티와 매칭한다. 일치하는 항목이 없으면 `NotFoundError`를 던진다.
- `userIdMatchingUserEntityAnnotation`: GitHub 사용자 ID를 `github.com/user-id` 어노테이션 값이 일치하는 User 엔티티와 매칭한다. 일치하는 항목이 없으면 `NotFoundError`를 던진다.
- `usernameMatchingUserEntityName`(사용 중단(deprecated)): 인증 프로바이더에서 받은 사용자 이름을 `name` 값이 일치하는 User 엔티티와 매칭한다. 일치하는 항목이 없으면 `NotFoundError`를 던진다.

:::caution

GitHub 사용자 이름은 바뀔 수 있고, 바뀐 이름을 다른 사용자가 쓸 수도 있다.
변하지 않는 GitHub 사용자 ID를 쓰는 `userIdMatchingUserEntityAnnotation`을 사용하는 것이 좋다.

:::

:::note

리졸버는 순서대로 시도하며, `NotFoundError`를 던질 때만 건너뛴다.

:::

이 리졸버들이 요구에 맞지 않으면 사용자 정의 리졸버를 만들 수 있다. 방법은 로그인 아이덴티티와 리졸버 문서의 [사용자 정의 리졸버 만들기](../identity-resolver.md#building-custom-resolvers) 절에서 다룬다.

## 백엔드 설치

백엔드에 프로바이더를 추가하려면 먼저 다음 명령을 실행해 패키지를 설치한다.

```bash title="from your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-auth-backend-module-github-provider
```

그런 다음 다음 줄을 추가한다.

```ts title="in packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-auth-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-auth-backend-module-github-provider'));
/* highlight-add-end */
```

## Backstage 프론트엔드에 프로바이더 추가하기

프론트엔드에 프로바이더를 추가하려면 [로그인 페이지에 프로바이더 추가하기](../index.md#sign-in-configuration)에 나온 대로
`githubAuthApi` 참조와 `SignInPage` 컴포넌트를 추가한다.
