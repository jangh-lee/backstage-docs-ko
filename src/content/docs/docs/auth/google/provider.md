---
title: Google 인증 프로바이더
description: Backstage에 Google OAuth를 인증 프로바이더로 추가하기
sidebar:
  label: Google
---

Backstage `core-plugin-api` 패키지에는 Google OAuth로 사용자를 인증하는 Google
인증 프로바이더가 들어 있다.

## OAuth 자격 증명 만들기

Google 인증을 지원하려면 OAuth 자격 증명을 만들어야 한다.

1. [Google 콘솔](https://console.cloud.google.com)에 로그인한다.
2. 상단 바의 드롭다운 메뉴에서 프로젝트를 선택하거나 새로 만든다.
3. 다음 메뉴로 이동한다.
   [APIs & Services > Credentials](https://console.cloud.google.com/apis/credentials)
4. **Create Credentials**를 클릭하고 `OAuth client ID`를 선택한다.
5. 필요하다면 OAuth 동의 화면을 설정한다.
   - 로컬 개발 환경에서는 승인된 도메인(Authorized domain)을 입력하지 않아도 된다.
   - 스코프로는 `openid`, `auth/userinfo.email`,
     `auth/userinfo.profile`을 선택한다.
   - External 사용자 유형을 사용한다면 자신을 테스트 사용자로 추가한다.
6. **Application Type**을 `Web Application`으로 하고 다음과 같이 설정한다.
   - `Name`: Backstage(또는 사용자 정의 앱 이름)
   - `Authorized JavaScript origins`: <http://localhost:3000>
   - `Authorized Redirect URIs`:
     <http://localhost:7007/api/auth/google/handler/frame>
7. Create를 클릭한다.

## 설정

그런 다음 `app-config.yaml`의 최상위 `auth` 설정 아래에 프로바이더 설정을 추가한다.

```yaml
auth:
  environment: development
  providers:
    google:
      development:
        clientId: ${AUTH_GOOGLE_CLIENT_ID}
        clientSecret: ${AUTH_GOOGLE_CLIENT_SECRET}
        ## 사용자 세션 수명을 설정하려면 주석을 해제한다
        # sessionDuration: { hours: 24 } # `ms` 라이브러리 형식(예: '24h', '2 days'), ISO 기간, 코드에서 쓰는 "사람이 읽는 기간"을 지원한다
        signIn:
          resolvers:
            # 다른 리졸버는 https://backstage.io/docs/auth/google/provider#resolvers 참고
            - resolver: emailMatchingUserEntityAnnotation
```

Google 프로바이더는 설정 키 두 개로 이루어진 구조다.

- `clientId`: 생성한 클라이언트 ID. 예:
  `10023341500512-beui241gjwwkrdkr2eh7dprewj2pp1q.apps.googleusercontent.com`
- `clientSecret`: 생성한 클라이언트 ID에 연결된 클라이언트 시크릿.

### 선택 항목

- `sessionDuration`: 사용자 세션의 수명.

<a id="resolvers"></a>

### 리졸버

이 프로바이더에는 바로 쓸 수 있는 리졸버가 몇 가지 내장되어 있다.

- `emailMatchingUserEntityProfileEmail`: 인증 프로바이더에서 받은 이메일 주소를 `spec.profile.email` 값이 일치하는 User 엔티티와 매칭한다. 일치하는 항목이 없으면 `NotFoundError`를 던진다.
- `emailLocalPartMatchingUserEntityName`: 인증 프로바이더에서 받은 이메일 주소의 [로컬 파트](https://en.wikipedia.org/wiki/Email_address#Local-part)를 `name` 값이 일치하는 User 엔티티와 매칭한다. 일치하는 항목이 없으면 `NotFoundError`를 던진다.
- `emailMatchingUserEntityAnnotation`: 인증 프로바이더에서 받은 이메일 주소를 `google.com/email` 어노테이션 값이 일치하는 User 엔티티와 매칭한다. 일치하는 항목이 없으면 `NotFoundError`를 던진다.

:::note

리졸버는 순서대로 시도하며, `NotFoundError`를 던질 때만 건너뛴다.

:::

이 리졸버들이 요구에 맞지 않으면 사용자 정의 리졸버를 만들 수 있다. 방법은 로그인 아이덴티티와 리졸버 문서의 [사용자 정의 리졸버 만들기](../identity-resolver.md#building-custom-resolvers) 절에서 다룬다.

## 백엔드 설치

백엔드에 프로바이더를 추가하려면 먼저 다음 명령을 실행해 패키지를 설치한다.

```bash title="from your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-auth-backend-module-google-provider
```

그런 다음 다음 줄을 추가한다.

```ts title="in packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-auth-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-auth-backend-module-google-provider'));
/* highlight-add-end */
```

## Backstage 프론트엔드에 프로바이더 추가하기

프론트엔드에 프로바이더를 추가하려면 [로그인 페이지에 프로바이더 추가하기](../index.md#sign-in-configuration)에 나온 대로
`googleAuthApiRef` 참조와 `SignInPage` 컴포넌트를 추가한다.
