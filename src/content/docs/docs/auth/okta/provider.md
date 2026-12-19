---
title: Okta 인증 프로바이더
description: Backstage에 Okta OAuth를 인증 프로바이더로 추가하기
sidebar:
  label: Okta
---

Backstage `core-plugin-api` 패키지에는 Okta OpenID Connect로 사용자를 인증하는
Okta 인증 프로바이더가 들어 있다.

## Okta에 애플리케이션 만들기

Okta 인증을 추가하려면 Okta에서 애플리케이션을 만들어야 한다.

1. Okta(보통 company.okta.com)에 로그인한다.
2. Menu >> Applications >> Applications >> `Create App Integration`으로 이동한다.
3. Create a new app integration 양식을 채운다.
   - `Sign-in method`: `OIDC - OpenID Connect`
   - `Application type`: `Web Application`
   - Next를 누른다.
4. New Web App Integration 양식을 채운다.
   - `App integration name`: `Backstage`(또는 사용자 정의 앱 이름)
   - `Grant type`: `Authorization Code` & `Refresh Token`
   - `Sign-in redirect URIs`:
     `http://localhost:7007/api/auth/okta/handler/frame`
   - `Sign-out redirect URIs`: `http://localhost:7007`
   - `Controlled access`: (상황에 맞게 선택)
   - Save를 누른다.

위 설정 예시는 로컬 개발용이다. 운영 배포에서는 `http://localhost:7007`을 Backstage 인스턴스에 접근하는 URL로 바꾼다.

## 설정

그런 다음 `app-config.yaml`의 최상위 `auth` 설정 아래에 프로바이더 설정을
추가한다.

```yaml
auth:
  environment: development
  providers:
    okta:
      development:
        clientId: ${AUTH_OKTA_CLIENT_ID}
        clientSecret: ${AUTH_OKTA_CLIENT_SECRET}
        audience: ${AUTH_OKTA_DOMAIN}
        authServerId: ${AUTH_OKTA_AUTH_SERVER_ID} # Optional
        idp: ${AUTH_OKTA_IDP} # Optional
        ## 사용자 세션 수명을 지정하려면 주석을 해제한다
        # sessionDuration: { hours: 24 } # 선택 사항: `ms` 라이브러리 형식(예: '24h', '2 days'), ISO 기간, 코드에서 쓰는 "human duration"을 지원한다
        # https://developer.okta.com/docs/reference/api/oidc/#scope-dependent-claims-not-always-returned
        additionalScopes: ${AUTH_OKTA_ADDITIONAL_SCOPES} # Optional
        signIn:
          resolvers:
            # 다른 리졸버는 https://backstage.io/docs/auth/okta/provider#resolvers 를 참고한다
            - resolver: emailMatchingUserEntityAnnotation
```

참조하는 값은 Okta 사이트의 애플리케이션 페이지에 있다.

- `clientId`: Okta에서 생성한 클라이언트 ID다. 예:
  `3abe134ejxzF21HU74c1`
- `clientSecret`: 애플리케이션에 표시되는 클라이언트 시크릿이다.
- `audience`: 애플리케이션에 표시되는 Okta 도메인이다. 예:
  `https://company.okta.com`
- `authServerId`: 애플리케이션의 인가 서버 ID다.
- `idp`: 애플리케이션의 아이덴티티 프로바이더다. 예: `0oaulob4BFVa4zQvt0g3`
- `sessionDuration`: 사용자 세션의 수명이다.

`additionalScopes`는 선택 값으로, 공백으로 구분한 스코프 문자열이다. 기본 `scope` 값인 `openid profile email offline_access`와 합쳐져 OAuth 과정에서 Okta로 보내는 `scope`를 조정한다. 이 값은 [반환되는 종속 클레임](https://developer.okta.com/docs/reference/api/oidc/#scope-dependent-claims-not-always-returned)에 영향을 준다. 예를 들어 `additionalScopes` 값을 `groups`로 설정하면, 사용자가 속한 그룹 가운데 클라이언트 앱의 ID 토큰 그룹 필터와도 일치하는 그룹 목록이 클레임으로 반환된다.

<a id="resolvers"></a>

### 리졸버

이 프로바이더에는 바로 쓸 수 있는 리졸버가 몇 가지 들어 있다.

- `emailMatchingUserEntityProfileEmail`: 인증 프로바이더의 이메일 주소를 `spec.profile.email`이 일치하는 User 엔티티와 매칭한다. 일치하는 엔티티가 없으면 `NotFoundError`를 던진다.
- `emailLocalPartMatchingUserEntityName`: 인증 프로바이더의 이메일 주소 중 [로컬 파트](https://en.wikipedia.org/wiki/Email_address#Local-part)를 `name`이 일치하는 User 엔티티와 매칭한다. 일치하는 엔티티가 없으면 `NotFoundError`를 던진다.
- `emailMatchingUserEntityAnnotation`: 인증 프로바이더의 이메일 주소를 `okta.com/email` 어노테이션 값이 일치하는 User 엔티티와 매칭한다. 일치하는 엔티티가 없으면 `NotFoundError`를 던진다.

:::note

리졸버는 순서대로 시도하며, `NotFoundError`를 던진 경우에만 다음 리졸버로 넘어간다.

:::

이 리졸버들이 필요에 맞지 않으면 사용자 정의 리졸버를 만들 수 있다. 자세한 내용은 로그인 아이덴티티와 리졸버 문서의 [사용자 정의 리졸버 만들기](../identity-resolver.md#building-custom-resolvers) 절을 참고한다.

## 백엔드 설치

백엔드에 프로바이더를 추가하려면 먼저 다음 명령으로 패키지를 설치한다.

```bash title="from your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-auth-backend-module-okta-provider
```

그런 다음 다음 줄을 추가한다.

```ts title="in packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-auth-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-auth-backend-module-okta-provider'));
/* highlight-add-end */
```

## Backstage 프론트엔드에 프로바이더 추가하기

프론트엔드에 프로바이더를 추가하려면
[로그인 페이지에 프로바이더 추가하기](../index.md#sign-in-configuration)에 나온 대로
`oktaAuthApi` 참조와 `SignInPage` 컴포넌트를 추가한다.
