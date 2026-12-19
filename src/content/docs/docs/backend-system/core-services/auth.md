---
title: Auth 서비스
description: Auth 서비스 문서
sidebar:
  label: Auth
---

이 서비스는 토큰을 생성·검증하고, 토큰에 대응하는 자격 증명 오브젝트를 다룬다.
들어오는 토큰을 검증하거나 다른 서비스를 호출할 토큰을 생성할 때 쓸 수 있다.

HTTP 요청·응답 흐름에서 자격 증명을 다루려면 [`httpAuth` 서비스](./http-auth.md)도
참고한다. 인증된 사용자의 소유권 엔티티 참조 같은 세부 정보를 더 얻으려면
[`userInfo` 서비스](./user-info.md)를 쓴다.

## 서비스 사용하기

다음 코드 예시에서 `auth`와 `httpAuth` 변수는 각각 `coreServices.auth`와
`coreServices.httpAuth` 서비스를 의존성 주입으로 받은 인스턴스라고 가정한다.
백엔드 플러그인에서는 다음과 같은 모습이다.

```ts
export default createBackendPlugin({
  pluginId: 'my-plugin',
  register(env) {
    env.registerInit({
      deps: {
        auth: coreServices.auth,
        httpAuth: coreServices.httpAuth,
        httpRouter: coreServices.httpRouter,
      },
      async init({ auth, httpAuth, httpRouter }) {
        // 여기에 코드를 작성한다
      },
    });
  },
});
```

### 요청 토큰 생성하기

다른 백엔드 플러그인에 요청할 때 쓸 토큰을 만들려면 다음과 같이 한다.

```ts
const { token } = await auth.getPluginRequestToken({
  onBehalfOf: await auth.getOwnServiceCredentials(),
  targetPluginId: 'catalog',
});
```

:::note

토큰을 저장해 두고 재사용해서는 안 된다. 항상 요청 직전에 `getPluginRequestToken`을
호출한다. 그러지 않으면 만료된 토큰으로 요청해 권한 문제가 생길 수 있다.

:::

이 예시는 "자기 플러그인으로서" 요청해야 할 때, 즉 코드가 호출을 처음 시작하는 쪽일
때 알맞다. 다른 서비스의 콘텐츠를 인덱싱하는 주기적인 배치 프로세스가 그 예다.

요청 핸들러 안에서 업스트림 요청을 보낼 때처럼 다른 누군가를 대신해 호출하는
상황이라면, 항상 요청에서 추출한 자격 증명을 쓴다.

```ts
router.get('/makes-calls', async (req, res) => {
  const { token } = await auth.getPluginRequestToken({
    onBehalfOf: await httpAuth.credentials(req),
    targetPluginId: 'catalog',
  });
});
// 토큰으로 호출한다
```

이렇게 하면 원래 호출자와 그 권한이 요청 체인을 따라 제대로 전달된다. 자세한 내용은
[`httpAuth` 서비스 문서](./http-auth.md)를 참고한다.

HTTP 요청 경로에서 토큰을 올바르게 쓰는 방법은 [서비스 간 인증 문서](../../auth/service-to-service-auth.md)에
더 자세히 나와 있다.

### 토큰 인가하기

대부분의 플러그인은 들어오는 요청 토큰을 직접 다루지 말고, 요청 핸들러에서
[`httpAuth.credentials`](./http-auth.md)를 써야 한다. 하지만 드물게 들어온 토큰을
가지고 있어 이를 검증해 자격 증명 오브젝트로 바꾸려는 경우에는 다음과 같이 한다.

```ts
const credentials = await auth.authenticate(token);
```

쿠키 기반 접근을 다루는 플러그인을 일부러 만든 경우라면(드문 경우다) 선택 사항인
두 번째 파라미터를 `{ allowLimitedAccess:
true }`로 설정할 수 있다.

### 자격 증명 살펴보기

`auth` 서비스에는 자격 증명 오브젝트를 다루는 기능도 있다. 예를 들어 자격 증명이
어떤 유형의 주체(호출자 유형, 예: 사용자 또는 서비스)를 나타내는지 확인할 수 있다.

```ts
if (auth.isPrincipal(credentials, 'user')) {
  // 이 안에서는 자격 증명 오브젝트의 TypeScript 타입이
  // `BackstageCredentials<BackstageUserPrincipal>`로 좁혀지므로
  // `credentials.principal.userEntityRef` 같은 고유 속성에 접근할 수 있다.
}
```

## 서비스 설정하기

:::note

`auth` 서비스는 비공개 리포지터리에서 구현 전체를 교체하기에 적합하지 않다. 서비스
인증 관련 기능이 더 필요하다면 주저하지 말고 [이슈를 등록](https://github.com/backstage/backstage/issues/new/choose)하거나
오픈 소스 기능에 [기여](https://github.com/backstage/backstage/blob/master/CONTRIBUTING.md)한다.

:::

서비스 간 접근 방식을 설정하려면 [인증 문서](../../auth/service-to-service-auth.md)를 참고한다.

기본 인증 정책에서는 모든 요청을 사용자 자격 증명이나 서비스 자격 증명으로
인증해야 한다. app-config 플래그 `backend.auth.dangerouslyDisableDefaultAuthPolicy`를 `true`로
설정하면 이 정책을 끌 수 있다. 이 검사를 끄면 백엔드는 인증되지 않은 요청을 더 이상
막지 않고 플러그인까지 통과시킨다. 꼭 필요한 경우가 아니면 운영 환경에서 이렇게 하지
않는다.

권한이 켜져 있으면 인증되지 않은 요청은 인증되지 않은 요청 그대로 취급된다. 인증되지
않은 아이덴티티에 어떤 권한을 허용할지는 권한 정책이 정한다. 서비스 호출용 자격 증명을
설정하지 않으면 플러그인 사이의 서비스 간 호출에도 이 규칙이 적용된다는 점에 유의한다.
