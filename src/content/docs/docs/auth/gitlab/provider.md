---
title: GitLab 인증 프로바이더
description: Backstage에 GitLab OAuth를 인증 프로바이더로 추가하기
sidebar:
  label: GitLab
---

Backstage `core-plugin-api` 패키지에는 GitLab OAuth로 사용자를 인증하는 GitLab
인증 프로바이더가 들어 있다.

## GitLab에서 OAuth 앱 만들기

GitLab 인증을 지원하려면 [GitLab 설정](https://gitlab.com/-/profile/applications)에서
Application을 만들어야 한다. `Redirect URI`는 Backstage 백엔드의 인증 핸들러를
가리켜야 한다.

1. Application Name을 `backstage-dev`나 그와 비슷한 이름으로 설정한다.
2. Authorization Callback URL은 Backstage에 설정한 리디렉션 URI와 일치해야 한다.
   1. 로컬 개발 환경에서는 `http://localhost:7007/api/auth/gitlab/handler/frame`으로 설정한다.
   2. 로컬이 아닌 배포 환경에서는 `http://{APP_FQDN}:{APP_BACKEND_PORT}/api/auth/gitlab/handler/frame`으로 설정한다.
   3. 목록에서 다음 스코프를 선택한다.
      - [x] `api` API에 대한 전체 읽기·쓰기 접근 권한을 부여한다. 사용자가 자기 권한으로 머지 리퀘스트를 만들어야 할 때만 필요하다.
      - [x] `read_api` 모든 그룹과 프로젝트, 컨테이너 레지스트리, 패키지 레지스트리를 포함해 API에 대한 읽기 접근 권한을 부여한다.
      - [x] `read_user` /user API 엔드포인트로 인증된 사용자의 프로필(사용자 이름, 공개 이메일, 전체 이름 포함)에 대한 읽기 전용 접근 권한을 부여한다. /users 아래의 읽기 전용 API 엔드포인트 접근 권한도 부여한다.
      - [x] `read_repository` (API가 아닌) Git-over-HTTP로 비공개 프로젝트의 리포지터리에 대한 읽기 전용 접근 권한을 부여한다.
      - [x] `write_repository` (API가 아닌) Git-over-HTTP로 비공개 프로젝트의 리포지터리에 대한 읽기·쓰기 접근 권한을 부여한다.
      - [x] `openid` OpenID Connect로 GitLab에 인증할 수 있는 권한을 부여한다. 사용자의 프로필과 그룹 멤버십에 대한 읽기 전용 접근 권한도 부여한다.
      - [x] `profile` OpenID Connect로 사용자 프로필 데이터에 대한 읽기 전용 접근 권한을 부여한다.
      - [x] `email` OpenID Connect로 사용자의 기본 이메일 주소에 대한 읽기 전용 접근 권한을 부여한다.

## 설정

그런 다음 `app-config.yaml`의 최상위 `auth` 설정 아래에 프로바이더 설정을 추가한다.

```yaml
auth:
  environment: development
  providers:
    gitlab:
      development:
        clientId: ${AUTH_GITLAB_CLIENT_ID}
        clientSecret: ${AUTH_GITLAB_CLIENT_SECRET}
        ## 자체 호스팅 GitLab을 사용한다면 주석을 해제한다
        # audience: https://gitlab.company.com
        ## 사용자 정의 리디렉션 URI를 사용한다면 주석을 해제한다
        # callbackUrl: https://${BASE_URL}/api/auth/gitlab/handler/frame
        ## 사용자 세션 수명을 설정하려면 주석을 해제한다
        # sessionDuration: { hours: 24 } # `ms` 라이브러리 형식(예: '24h', '2 days'), ISO 기간, 코드에서 쓰는 "사람이 읽는 기간"을 지원한다
        signIn:
          resolvers:
            # 다른 리졸버는 https://backstage.io/docs/auth/gitlab/provider#resolvers 참고
            - resolver: usernameMatchingUserEntityName
```

GitLab 프로바이더는 설정 키 세 개로 이루어진 구조다.

- `clientId`: GitLab에서 생성한 Application ID. 예:
  `4928c033ab3d592845c044a653bc20583baf84f2e67b954c6fdb32a532ab76c9`
- `clientSecret`: Application 시크릿
- `audience` (선택): 자체 호스팅 GitLab 인스턴스의 기본 URL. 예:
  `https://gitlab.company.com`
- `callbackUrl` (선택): GitLab OAuth 앱을 만들 때 등록한 Redirect URI와 일치하는 URL. 예:
  `https://$backstage.acme.corp/api/auth/gitlab/handler/frame`
  참고: GitLab OAuth의 특이한 동작 때문에 URL의 'frame' 뒤에 `/`가 붙지 않도록 해야 한다.
- `sessionDuration` (선택): 사용자 세션의 수명.

<a id="resolvers"></a>

### 리졸버

이 프로바이더에는 바로 쓸 수 있는 리졸버가 몇 가지 내장되어 있다.

- `emailMatchingUserEntityProfileEmail`: 인증 프로바이더에서 받은 이메일 주소를 `spec.profile.email` 값이 일치하는 User 엔티티와 매칭한다. 일치하는 항목이 없으면 `NotFoundError`를 던진다.
- `emailLocalPartMatchingUserEntityName`: 인증 프로바이더에서 받은 이메일 주소의 [로컬 파트](https://en.wikipedia.org/wiki/Email_address#Local-part)를 `name` 값이 일치하는 User 엔티티와 매칭한다. 일치하는 항목이 없으면 `NotFoundError`를 던진다.
- `usernameMatchingUserEntityName`: 인증 프로바이더에서 받은 사용자 이름을 `name` 값이 일치하는 User 엔티티와 매칭한다. 일치하는 항목이 없으면 `NotFoundError`를 던진다.
- `userIdMatchingUserEntityAnnotation`: GitLab 사용자 ID를 `gitlab.com/user-id` 어노테이션(자체 호스팅 GitLab 인스턴스라면 `{integration-host}/user-id`) 값이 일치하는 User 엔티티와 매칭한다. 일치하는 항목이 없으면 `NotFoundError`를 던진다.

:::note

리졸버는 순서대로 시도하며, `NotFoundError`를 던질 때만 건너뛴다.

:::

이 리졸버들이 요구에 맞지 않으면 사용자 정의 리졸버를 만들 수 있다. 방법은 로그인 아이덴티티와 리졸버 문서의 [사용자 정의 리졸버 만들기](../identity-resolver.md#building-custom-resolvers) 절에서 다룬다.

## 백엔드 설치

백엔드에 프로바이더를 추가하려면 먼저 다음 명령을 실행해 패키지를 설치한다.

```bash title="from your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-auth-backend-module-gitlab-provider
```

그런 다음 다음 줄을 추가한다.

```ts title="in packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-auth-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-auth-backend-module-gitlab-provider'));
/* highlight-add-end */
```

## Backstage 프론트엔드에 프로바이더 추가하기

프론트엔드에 프로바이더를 추가하려면 [로그인 페이지에 프로바이더 추가하기](../index.md#sign-in-configuration)에 나온 대로
`gitlabAuthApi` 참조와 `SignInPage` 컴포넌트를 추가한다.
