---
title: Cloudflare Access 프로바이더
description: Backstage에 Cloudflare Access를 인증 프로바이더로 추가하기
sidebar:
  label: Cloudflare Access
---

GCP IAP 프록시 프로바이더나 AWS ALB 프로바이더처럼, 개발자는 인증 처리를
Cloudflare Access에 맡길 수 있다.

이 튜토리얼은 Backstage 앞에 있는 Cloudflare Access로 인증하는 방법을 보여 준다.

백엔드에서 프론트엔드 앱을 제공하도록 설정된 Backstage 인스턴스 앞에서
Cloudflare 터널이 이미 트래픽을 처리하고 있고, Cloudflare Access로 접근이 이미
제한되어 있다고 가정한다.

## 설정

먼저 `app-config.yaml`이나 `app-config.production.yaml` 같은 파일에 다음 `auth`
설정을 추가한다.

```yaml
auth:
  providers:
    cfaccess:
      # 팀 이름은 Cloudflare Zero Trust 대시보드에서 확인할 수 있다.
      teamName: <Team Name>
      # Backstage 애플리케이션의 Application Audience (AUD) 태그.
      audience: <Application Audience Tag>
      # 이 서비스 토큰 섹션은 선택 사항이다. Backstage 인스턴스에 로그인할 수
      # 있게 하려는 Cloudflare 서비스 토큰이 있을 때만
      # 필요하다.
      serviceTokens:
        - token: '1uh2fh19efvfh129f1f919u21f2f19jf2.access'
          subject: 'bot-user@your-company.com'
      # jwt 토큰이 담긴 헤더 이름을 바꿀 수 있다. 기본값은
      # cf-access-jwt-assertion이다
      jwtHeaderName: <my-header>
      # 인가 쿠키 이름을 바꿀 수 있다. 기본값은
      # CF_Authorization이다
      authorizationCookieName: <MY_CAUTHORIZATION_COOKIE_NAME>
      ## 사용자 세션 수명을 설정하려면 주석을 해제한다
      # sessionDuration: { hours: 24 } # `ms` 라이브러리 형식(예: '24h', '2 days'), ISO 기간, 코드에서 쓰는 "사람이 읽는 기간"을 지원한다
      # 사용할 로그인 리졸버를 고른다.
      signIn:
        resolvers:
          # 다른 리졸버는 https://backstage.io/docs/auth/cloudflare/provider#resolvers 참고
          - resolver: emailMatchingUserEntityProfileEmail
```

프로바이더가 로드되려면 이 설정 섹션이 반드시 있어야 한다.

Application Audience (AUD) 태그는 Cloudflare Zero Trust 대시보드에서 **Access
controls > Applications**를 열고 Backstage 애플리케이션을 선택한 뒤
**Additional settings**에서 값을 복사하면 된다.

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
yarn --cwd packages/backend add @backstage/plugin-auth-backend-module-cloudflare-access-provider
```

그런 다음 다음 줄을 추가한다.

```ts title="in packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-auth-backend'));
/* highlight-add-start */
backend.add(
  import('@backstage/plugin-auth-backend-module-cloudflare-access-provider'),
);
/* highlight-add-end */
```

## Backstage 프론트엔드에 프로바이더 추가하기

로그인 페이지를 설정하고 로컬 개발 환경에서도 매끄럽게 동작하게 하는 방법은 [프록시 프로바이더로 로그인하기](../index.md#sign-in-with-proxy-providers)를 참고한다. 프로바이더 이름으로는 `cfaccess` 값을 사용한다.

[사용자 정의 로그인 리졸버를 제공한다면](../identity-resolver.md#building-custom-resolvers) `signIn` 블록은 통째로 생략해도 된다.
