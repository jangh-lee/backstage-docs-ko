---
title: HTTP 인증 서비스
description: HTTP 인증(Http Auth) 서비스 문서
sidebar:
  label: HTTP 인증
---

`httpAuth` 서비스는 Express HTTP 요청·응답 오브젝트에서 자격 증명을 보내고 받는
일을 맡는다. REST 인터페이스가 있는 플러그인에서 자주 쓴다.

원시 토큰을 다루거나 저수준에서 자격 증명을 처리하려면
[`auth` 서비스](./auth.md)도 참고한다. 소유권 엔티티 참조처럼 인증된 사용자의 세부
정보를 더 가져오려면 [`userInfo` 서비스](./user-info.md)를 사용한다.

## 서비스 사용하기

다음 코드 예시에서 `auth`와 `httpAuth` 변수는 각각 `coreServices.auth`와
`coreServices.httpAuth` 서비스의 인스턴스를 의존성 주입으로 받은 것이라고 가정한다.
백엔드 플러그인이라면 다음과 같은 모습이다.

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

### 요청 자격 증명 가져오기

들어오는 요청에서 검증된 자격 증명을 꺼내야 한다면 다음과 같이 한다.

```ts
router.get('/some-request', async (req, res) => {
  const credentials = await httpAuth.credentials(req, { allow: ['user'] });
  // 여기에서 자격 증명으로 필요한 작업을 한다
});
```

두 번째 인자는 선택 사항이지만, 이 예시에서는 사용자 기반 요청만 허용하도록
지정했다. 그러면 반환되는 자격 증명은 주체(principal)가 사용자 유형임을 반영하는
좁혀진 TypeScript 타입을 가진다. 쿠키 기반 접근을 다루는 플러그인을 일부러
만들었다면 이 두 번째 인자에 `allowLimitedAccess: true`를 지정할 수도 있지만, 이런
경우는 드물다.

기본값은 서비스 자격 증명과 사용자 자격 증명(제한된 접근 제외)을 모두 받는
것이다. 하지만 위 예시에서는 서비스 자격 증명으로 이 엔드포인트를 호출하면
Unauthorized 오류가 발생한다.

:::note

들어오는 자격 증명이 유효한지 확인하는 _목적만으로_ `httpAuth.credentials`를
호출할 필요는 없다. 자격 증명을 실제로 활용해야 할 때만 이 메서드를 사용한다.
Backstage 백엔드 프레임워크는 백엔드 코드에 도달하기 전에 들어오는 토큰의 유효성을
이미 확인한다. 이렇게 프레임워크 수준에서 먼저 적용하는 규칙의 정책은 라우트를
등록할 때 [`httpRouter` 서비스](./http-router.md)로 제어한다.

:::

자격 증명 오브젝트를 더 다루려면 [`auth` 서비스](./auth.md)의 헬퍼 메서드를
사용한다.

### 쿠키 발급하기

드물지만 플러그인이 _제한된 접근_ 사용자 자격 증명으로 쿠키를 발급하려는 경우가
있다. 주로 TechDocs 플러그인처럼 브라우저가 정적 리소스를 요청할 수 있어야 할 때
해당한다.

플러그인은 `httpAuth` 서비스의 쿠키 기능을 직접 다룰 일이 거의 없어야 한다.
프레임워크는 전용 잘 알려진 엔드포인트에서 쿠키 생성·삭제 요청을 기본으로
처리한다. 제한된 사용자 접근을 받으려면 보통 라우트를 만들 때
[`httpRouter` 서비스](./http-router.md)에 특정 라우트의 쿠키 기반 접근을 허용한다고
알리고, 자격 증명을 꺼낼 때 `allowLimitedAccess`를 `true`로 설정하기만 하면 된다.

이런 이유로 여기서는 `httpAuth.issueUserCookie` 메서드를 설명하지 않는다.

## 서비스 설정하기

:::note

`httpAuth` 서비스는 비공개 리포지터리에서 구현 전체를 교체하기에 적합하지 않다.
서비스 인증과 관련된 기능이 더 필요하다면 주저하지 말고
[이슈를 등록](https://github.com/backstage/backstage/issues/new/choose)하거나
오픈 소스 기능에 [기여](https://github.com/backstage/backstage/blob/master/CONTRIBUTING.md)한다.

:::

### 사용자 정의 토큰 추출 로직

들어오는 요청에서 토큰을 꺼내는 방식을 바꾸고 싶을 때가 있다. 요청의 다른 위치에서 토큰을 꺼내야 할 수도 있다. 이럴 때는 조금 수정한 `httpAuth` 서비스를 직접 제공할 수 있다. `DefaultHttpAuthService` 클래스는 `@backstage/backend-defaults/httpAuth`에서 내보내며, 이 클래스의 정적 `create` 메서드로 사용자 정의 `getTokenFromRequest` 추출 함수를 넘길 수 있다.

```ts
import { DefaultHttpAuthService } from '@backstage/backend-defaults/httpAuth';
import {
  coreServices,
  createServiceFactory,
} from '@backstage/backend-plugin-api';

export const customizedAuthServiceFactory = createServiceFactory({
  service: coreServices.httpAuth,
  deps: {
    auth: coreServices.auth,
    discovery: coreServices.discovery,
    plugin: coreServices.pluginMetadata,
  },
  async factory({ auth, discovery, plugin }) {
    return DefaultHttpAuthService.create({
      auth,
      discovery,
      pluginId: plugin.getId(),
      getTokenFromRequest: req => {
        let token: string | undefined;
        const header = req.headers.some_random_header;
        if (typeof header === 'string') {
          const parts = header.split(' ');
          if (parts.length === 2 && parts[0] === 'Bearer') {
            token = parts[1];
          }
        }
        return { token };
      },
    });
  },
});
```

이 서비스에는 설정 옵션이 없다. 다만 [`httpRouter` 서비스](./http-router.md)로
라우트에 정책을 설정했다면 그 정책을 따른다.
