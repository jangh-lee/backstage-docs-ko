---
title: Google Identity-Aware Proxy 프로바이더
description: Backstage에 Google Identity-Aware Proxy를 인증 프로바이더로 추가하기
sidebar:
  label: Google IAP
---

Backstage는 사용자 인증 책임을 Google HTTPS 로드 밸런서와
[IAP](https://cloud.google.com/iap)에 맡기고, IAP의 인증 기능을 활용할 수
있다.

이 튜토리얼은 Backstage 앞에 있는 IAP로 인증하는 방법을 보여 준다.

백엔드에서 프론트엔드 앱을 제공하도록 설정된 Backstage 인스턴스 앞에서 IAP가
이미 트래픽을 처리하고 있다고 가정한다.

Backstage는 Google IAP 응답의 캐시 헤더에 따라 IAP 공개 검증 키를 메모리에
캐시하고, 알려진 만료 시각 전에 갱신한다. 헤더가 없거나 유효하지 않으면 보수적인
대체값을 사용한다. 이렇게 하면 정상적인 키 순환은 그대로 두면서 IAP 키
엔드포인트로 반복되는 요청을 줄일 수 있다.

## 설정

먼저 `app-config.yaml`이나 `app-config.production.yaml` 같은 파일에 다음 `auth`
설정을 추가한다.

```yaml
auth:
  providers:
    gcpIap:
      audience: '/projects/<project number>/global/backendServices/<backend service id>'
      jwtHeader: x-custom-header # 선택: IAP JWT에 사용자 정의 헤더를 쓸 때만
      signIn:
        resolvers:
          # 다른 리졸버는 https://backstage.io/docs/auth/google/gcp-iap-auth#resolvers 참고
          - resolver: emailMatchingUserEntityAnnotation
```

전체 `audience` 값은 [Identity-Aware Proxy Google Cloud 콘솔](https://console.cloud.google.com/security/iap)에서 얻을 수 있다. 프로젝트를 선택하고 프록시할 백엔드 서비스를 찾은 다음, 세로 점 3개를 클릭하고 "Get JWT Audience Code"를 누른다. 그러면 다음과 비슷한 팝업이 나타나며 여기서 값을 복사한다.

![Identity-Aware Proxy JWT Audience Code 팝업](../../assets/auth/gcp-iap-jwt-audience-code-popup.png)

프로바이더가 로드되려면 이 설정 섹션이 반드시 있어야 한다. 이제 프로바이더
자체를 추가해 보자.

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
yarn --cwd packages/backend add @backstage/plugin-auth-backend-module-gcp-iap-provider
```

그런 다음 다음 줄을 추가한다.

```ts title="in packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-auth-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-auth-backend-module-gcp-iap-provider'));
/* highlight-add-end */
```

## Backstage 프론트엔드에 프로바이더 추가하기

로그인 페이지를 설정하고 로컬 개발 환경에서도 매끄럽게 동작하게 하는 방법은 [프록시 프로바이더로 로그인하기](../index.md#sign-in-with-proxy-providers)를 참고한다. 프로바이더 이름으로는 `gcpIap` 값을 사용한다.

[사용자 정의 로그인 리졸버를 제공한다면](../identity-resolver.md#building-custom-resolvers) `signIn` 블록은 통째로 생략해도 된다.
