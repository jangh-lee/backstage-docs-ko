---
title: 루트 HTTP 라우터 서비스
description: 루트 HTTP 라우터(Root Http Router) 서비스 문서
sidebar:
  label: 루트 HTTP 라우터
---

루트 HTTP 라우터는 백엔드 서비스의 루트에 라우트를 등록할 수 있게 해 주는 서비스다. 헬스 체크처럼 백엔드 서비스의 루트에 노출하고 싶은 라우트에 유용하다. `httpRouter` 서비스를 뒷받침하는 기본 라우터로 쓰이며, 백엔드가 시작될 때 Node.js HTTP 서버를 띄운다. 이 서비스를 직접 쓸 일은 거의 없고, 대개 `httpRouter` 서비스를 쓰게 된다.

`/api/:pluginId/` 경로 접두사는 플러그인이 [HttpRouter](./http-router.md) 서비스로 자체 라우트를 등록하는 용도로 예약되어 있다.

등록하는 루트 경로는 서로 달라야 한다. 경로가 기존 경로와 겹치면 등록에 실패한다. 비교할 때는 대소문자를 구분하지 않고, 끝의 슬래시 유무를 같은 것으로 본다.

## 서비스 사용하기

다음 예시는 `example` 백엔드 플러그인에서 루트 HTTP 라우터 서비스를 받아 헬스 체크 라우트를 등록하는 방법을 보여 준다.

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
      deps: {
        rootHttpRouter: coreServices.rootHttpRouter,
      },
      async init({ rootHttpRouter }) {
        const router = Router();
        router.get('/readiness', (request, response) => {
          response.send('OK');
        });

        rootHttpRouter.use('/health', router);
      },
    });
  },
});
```

## 속도 제한

[HTTP 라우터 문서](./http-router.md#rate-limiting)를 참고한다.

## 서비스 설정하기

### `app-config.yaml`로 설정하기

`app-config.yaml` 파일에는 `RootHttpRouterService`의 요구 사항에 맞게 조정할 수 있는 옵션이 있다.

```yaml
backend:
  lifecycle:
    # (선택) 일시 중지된 요청이 오류를 반환하기 전까지 서비스 시작을 기다리는 최대 시간(기본값 5초).
    # 지원 형식:
    # - `ms` 라이브러리가 지원하는 '1d', '2 seconds' 같은 형식의 문자열.
    # - 'P2DT6H'나 'PT1M' 같은 표준 ISO 형식 기간 문자열.
    # - 개별 단위(복수형)를 키로 쓰는 오브젝트. 예: `{ days: 2, hours: 6 }`.
    startupRequestPauseTimeout: { seconds: 10 }
    # (선택) HTTP 서버가 백엔드 종료를 늦추는 최소 시간. 이 지연 동안 헬스 체크가 실패로 설정되어 트래픽이 빠져나갈 수 있다(기본값 0초).
    # 지원 형식:
    # - `ms` 라이브러리가 지원하는 '1d', '2 seconds' 같은 형식의 문자열.
    # - 'P2DT6H'나 'PT1M' 같은 표준 ISO 형식 기간 문자열.
    # - 개별 단위(복수형)를 키로 쓰는 오브젝트. 예: `{ days: 2, hours: 6 }`.
    serverShutdownDelay: { seconds: 20 }
  server:
    # (선택) HTTP 서버 설정. 지정하지 않으면 Node.js 기본값이 적용된다
    # 타임아웃 값은 여러 형식을 지원한다:
    # - 숫자(밀리초): 30000
    # - 기간 문자열: '30s', '1 minute', '2 hours'
    # - ISO 기간 문자열: 'PT30S', 'PT1M', 'PT2H'
    # - 기간 오브젝트: { seconds: 30 }, { minutes: 1 }, { hours: 2 }
    headersTimeout: 60000
    requestTimeout: '30s'
    keepAliveTimeout: { seconds: 5 }
    timeout: 'PT30S'
    # 숫자만 받는 설정
    maxHeadersCount: 2000
    maxRequestsPerSocket: 100
```

### 코드로 설정하기

루트 HTTP 라우터 서비스를 설정할 때 넘길 수 있는 추가 옵션이 있다. 이 옵션은 `createBackend`를 호출할 때 넘긴다.

- `indexPath` - 일치하지 않는 모든 요청을 전달할 선택적 경로. 기본값은 `/api/app`으로, 백엔드를 거쳐 프론트엔드 애플리케이션을 제공하는 `app-backend` 플러그인이다.

- `configure` - `express` 인스턴스를 설정하는 데 쓸 수 있는 선택적 함수. 로깅처럼 백엔드가 요청을 처리하기 전에 하고 싶은 일을 위해 루트 라우터에 자체 미들웨어를 추가할 때 유용하다. 미들웨어가 적용되는 순서를 재정의할 때도 유용하다.

`createBackend` 함수에 옵션을 넘겨 루트 HTTP 라우터 서비스를 설정할 수 있다.

```ts
import { rootHttpRouterServiceFactory } from '@backstage/backend-defaults/rootHttpRouter';
import { RequestHandler } from 'express';
import morgan from 'morgan';

const backend = createBackend();

