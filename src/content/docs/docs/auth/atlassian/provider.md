---
title: Atlassian 인증 프로바이더
description: Backstage에 Atlassian을 인증 프로바이더로 추가하기
sidebar:
  label: Atlassian
---

Backstage `core-plugin-api` 패키지에는 Atlassian 제품으로 사용자를 인증하는
Atlassian 인증 프로바이더가 들어 있다. 이 인증은 다음 API의 스코프**만**
제공한다.

- Confluence API
- User REST API
- Jira platform REST API
- Jira Service Desk API
- Personal data reporting API
- User identity API

## Atlassian 개발자 콘솔에서 OAuth 2.0 (3LO) 앱 만들기

Atlassian 인증을 추가하려면 OAuth 2.0 (3LO) 앱을 만들어야 한다.

`https://developer.atlassian.com/console/myapps/`로 이동한다.

`Create` 드롭다운을 클릭하고 `OAuth 2.0 integration`을 선택한다.

통합 이름을 입력하고 `Create` 버튼을 클릭한다.

로컬 개발용 설정은 다음과 같다.

- Callback URL: `http://localhost:7007/api/auth/atlassian/handler/frame`
- 순환(rotating) 갱신 토큰을 사용한다.
- 권한에서 `User identity API` 아래의 `View user profile`을 현재 로그인한
  사용자에 대해 **반드시** 활성화해야 한다.

## 설정

그런 다음 `app-config.yaml`의 최상위 `auth` 설정 아래에 프로바이더 설정을 추가한다.

```yaml
auth:
  environment: development
  providers:
    atlassian:
      development:
        clientId: ${AUTH_ATLASSIAN_CLIENT_ID}
        clientSecret: ${AUTH_ATLASSIAN_CLIENT_SECRET}
        audience: 'https://api.atlassian.com'
        callbackUrl: 'https://backstage.example.com/api/auth/atlassian/handler/frame'
        additionalScopes:
          - 'read:jira-user'
          - 'read:jira-work'
        ## 사용자 세션 수명을 설정하려면 주석을 해제한다
        # sessionDuration: { hours: 24 } # `ms` 라이브러리 형식(예: '24h', '2 days'), ISO 기간, 코드에서 쓰는 "사람이 읽는 기간"을 지원한다
        signIn:
          resolvers:
            # 다른 리졸버는 https://backstage.io/docs/auth/atlassian/provider#resolvers 참고
            - resolver: emailMatchingUserEntityProfileEmail
```

Atlassian 프로바이더는 다음 설정 키로 이루어진 구조다.

- `clientId`: 개발자 콘솔에서 생성한 Key.
- `clientSecret`: 생성한 Key에 연결된 Secret.
- `audience`: (선택) 토큰의 대상 수신자를 지정한다.
- `callbackUrl`: (선택) Atlassian OAuth 설정에 지정한 리디렉션 URL과 일치해야 한다.
- `additionalScopes` : (선택) Atlassian에 추가로 요청하는 권한.

**참고:** `offline_access`, `read:jira-work`, `read:jira-user` 스코프는 기본으로 제공된다.

### 선택 항목

- `sessionDuration`: 사용자 세션의 수명.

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
yarn --cwd packages/backend add @backstage/plugin-auth-backend-module-atlassian-provider
```

그런 다음 다음 줄을 추가한다.

```ts title="in packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-auth-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-auth-backend-module-atlassian-provider'));
/* highlight-add-end */
```

## Backstage 프론트엔드에 프로바이더 추가하기

프론트엔드에 프로바이더를 추가하려면 [로그인 페이지에 프로바이더 추가하기](../index.md#sign-in-configuration)에 나온 대로
`atlassianAuthApi` 참조와 `SignInPage` 컴포넌트를 추가한다.
