---
title: OpenShift 인증 프로바이더
description: Backstage에 OpenShift OAuth를 인증 프로바이더로 추가하기
sidebar:
  label: OpenShift
---

Backstage `core-plugin-api` 패키지에는 OpenShift OAuth로 사용자를 인증하는
OpenShift 인증 프로바이더가 들어 있다.

## 유스케이스

이 설정을 하면 [쿠버네티스 플러그인](../../features/kubernetes/index.md)이 [쿠버네티스 클라이언트 측 프로바이더](../../features/kubernetes/authentication.md)를 이용한
OAuth 2.0 _On-Behalf-Of_ 흐름으로 사용자 권한을 사용해 OpenShift 클러스터에 접근할 수 있다.

이렇게 하려면 대응하는 `User` 엔티티가 Backstage 카탈로그에 있어야 하고,
그 이름이 OpenShift 사용자와 일치해야 한다.

OpenShift 인증 프로바이더는 OIDC를 기본으로 지원하지 않지만,
`KubernetesAuthProviders` 설정에서 OIDC 프로바이더로 취급하면
쿠버네티스 통합에 쓰도록 설정할 수 있다.

```ts title="packages/app/src/apis.ts"
import {
  KubernetesAuthProviders,
  kubernetesAuthProvidersApiRef,
} from '@backstage/plugin-kubernetes';
import {
  googleAuthApiRef,
  microsoftAuthApiRef,
  openshiftAuthApiRef,
} from '@backstage/core-plugin-api';

export const apis: AnyApiFactory[] = [
  // ...
  createApiFactory({
    api: kubernetesAuthProvidersApiRef,
    deps: {
      microsoftAuthApi: microsoftAuthApiRef,
      googleAuthApi: googleAuthApiRef,
      openshiftAuthApi: openshiftAuthApiRef,
    },
    factory({ microsoftAuthApi, googleAuthApi, openshiftAuthApi }) {
      return new KubernetesAuthProviders({
        microsoftAuthApi,
        googleAuthApi,
        oidcProviders: {
          openshift: {
            async getIdToken(_) {
              return await openshiftAuthApi.getAccessToken('user:full');
            },
          },
        },
      });
    },
  }),
  //...
];
```

:::note

OpenShift 인증 API는 `OpenIdConnectApi` 인터페이스를 구현하지 **않는다**. 즉, ID 토큰을 반환하지 **않는다**.
대신 **액세스 토큰**을 반환하며, 쿠버네티스 통합은 ID 토큰 자리에 이 토큰을 쓴다.
표준 OIDC 기반 인증 흐름과 기능상 다른 점은 이것뿐이다.

:::

## OpenShift에 OAuth 클라이언트 만들기

OpenShift 클러스터에 OAuth 클라이언트가 있는지 확인한다.

OpenShift 통합을 설정하려면 [`OAuthClient`](https://docs.redhat.com/en/documentation/openshift_container_platform/latest/html/authentication_and_authorization/configuring-oauth-clients)를 만든다.

리다이렉트 URI는 `https://<fqdn>/api/auth/openshift/handler/frame` 형식이어야 한다.

## 설정

그런 다음 `app-config.yaml`의 최상위 `auth` 설정 아래에 프로바이더 설정을
추가한다.

```yaml
auth:
  environment: development
  providers:
    openshift:
      development:
        clientId: ${AUTH_OPENSHIFT_CLIENT_ID}
        clientSecret: ${AUTH_OPENSHIFT_CLIENT_SECRET}
        authorizationUrl: ${AUTH_OPENSHIFT_AUTHORIZATION_URL}
        tokenUrl: ${AUTH_OPENSHIFT_TOKEN_URL}
        openshiftApiServerUrl: ${OPENSHIFT_API_SERVER_URL}
        ## 사용자 세션 수명을 지정하려면 주석을 해제한다
        # sessionDuration: { hours: 24 } # `ms` 라이브러리 형식(예: '24h', '2 days'), ISO 기간, 코드에서 쓰는 "human duration"을 지원한다
        # sessionDuration: 1d
        signIn:
          resolvers:
            - resolver: displayNameMatchingUserEntityName
```

OpenShift 프로바이더는 다음 설정 키로 이루어진 구조다.

- `clientId`: OpenShift OAuth 클라이언트의 클라이언트 ID다. 예: `my-backstage`
- `clientSecret`: OpenShift OAuth 클라이언트에 연결된 클라이언트 시크릿이다.
- `authorizationUrl`: OpenShift OAuth 클라이언트의 인증 엔드포인트다. 형식: `https://<oauth-client-route>/oauth/authorize`.
- `tokenUrl`: OpenShift OAuth 클라이언트의 토큰 엔드포인트다. 형식: `https://<oauth-client-route>/oauth/token`.
- `openshiftApiServerUrl`: OpenShift API 서버 엔드포인트다. 형식: `https://<openshift-api>`.
- `sessionDuration`: (선택 사항) 사용자 세션의 수명이다.
- `signIn`: 로그인 과정 설정이다. 인증 프로바이더의 사용자를 Backstage 카탈로그의
  사용자 엔티티와 매칭할 **리졸버**도 여기에 들어간다(보통 리졸버 하나면
  충분하다).

프로바이더는 **user:full** 스코프를 써야 한다.

## 백엔드 설치

백엔드에 프로바이더를 추가하려면 먼저 다음 명령으로 패키지를 설치한다.

```bash title="from your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-auth-backend-module-openshift-provider
```

그런 다음 다음 줄을 추가한다.

```ts title="in packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-auth-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-auth-backend-module-openshift-provider'));
/* highlight-add-end */
```
