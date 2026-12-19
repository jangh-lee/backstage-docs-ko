---
title: 게스트 인증 프로바이더
description: Backstage에 게스트 인증 프로바이더 추가하기
sidebar:
  label: 게스트
---

대상 독자: 관리자 또는 개발자

## 개요

이 가이드의 목표는 토큰을 발급하는 게스트 인증 프로바이더를 설정하는 것이다. 이 프로바이더는 프론트엔드에만 저장되고 토큰이 없는 기존 게스트 인증과 다르다. 이 프로바이더를 쓰려는 주된 이유는 권한이 적용된 플러그인을 사용하기 위해서다.

:::caution
이 프로바이더는 `development`에서만 활성화해야 한다. 데이터에 대한 무단 접근을 막기 위해 이 패키지는 개발 환경이 아닌 곳에서 _명시적으로_ 비활성화되어 있다.
:::

## 설치

### 백엔드

백엔드 설치에 `@backstage/plugin-auth-backend-module-guest-provider`를 추가한다.

```sh title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-auth-backend-module-guest-provider
```

그런 다음 백엔드 소스에 추가한다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

backend.add(import('@backstage/plugin-auth-backend'));
// highlight-add-next-line
backend.add(import('@backstage/plugin-auth-backend-module-guest-provider'));

await backend.start();
```

### 프론트엔드

`SignInPage`의 providers에 다음을 추가한다.

```ts
const providers = [
  // highlight-add-next-line
  'guest',
  ...
]
```

### 설정

다른 인증 프로바이더와 마찬가지로 설정에서 프로바이더를 활성화해야 한다. `app-config.local.yaml`에 다음을 추가한다.

```yaml title="app-config.local.yaml"
auth:
  providers:
    # highlight-add-next-line
    guest: {}
```

게스트 프로바이더를 쓰는 데 필요한 것은 위 내용이 전부다. 다만 필요하다면 다음과 같이 설정을 추가할 수도 있다.

```yaml title="app-config.local.yaml"
auth:
  providers:
    guest:
      userEntityRef: user:default/john-smith
      ownershipEntityRefs: [group:default/smith-family]
      dangerouslyAllowOutsideDevelopment: false
```

`userEntityRef`는 게스트 사용자의 엔티티 참조로 쓰인다. `ownershipEntityRefs`는 사용자를 카탈로그에서 찾지 못했을 때 게스트 사용자의 소유권에 사용할 엔티티 참조 목록이다.

`dangerouslyAllowOutsideDevelopment` 플래그는 프로덕션처럼 개발 환경이 아닌 곳에서도 게스트 프로바이더로 로그인할 수 있게 한다.

이 정보는 [여기](https://github.com/backstage/backstage/blob/master/plugins/auth-backend-module-guest-provider/config.d.ts)에 있는 설정 파일에서 확인할 수 있다.
