---
title: HTTP 라우터 서비스
description: HTTP 라우터(Http Router) 서비스 문서
sidebar:
  label: HTTP 라우터
---

가장 흔히 쓰는 서비스 중 하나가 HTTP 라우터 서비스다. 다른 플러그인이 사용할 HTTP
엔드포인트를 노출할 때 쓴다.

## 서비스 사용하기

다음 예시는 `example` 플러그인에 HTTP 라우터를 등록하는 방법을 보여 준다.
이 라우트 하나는 `/api/example/hello` 경로에서 쓸 수 있다.

```ts
import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { Router } from 'express';

createBackendPlugin({
  pluginId: 'example',
  register(env) {
    env.registerInit({
      deps: { http: coreServices.httpRouter },
      async init({ http }) {
        const router = Router();
        router.get('/hello', (_req, res) => {
          res.status(200).json({ hello: 'world' });
        });
        // 라우터를 /api/example 경로에 등록한다
        http.use(router);
      },
    });
  },
});
```

이 서비스는 라우트에 적용되는 인증 정책도 관리한다. 기본 정책은 들어오는 모든
요청에 인증을 요구하고, 서비스 자격 증명과 사용자 자격 증명(제한된 접근 토큰 제외)을
모두 받는 것이다. 라우트를 등록할 때 이 정책을 재정의할 수 있다. 다음은 특정
라우트에 인증되지 않은 접근을 허용하는 위험한 설정이다.

```ts
http.addAuthPolicy({
  path: '/static/:id',
  allow: 'unauthenticated',
});
```

경로는 플레이스홀더를 포함해 라우트에 쓴 형식과 정확히 같다.

플러그인이 쿠키 기반 접근을 쓴다면(드문 경우다) 다음과 같이 허용해야 한다.

```ts
http.addAuthPolicy({
  path: '/static/:id',
  allow: 'user-cookie',
});
```

이런 라우트에서는 [`auth`](./auth.md) 서비스와 [`httpAuth`](./http-auth.md) 서비스로
들어오는 자격 증명에 접근할 때도 `allowLimitedAccess: true`를 지정해야 한다.

## WebSocket 업그레이드

플러그인을 초기화할 때 옵션 오브젝트로 업그레이드 핸들러를 등록한다.
경로는 `/api/<plugin-id>` 기준 상대 경로다. 플러그인 기본 URL 자체에 등록하려면 `/`를
쓴다. 그 밖의 경로는 정확히 일치해야 하며 대소문자를 구분한다. 일치 여부를 따질 때
쿼리 문자열은 무시하지만 끝의 슬래시는 구분한다. 경로 패턴은 지원하지 않는다. 첫
요청이 WebSocket 업그레이드여도 된다.

핸들러는 Node의 업그레이드 `request`, 원시 `Duplex` `socket`, 버퍼링된 `head`, 인증
메타데이터를 담은 오브젝트 하나를 받는다. 원하는 WebSocket 라이브러리로 핸드셰이크를
마치거나 업그레이드를 업스트림으로 전달한다. 예를 들어 `ws`를 쓰면 다음과 같다.

```ts
import { WebSocketServer } from 'ws';

// 플러그인 초기화 안에서 http, auth, lifecycle, logger 서비스와 함께 쓴다.
const server = new WebSocketServer({ noServer: true });

http.addWebSocketHandler({
  path: '/events',
  handler({ request, socket, head, credentials }) {
    server.handleUpgrade(request, socket, head, connection => {
      if (auth.isPrincipal(credentials, 'user')) {
        logger.info(
          `WebSocket connected for ${credentials.principal.userEntityRef}`,
        );
      }
      connection.on('error', error => {
        logger.warn('WebSocket connection failed', error);
        connection.terminate();
      });
      connection.on('message', (data, isBinary) => {
        connection.send(data, { binary: isBinary });
      });
    });
  },
});

lifecycle.addShutdownHook(() => {
  for (const connection of server.clients) {
    connection.terminate();
  }
  server.close();
});
```

선택한 WebSocket 라이브러리를 플러그인 의존성에 추가한다. 이 예시에서 `http`, `auth`,
`lifecycle`, `logger`는 각각 `coreServices.httpRouter`, `coreServices.auth`,
`coreServices.lifecycle`, `coreServices.logger`에서 온다. WebSocket 서버, 커넥션
콜백, 프로토콜 선택, 정리는 플러그인이 맡는다. 라우터는 인증된 업그레이드를 전달하고
그 아래 전송 계층의 수명만 관리한다. 예시는 사용자 아이덴티티가 있으면 로그로 남긴다.
정리에 `server.clients`를 쓴다면 클라이언트 추적을 켜 둔다. 시그널은 커넥션 관리자가
이미 커넥션을 추적하고 닫으므로 클라이언트 추적을 끈다.