backend.add(
  rootHttpRouterServiceFactory({
    configure: ({ app, middleware, routes, config, logger, healthRouter }) => {
      // express 미들웨어 작성 방법은 https://expressjs.com/en/guide/writing-middleware.html 을 참고한다
      const customMiddleware = {
        logging(): RequestHandler {
          const middlewareLogger = logger.child({
            type: 'incomingRequest',
          });
          return (req, res, next) => {
            // 사용자 정의 로깅 구현
            next();
          };
        },
        // 기본 로깅 미들웨어는 [morgan](https://github.com/expressjs/morgan) 미들웨어를 쓰며, 사용자 정의 형식으로 설정할 수 있다.
        morganLogging(): RequestHandler {
          const middlewareLogger = logger.child({
            type: 'incomingRequest',
          });
          const customMorganFormat =
            '[:date[clf]] ":method :url HTTP/:http-version" :status ":user-agent"';
          return morgan(customMorganFormat, {
            stream: {
              write(message: string) {
                logger.info(message.trimEnd());
              },
            },
          });
        },
      };

      // 기본 구현은 개발 환경에서 JSON 응답을 보기 좋게 출력한다
      if (process.env.NODE_ENV === 'development') {
        app.set('json spaces', 2);
      }

      // 내장 미들웨어는 configure 함수의 옵션으로 제공된다
      app.use(middleware.helmet());
      app.use(middleware.cors());
      app.use(middleware.compression());

      // 선택 사항인 속도 제한 미들웨어
      app.use(middleware.rateLimit());
      // 프록시 뒤에서 속도 제한을 쓴다면 `trust proxy` 설정을 true로 지정해야 한다
      app.set('trust proxy', true);

      app.use(healthRouter);

      // 여기에 자체 미들웨어를 추가할 수 있다
      app.use(customMiddleware.logging());

      // 다른 플러그인이 등록한 라우트
      app.use(routes);

      // 다른 라우트 뒤에 오는 미들웨어
      app.use(middleware.notFound());
      app.use(middleware.error());
    },
  }),
);
```

`/api/*`로 가는 요청은 일치하는 플러그인이 없으면 `routes` 핸들러가 절대 처리하지 않으며, 대개 `middleware.notFound()` 핸들러로 넘어간다. `indexPath` 설정 여부와 관계없이 마찬가지다.

루트 HTTP 라우터 서비스로 그 아래의 Node.js HTTP 서버 오브젝트도 설정할 수 있다. 서버 [`timeout`](https://nodejs.org/api/http.html#servertimeout), [`keepAliveTimeout`](https://nodejs.org/api/http.html#serverkeepalivetimeout), [`headersTimeout`](https://nodejs.org/api/http.html#serverheaderstimeout)처럼 HTTP 서버 자체의 설정을 바꿀 때 유용하다.

기본 앱·라우터 설정을 그대로 쓰면서 서버 설정만 바꿀 수 있도록 `applyDefaults` 헬퍼도 제공한다.

```ts
import { rootHttpRouterServiceFactory } from '@backstage/backend-defaults/rootHttpRouter';

const backend = createBackend();

backend.add(
  rootHttpRouterServiceFactory({
    configure: ({ server, applyDefaults }) => {
      // 기본 앱/라우터 설정을 적용한다
      applyDefaults();

      // Node.js HTTP 서버 타임아웃을 사용자 정의한다
      server.keepAliveTimeout = 65 * 1000;
      server.headersTimeout = 66 * 1000;
    },
  }),
);
```

## 콘텐츠 보안 정책(CSP) 설정 정의하기

콘텐츠 보안 정책(Content Security Policy, CSP)은 여러 공격, 특히 크로스 사이트 스크립팅(XSS)에서 Backstage 인스턴스를 보호하는 중요한 보안 기능이다. Backstage에서는 `app-config.yaml` 파일로 CSP 지시어를 유연하게 설정할 수 있다.

### 기본 설정

CSP 지시어는 설정의 `backend.csp` 섹션 아래에 정의한다.

```yaml
backend:
  csp:
    default-src: ["'self'"]
    script-src: ["'self'", "'unsafe-inline'", 'example.com']
    connect-src: ["'self'", 'http:', 'https:']
    img-src: ["'self'", 'data:', 'https://backstage.io']
    style-src: ["'self'", "'unsafe-inline'"]
    frame-src: ['https://some-analytics-provider.com']
```

### 사용할 수 있는 지시어

최신 브라우저가 지원하는 CSP 지시어는 무엇이든 설정할 수 있다. 자주 쓰는 지시어는 다음과 같다.

- `default-src`: 다른 CSP 지시어의 대체값
- `script-src`: 실행할 수 있는 스크립트를 제어한다
- `style-src`: 적용할 수 있는 스타일을 제어한다
- `img-src`: 불러올 수 있는 이미지를 제어한다
- `connect-src`: fetch, WebSocket 등으로 불러올 수 있는 URL을 제어한다
- `frame-src`: iframe에 임베드할 수 있는 URL을 제어한다
- `font-src`: 불러올 수 있는 글꼴을 제어한다
- `object-src`: 플러그인으로 불러올 수 있는 URL을 제어한다
- `media-src`: 불러올 수 있는 미디어(오디오, 비디오)를 제어한다
- `upgrade-insecure-requests`: 브라우저가 HTTP를 HTTPS로 업그레이드하도록 지시한다

### 특수 값

- 지시어 배열 안에서 자주 쓰는 특수 값:
  - `self`: 같은 출처의 콘텐츠를 허용한다
  - `unsafe-inline`: 인라인 스크립트·스타일을 허용한다
  - `unsafe-eval`: 동적 코드 평가를 허용한다
  - `none`: 해당 지시어의 모든 콘텐츠를 차단한다
  - `data:`: data: URI를 허용한다(주로 이미지에 쓴다)
  - `https:`: HTTPS로 제공되는 모든 콘텐츠를 허용한다

사용할 수 있는 CSP 옵션은 다음 문서를 참고한다.

- [MDN 콘텐츠 보안 정책 문서](https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP)
- [Helmet 콘텐츠 보안 정책](https://helmetjs.github.io/#content-security-policy)
