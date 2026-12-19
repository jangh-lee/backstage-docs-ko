---
title: OAuth 2 프록시 프로바이더
description: Backstage에 OAuth2Proxy를 인증 프로바이더로 추가하기
sidebar:
  label: OAuth 2 사용자 정의 프록시
---

Backstage `@backstage/plugin-auth-backend` 패키지에는 `oauth2Proxy` 인증
프로바이더가 들어 있다. 이 프로바이더는 실제 Backstage 인스턴스 앞에 둔
[oauth2-proxy](https://github.com/oauth2-proxy/oauth2-proxy)로 사용자를 인증할 수
있다. 이를 통해 클러스터 안의 기존 인증을 재사용할 수 있다. 일반적으로
`oauth2-proxy`는 모든 OpenID Connect 프로바이더를 지원한다. 자세한 내용은
[지원 프로바이더 목록](https://oauth2-proxy.github.io/oauth2-proxy/configuration/providers/)을
확인한다.

:::note

OAuth2 Proxy는 요청을 인증하는 방법을 제공하지 않는다. 대신 Backstage 인스턴스에 OAuth2 Proxy를 거쳐서만 접근할 수 있도록 해야 한다. 더 엄격한 검증이 필요하다면 다른 프로바이더를 쓰는 것을 고려한다.

:::

## 설정

`app-config.yaml`의 최상위 `auth` 설정 아래에 프로바이더 설정을 추가할 수 있다.

```yaml title="app-config.yaml"
auth:
  environment: development
  providers:
    oauth2Proxy:
      signIn:
        resolvers:
          # 다른 리졸버는 https://backstage.io/docs/auth/oauth2-proxy/provider#resolvers 를 참고한다
          - resolver: forwardedUserMatchingUserEntityName
```

<a id="resolvers"></a>

### 리졸버

이 프로바이더에는 바로 쓸 수 있는 리졸버가 여럿 들어 있다.

- `emailMatchingUserEntityProfileEmail`: 인증 프로바이더의 이메일 주소를 `spec.profile.email`이 일치하는 User 엔티티와 매칭한다. 일치하는 엔티티가 없으면 `NotFoundError`를 던진다.
- `emailLocalPartMatchingUserEntityName`: 인증 프로바이더 이메일 주소의 [로컬 부분](https://en.wikipedia.org/wiki/Email_address#Local-part)을 `name`이 일치하는 User 엔티티와 매칭한다. 일치하는 엔티티가 없으면 `NotFoundError`를 던진다.
- `forwardedUserMatchingUserEntityName`: 인증 프로바이더가 보낸 `x-forwarded-user` 헤더 값을 `name`이 일치하는 User 엔티티와 매칭한다. 일치하는 엔티티가 없으면 `NotFoundError`를 던진다.
- `forwardedPreferredUsernameMatchingUserEntityName`: 인증 프로바이더가 보낸 `x-forwarded-preferred-username` 헤더 값을 `name`이 일치하는 User 엔티티와 매칭한다. 일치하는 엔티티가 없으면 `NotFoundError`를 던진다.

:::note

리졸버는 순서대로 시도되며, `NotFoundError`를 던질 때만 다음 리졸버로 넘어간다.

:::

이 리졸버들이 맞지 않으면 사용자 정의 리졸버를 만들 수 있다. 로그인 아이덴티티와 리졸버 문서의 [사용자 정의 리졸버 만들기](../identity-resolver.md#building-custom-resolvers) 절에서 다룬다.

## 백엔드 설치

백엔드에 프로바이더를 추가하려면 먼저 다음 명령을 실행해 패키지를 설치한다.

```bash title="from your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-auth-backend-module-oauth2-proxy-provider
```

그런 다음 다음 줄을 추가한다.

```ts title="in packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-auth-backend'));
/* highlight-add-start */
backend.add(
  import('@backstage/plugin-auth-backend-module-oauth2-proxy-provider'),
);
/* highlight-add-end */
```

## Backstage 프론트엔드에 프로바이더 추가하기

로그인 페이지를 설정하고 로컬 개발에서도 매끄럽게 동작하게 하는 방법은 [프록시 프로바이더로 로그인하기](../index.md#sign-in-with-proxy-providers)를 참고한다. 프로바이더 이름으로는 `oauth2Proxy`를 쓴다.

[사용자 정의 로그인 리졸버를 제공한다면](../identity-resolver.md#building-custom-resolvers) `signIn` 블록은 통째로 생략해도 된다.