`credentials`에는 검증된 Backstage 자격 증명이 들어 있고, `authProtocol`에는 토큰이
프로토콜 헤더로도 제공된 경우 검증된 그 토큰이 들어 있다. 라우터가 대신 프로토콜을
선택하거나 되돌려 보내지는 않는다.

핸들러는 반환하기 전에 소켓을 받아들이거나, 전달하거나, 닫아야 한다.
오류가 발생하거나 프로미스가 거부되면 소켓이 닫힌다. 요청에는 `/api/<plugin-id>`와
쿼리 문자열을 포함한 전체 URL이 그대로 남아 있다.

### 인증 정책

WebSocket 라우트는 기본적으로 인증이 필요하다. 프레임워크는 쉼표로 구분된
`Sec-WebSocket-Protocol` 값을 차례로 시도해 하나가 인증될 때까지 진행한다.
인증되는 값이 없으면 `Authorization` 헤더의 Bearer 토큰으로 대신한다. 프로토콜 값과
Bearer 토큰을 합쳐 후보는 최대 다섯 개까지 허용하며, 이 한도를 넘는 요청은 인증 전에
거부된다. 토큰이 특정 형식일 필요는 없다. 브라우저 클라이언트는 `Authorization`을
설정할 수 없으므로 Bearer 토큰을 프로토콜 목록으로 넘긴다.

```ts
const connection = new WebSocket(url, [token]);
```

WebSocket 라우트는 기본적으로 토큰 인증이 필요하다. 쿠키 인증은 지원하지 않는다.
핸들러가 인증을 직접 관리한다면 `authPolicy: 'unauthenticated'`를 설정한다. 그러면
프레임워크는 토큰을 검증하지 않고 none 자격 증명을 넘긴다. 이 라우트에서는 HTTP 속도
제한과 요청 로깅도 실행되지 않는다. 핸들러가 필요한 인증, 속도 제한, 요청 로깅을
직접 제공해야 한다. 쿠키나 그 밖의 앰비언트 자격 증명을 받는다면 크로스 사이트
WebSocket 하이재킹을 막도록 요청 출처를 검증해야 한다(should).

### 라우팅과 라이프사이클

등록된 라우트로 가는 업그레이드는 속도 제한과 요청 로깅을 포함한 Express 미들웨어를 거치지 않는다. 교차 출처
WebSocket에는 CORS 응답 헤더가 필요하지 않으며, `backend.cors`는 업그레이드에 적용되지
않는다. 추가로 출처를 제한하는 일은 핸들러가 맡는다.
루트 수준 WebSocket 등록도 같은 `{ path, handler }` 형태를 쓰지만 플러그인 인증 정책이
없다. 이 핸들러 오브젝트에는 `request`, `socket`, `head`만 들어 있다. 루트 핸들러는
호출자를 인증해야 한다.

첫 라우트를 등록하면 서버 수준 업그레이드 리스너가 하나 설치된다. 중복된 경로는
거부된다. 등록된 라우트와 일치하지 않는 업그레이드는 다른 업그레이드 리스너가 있으면
그쪽에 맡긴다. 리스너가 없으면 다른 요청과 마찬가지로 일반 Express 미들웨어와
라우트를 거치므로, Express 라우트의 업그레이드 핸들러도 여전히 이 요청을 받는다.

업그레이드 리스너가 여러 개면 경고가 나온다. 시작 후 지연 등록된 리스너도
마찬가지다. 같은 소켓을 여러 번 처리하지 않도록 기존 리스너를 등록된 라우트로
마이그레이션한다. 업그레이드 핸들러를 추가할 때는 Express 라우트보다 이 API를 쓰는
편이 좋다.

플러그인 업그레이드는 `backend.lifecycle.startupRequestPauseTimeout`(기본값 5초)만큼
시작을 기다린다. 시작 시간이 초과되거나 플러그인이 종료 중이면 업그레이드는 HTTP
503을 받는다. 프레임워크는 인증 후에 준비 상태를 다시 확인한다.

라우터는 서버가 종료될 때 추적 중인 소켓을 파기한다. 업스트림 프록시 커넥션과
플러그인이 만든 리소스를 닫는 일은 여전히 플러그인이 맡는다.

<a id="rate-limiting"></a>

## 속도 제한

속도 제한을 쓰면 사용자가 백엔드에 보낼 수 있는 요청 수를 제한할 수 있다.
DDOS 같은 여러 네트워크 공격을 막는 데 유용하다.

속도 제한을 켜려면 설정에 다음을 추가한다.

