---
title: Keycloak 인증 프로바이더
description: Backstage에 Keycloak을 인증 프로바이더로 추가하기
sidebar:
  label: Keycloak
---

Backstage는 [Keycloak](https://www.keycloak.org/) OpenID Connect로 사용자를
인증할 수 있다. 이 프로바이더는 커뮤니티가 유지 관리하는
[`@backstage-community/plugin-auth-backend-module-keycloak-provider`](https://github.com/backstage/community-plugins/tree/main/workspaces/keycloak/plugins/auth-backend-module-keycloak)
모듈로 제공된다.

## Keycloak에 클라이언트 만들기

**Client authentication**을 활성화하고 `<backend-url>/api/auth/keycloak/handler/frame`을
유효한 리디렉션 URI로 지정한 OpenID Connect 클라이언트를 만든다. 전체 단계는
[모듈 문서](https://github.com/backstage/community-plugins/tree/main/workspaces/keycloak/plugins/auth-backend-module-keycloak#create-a-client-on-keycloak)를
참고한다.

## 설정

그런 다음 `app-config.yaml`의 최상위 `auth` 설정 아래에 프로바이더 설정을
추가한다.

```yaml
auth:
  environment: development
  providers:
    keycloak:
      development:
        clientId: ${AUTH_KEYCLOAK_CLIENT_ID}
        clientSecret: ${AUTH_KEYCLOAK_CLIENT_SECRET}
        baseUrl: ${AUTH_KEYCLOAK_BASE_URL}
        realm: ${AUTH_KEYCLOAK_REALM}
        signIn:
          resolvers:
            # 다른 리졸버는 모듈 문서를 참고한다
            - resolver: preferredUsernameMatchingUserEntityName
```

Keycloak 프로바이더는 다음 설정 키로 이루어진 구조다.

- `clientId`: Keycloak에 등록한 클라이언트 ID. 예: `backstage`.
- `clientSecret`: Keycloak에서 클라이언트용으로 생성한 클라이언트 시크릿.
- `baseUrl`: 뒤에 `/realms/...` 경로가 붙지 않은 Keycloak 서버의 기본 URL.
  예: `https://keycloak.example.com`.
- `realm`: Backstage가 인증에 쓰는 Keycloak 렐름(realm) 이름.

`additionalScopes`, `postLogoutRedirectUri`, `prompt` 같은 선택 설정은
[설정 참조](https://github.com/backstage/community-plugins/tree/main/workspaces/keycloak/plugins/auth-backend-module-keycloak#configuration)에
설명되어 있다.

사용할 수 있는 로그인 리졸버는
[모듈의 로그인 리졸버](https://github.com/backstage/community-plugins/tree/main/workspaces/keycloak/plugins/auth-backend-module-keycloak#sign-in-resolvers)에
나와 있다. 맞는 것이 없으면
[사용자 정의 리졸버 만들기](../identity-resolver.md#building-custom-resolvers)를 참고한다.

## 백엔드 설치

백엔드에 프로바이더를 추가하려면 먼저 다음 명령을 실행해 패키지를 설치한다.

```bash title="from your Backstage root directory"
yarn --cwd packages/backend add @backstage-community/plugin-auth-backend-module-keycloak-provider
```

그런 다음 다음 줄을 추가한다.

```ts title="in packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-auth-backend'));
/* highlight-add-start */
backend.add(
  import('@backstage-community/plugin-auth-backend-module-keycloak-provider'),
);
/* highlight-add-end */
```

## 사용자와 그룹 동기화

로그인 리졸버가 동작하려면 일치하는 User 엔티티가 소프트웨어 카탈로그에 이미
있어야 한다. 권장 방법은 커뮤니티가 유지 관리하는
[`@backstage-community/plugin-catalog-backend-module-keycloak`](https://github.com/backstage/community-plugins/tree/main/workspaces/keycloak/plugins/catalog-backend-module-keycloak)
플러그인을 설치하는 것이다. 이 플러그인은 Keycloak 사용자와 그룹을 일정 주기로
카탈로그에 동기화한다. 자세한 내용은
[Keycloak 조직 데이터](../../integrations/keycloak/org.md)를 참고한다.

## Backstage 프론트엔드에 프로바이더 추가하기

Backstage에는 Keycloak용 내장 인증 API가 없으므로 앱에서 Keycloak 인증 API 참조를
만들어 등록해야 한다. 전체 예시는
[모듈 문서](https://github.com/backstage/community-plugins/tree/main/workspaces/keycloak/plugins/auth-backend-module-keycloak#adding-the-provider-to-the-backstage-frontend)에
있다. 그런 다음 [로그인 페이지에 프로바이더 추가하기](../index.md#sign-in-configuration)에
나온 대로 `SignInPage` 컴포넌트를 추가한다.
