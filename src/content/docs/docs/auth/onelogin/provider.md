---
title: OneLogin 인증 프로바이더
description: Backstage에 OneLogin OIDC를 인증 프로바이더로 추가하기
sidebar:
  label: OneLogin
---

Backstage `core-plugin-api` 패키지에는 OpenID Connect로 사용자를 인증하는
OneLogin 인증 프로바이더가 들어 있다.

## OneLogin에 애플리케이션 만들기

OneLogin 인증을 지원하려면 애플리케이션을 만들어야 한다.

1. OneLogin Admin 포털에서 Applications를 선택한다.
2. `Add App`을 누르고 `OpenID Connect`를 선택한다.
   - Display Name: Backstage(또는 사용자 정의 앱 이름)
3. Save를 누른다.
4. 애플리케이션의 Configuration 탭으로 가서 다음을 설정한다.
   - `Login Url`: `http://localhost:3000`
   - `Redirect URIs`: `http://localhost:7007/api/auth/onelogin/handler/frame`
5. Save를 누른다.
6. 애플리케이션의 SSO 탭으로 가서 다음을 설정한다.
   - `Token Endpoint` > `Authentication Method`: `POST`
7. Save를 누른다.

## 설정

그런 다음 `app-config.yaml`의 최상위 `auth` 설정 아래에 프로바이더 설정을
추가한다.

```yaml
auth:
  environment: development
  providers:
    onelogin:
      development:
        clientId: ${AUTH_ONELOGIN_CLIENT_ID}
        clientSecret: ${AUTH_ONELOGIN_CLIENT_SECRET}
        issuer: https://<company>.onelogin.com/oidc/2
        ## 사용자 세션 수명을 지정하려면 주석을 해제한다
        # sessionDuration: { hours: 24 } # `ms` 라이브러리 형식(예: '24h', '2 days'), ISO 기간, 코드에서 쓰는 "human duration"을 지원한다
        signIn:
          resolvers:
            # 다른 리졸버는 https://backstage.io/docs/auth/onelogin/provider#resolvers 를 참고한다
            - resolver: usernameMatchingUserEntityName
```

OneLogin 프로바이더는 설정 키 세 개로 이루어진 구조다. **이 값들은 OneLogin
애플리케이션의 SSO 탭에 있다.**

- `clientId`: 클라이언트 ID
- `clientSecret`: 클라이언트 시크릿
- `issuer`: 발급자(issuer) URL

### 선택 사항

- `sessionDuration`: 사용자 세션의 수명이다.

<a id="resolvers"></a>

### 리졸버

이 프로바이더에는 바로 쓸 수 있는 리졸버가 몇 가지 들어 있다.

- `emailMatchingUserEntityProfileEmail`: 인증 프로바이더의 이메일 주소를 `spec.profile.email`이 일치하는 User 엔티티와 매칭한다. 일치하는 엔티티가 없으면 `NotFoundError`를 던진다.
- `emailLocalPartMatchingUserEntityName`: 인증 프로바이더의 이메일 주소 중 [로컬 파트](https://en.wikipedia.org/wiki/Email_address#Local-part)를 `name`이 일치하는 User 엔티티와 매칭한다. 일치하는 엔티티가 없으면 `NotFoundError`를 던진다.
- `usernameMatchingUserEntityName`: 인증 프로바이더의 사용자 이름을 `name`이 일치하는 User 엔티티와 매칭한다. 일치하는 엔티티가 없으면 `NotFoundError`를 던진다.

:::note

리졸버는 순서대로 시도하며, `NotFoundError`를 던진 경우에만 다음 리졸버로 넘어간다.

:::

이 리졸버들이 필요에 맞지 않으면 사용자 정의 리졸버를 만들 수 있다. 자세한 내용은 로그인 아이덴티티와 리졸버 문서의 [사용자 정의 리졸버 만들기](../identity-resolver.md#building-custom-resolvers) 절을 참고한다.

## 백엔드 설치

백엔드에 프로바이더를 추가하려면 먼저 다음 명령으로 패키지를 설치한다.

```bash title="from your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-auth-backend-module-onelogin-provider
```

그런 다음 다음 줄을 추가한다.

```ts title="in packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-auth-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-auth-backend-module-onelogin-provider'));
/* highlight-add-end */
```

## Backstage 프론트엔드에 프로바이더 추가하기

프론트엔드에 프로바이더를 추가하려면
[로그인 페이지에 프로바이더 추가하기](../index.md#sign-in-configuration)에 나온 대로
`oneloginAuthApi` 참조와 `SignInPage` 컴포넌트를 추가한다.