```yaml
backend:
  rateLimit: true
```

속도 제한 파라미터는 플러그인별로도 추가로 설정할 수 있다.

```yaml
backend:
  rateLimit:
    global: true # 모든 플러그인의 속도 제한을 켜거나 끈다
    window: 6s # 클라이언트 하나에 적용하는 속도 제한 시간 창
    incomingRequestLimit: 100 # 시간 창 동안 한 클라이언트에게서 받을 요청 수
    ipAllowList: ['127.0.0.1'] # 속도 제한을 적용하지 않을 IP
    skipSuccessfulRequests: false # 성공한 요청에 속도 제한 적용
    skipFailedRequests: false # 실패한 요청에 속도 제한 적용
    plugin:
      # 플러그인별 속도 제한
      catalog:
        window: 3s
        incomingRequestLimit: 50
```

기본적으로 속도 제한은 인스턴스 단위이며 요청 수는 메모리에 저장된다.
모든 Backstage 인스턴스가 이 정보를 공유하게 하려면 속도 제한 저장소를 설정해야
한다.

```yaml
backend:
  rateLimit:
    global: true
    store:
      type: redis
      connection: redis://127.0.0.1:16379
```

인스턴스가 프록시 뒤에서 동작한다면 속도 제한이 클라이언트를 구별할 수 있도록
백엔드가 프록시를 신뢰하게 설정해야 한다.

```yaml
backend:
  trustProxy: true
```

trust proxy 설정과 사용할 수 있는 옵션은
[express 문서](https://expressjs.com/en/guide/behind-proxies.html)를 참고한다.

## 서비스 설정하기

더 세밀하게 사용자 정의하려면 `@backstage/backend-defaults/httpRouter` 패키지의 여러 API로 서비스 구현을 바꿀 수 있다. 기본 구현은 `createLifecycleMiddleware`, `createAuthIntegrationRouter`, `createCredentialsBarrier`, `createCookieAuthRefreshMiddleware`를 비롯해 `@backstage/backend-defaults/httpRouter`에서 내보내는 미들웨어를 모두 사용한다. 이 미들웨어로 자체 `httpRouter` 서비스 구현을 만들 수 있다. 예를 들어 모든 플러그인에 사용자 정의 헬스 체크 라우트를 추가하는 방법은 다음과 같다.

```ts
import {
  createLifecycleMiddleware,
  createCookieAuthRefreshMiddleware,
  createCredentialsBarrier,
  createAuthIntegrationRouter,
  createRateLimitMiddleware,
  createWebSocketRouter,
} from '@backstage/backend-defaults/httpRouter';
import PromiseRouter from 'express-promise-router';
import { Handler } from 'express';
import {
  createServiceFactory,
  coreServices,
  HttpRouterServiceAuthPolicy,
} from '@backstage/backend-plugin-api';

const backend = createBackend();

backend.add(
  createServiceFactory({
    service: coreServices.httpRouter,
    initialization: 'always',
    deps: {
      plugin: coreServices.pluginMetadata,
      config: coreServices.rootConfig,
      lifecycle: coreServices.lifecycle,
      logger: coreServices.logger,
      rootHttpRouter: coreServices.rootHttpRouter,
      auth: coreServices.auth,
      httpAuth: coreServices.httpAuth,
    },
    async factory({
      auth,
      httpAuth,
      config,
      plugin,
      rootHttpRouter,
      lifecycle,
      logger,
    }) {
      const router = PromiseRouter();

      // 선택 사항인 속도 제한 미들웨어
      router.use(
        createRateLimitMiddleware({ pluginId: plugin.getId(), config }),
      );

      rootHttpRouter.use(`/api/${plugin.getId()}`, router);

      const credentialsBarrier = createCredentialsBarrier({
        httpAuth,
        config,
      });

      router.use(createAuthIntegrationRouter({ auth }));
      router.use(createLifecycleMiddleware({ config, lifecycle }));
      router.use(credentialsBarrier.middleware);
      router.use(createCookieAuthRefreshMiddleware({ auth, httpAuth }));

      // 모든 플러그인에 사용자 정의 헬스 체크 엔드포인트를 추가한다.
      router.use('/health', (_, res) => {
        res.status(200);
      });

      return {
        use(handler: Handler): void {
          router.use(handler);
        },
        addWebSocketHandler: createWebSocketRouter({
          auth,
          config,
          lifecycle,
          logger,
          pluginId: plugin.getId(),
          rootHttpRouter,
        }),
        addAuthPolicy(policy: HttpRouterServiceAuthPolicy): void {
          credentialsBarrier.addAuthPolicy(policy);
        },
      };
    },
  }),
);
```
