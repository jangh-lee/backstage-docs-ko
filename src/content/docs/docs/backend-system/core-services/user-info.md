---
title: 사용자 정보 서비스
description: 사용자 정보(User Info) 서비스 문서
sidebar:
  label: 사용자 정보
---

이 서비스로 사용자 자격 증명에서 더 많은 정보를 추출할 수 있다.
특히 사용자 주체(principal)의 소유권 엔티티 참조를 추출하는 데 쓸 수
있다.

:::note

일반적인 자격 증명 처리는 [`auth`](./auth.md)와 [`httpAuth`](./http-auth.md) 서비스도
참고한다. 아래 예제를 보기 전에 먼저 알아야 하는 내용이다.

:::

## 서비스 사용하기

아래 코드 예제에서 `userInfo`, `auth`, `httpAuth` 변수는 각각
`coreServices.userInfo`와 `coreServices.httpAuth` 서비스를 의존성 주입으로
받은 인스턴스라고 가정한다. 백엔드 플러그인이라면 다음과 같은 형태가 된다.

```ts
export default createBackendPlugin({
  pluginId: 'my-plugin',
  register(env) {
    env.registerInit({
      deps: {
        auth: coreServices.auth,
        httpAuth: coreServices.httpAuth,
        httpRouter: coreServices.httpRouter,
        userInfo: coreServices.userInfo,
      },
      async init({ auth, httpAuth, httpRouter, userInfo }) {
        // 여기에 코드를 작성한다
      },
    });
  },
});
```

### 사용자 정보 가져오기

이 예제는 요청에서 사용자 자격 증명을 추출하고 그 주체의 추가 정보를
가져온다.

```ts
router.get('/some-request', async (req, res) => {
  const credentials = await httpAuth.credentials(req, { allow: ['user'] });
  const info = await userInfo.getUserInfo(credentials);
});
```

`userInfo` 서비스는 사용자 주체를 담은 자격 증명만 다룬다.
서비스 주체의 요청은 받지 않는다. 예제 코드에서는 처음 자격 증명을
추출할 때 사용자 자격 증명으로 미리 제한한다. 엔드포인트가 사용자 자격 증명과
서비스 자격 증명을 모두 허용한다면, 사용자 정보 추출을 주체 유형 검사로
감싸는 것이 좋다.

```ts
router.get('/some-request', async (req, res) => {
  const credentials = await httpAuth.credentials(req);
  if (auth.isPrincipal(credentials, 'user')) {
    const info = await userInfo.getUserInfo(credentials);
    // ...
  }
});
```

사용자 정보에는 해당 사용자가 로그인할 때 추출한 데이터가 들어 있다.
