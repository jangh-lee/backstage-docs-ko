---
title: 프록시
description: 프록시 문서
---

:::caution[레거시 문서]

이 절은 레거시 플러그인 문서에 속한다. 여기서 설명하는 프록시 설정과 사용법은 기존 백엔드 시스템과 새 백엔드 시스템에 모두 적용된다. 백엔드 플러그인과 모듈을 만드는 방법은 [백엔드 플러그인과 모듈 만들기](../backend-system/building-plugins-and-modules/01-index.md)를 참고한다.

:::

이 페이지는 Backstage 백엔드에 내장된 HTTP 프록시 기능을 설정하고 사용하는 방법을 설명한다.

## 개요

Backstage 백엔드에는 기본적인 HTTP 프록시가 포함되어 있다. 이 프록시를 쓰면 프론트엔드 플러그인 코드에서 백엔드 서비스 API에 접근하기 쉽다. API와 통신할 때 프록시가 가장 좋은 선택인 경우는 [기존 API 호출하기](call-existing-api.md)를 참고한다.

## 시작하기

이 플러그인은 기본 Backstage 프로젝트에 이미 추가되어 있다.

### 새 백엔드

프로젝트에 추가하려면 `packages/backend/src/index.ts`에 다음 줄을 추가한다.

```ts
backend.add(import('@backstage/plugin-proxy-backend'));
```

### 기존 백엔드

`packages/backend/src/index.ts`에 다음과 같이 추가한다.

```ts
backend.add(import('@backstage/plugin-proxy-backend'));
```

## 설정

프록시 플러그인 설정은 `app-config.yaml` 파일의 루트 키 `proxy` 아래에 둔다.

예시:

```yaml
# app-config.yaml에서
proxy:
  reviveConsumedRequestBodies: true
  endpoints:
    /simple-example: http://simple.example.com:8080
    '/larger-example/v1':
      target: http://larger.example.com:8080/svc.v1
      credentials: require
      headers:
        Authorization: ${EXAMPLE_AUTH_HEADER}
        # ...또는 문자열 일부에 값을 넣는다,
        # Authorization: Bearer ${EXAMPLE_AUTH_TOKEN}
```

프록시 설정 항목 아래의 각 키는 프록시 플러그인이 마운트된 접두사 뒤에 매칭할 라우트다. 슬래시로 시작하지 않으면 슬래시가 자동으로 앞에 붙는다. 예를 들어 백엔드가 프록시 플러그인을 `/proxy`에 마운트하면, 위 설정에 따라 프록시는 `/api/proxy/simple-example/...`와 `/api/proxy/larger-example/v1/...`로 들어오는 백엔드 요청을 처리한다.

각 라우트의 값은 단순한 URL 문자열이거나 [http-proxy-middleware](https://www.npmjs.com/package/http-proxy-middleware)가 받는 형식의 객체다. 선택 키인 `credentials`도 추가로 쓸 수 있으며, 값은 다음 중 하나다.

- `require`: 호출자가 요청마다 Backstage 사용자 또는 서비스 자격 증명을 제공해야 한다. 자격 증명은 프록시 대상으로 전달되지 않는다. 기본값이다.
- `forward`: 호출자가 요청마다 Backstage 사용자 또는 서비스 자격 증명을 제공해야 하며, 이 자격 증명이 프록시 대상으로 전달된다.
- `dangerously-allow-unauthenticated`: 이 프록시 대상에 접근하는 데 Backstage 자격 증명이 필요 없다. 대상이 자체 자격 증명 검사를 적용할 수는 있지만, 프록시는 Backstage 인증을 받지 않은 호출자를 막아 주지 않는다. 엔드포인트 설정에 `allowedHeaders: ['Authorization']`도 추가하면 Backstage 토큰이 있는 경우 그 토큰이 전달된다.

`backend.auth.dangerouslyDisableDefaultAuthPolicy`가 `true`이면 `credentials` 값은 적용되지 않는다. 이때 프록시는 모든 엔드포인트가 `dangerously-allow-unauthenticated`인 것처럼 동작한다.

값이 문자열이면 다음과 같은 설정으로 간주한다.

```yaml
target: <the string>
changeOrigin: true
pathRewrite:
  '^<url prefix><the string>/': '/'
credentials: require
```

대상이 객체이면 `http-proxy-middleware`에 그대로 전달하되, 편의를 위해 다음 사항이 적용된다.

- `changeOrigin`을 지정하지 않으면 `true`로 설정한다. 가장 흔히 쓰는 값이다.
- `pathRewrite`를 지정하지 않으면 접두사와 라우트 전체를 제거하는 재작성 규칙 하나로 설정한다. 위 예시에서는 `'^/api/proxy/larger-example/v1/': '/'` 규칙이 추가된다. 따라서 `/api/proxy/larger-example/v1/some/path`로 오는 요청은 `http://larger.example.com:8080/svc.v1/some/path`로 변환된다.
- `credentials`를 지정하지 않으면 `require`로 설정한다.

다음 설정도 있다.

- `allowedMethods`: 전달할 HTTP 메서드를 제한한다. 예를 들어 `allowedMethods: ['GET']`은 읽기 전용 접근을 강제한다.
- `allowedHeaders`: 대상으로 전달하고 대상에서 받을 헤더의 목록이다.

기본적으로 프록시는 안전한 HTTP 요청 헤더만 대상으로 전달한다. 안전한 헤더는 CORS에서 안전하다고 보는 헤더를 기준으로 하며, `content-type`이나 `last-modified` 같은 헤더와 프록시가 설정한 모든 헤더를 포함한다. `authorization` 같은 다른 헤더를 전달하려면 `allowedHeaders` 설정으로 허용해야 한다. 예: `allowedHeaders: ['Authorization']`. 이렇게 하면 기밀 헤더(`cookie`, `X-Auth-Request-User`)를 제3자에게 실수로 전달하는 일을 막을 수 있다.

대상이 프론트엔드로 돌려보내는 헤더에도 같은 논리가 적용된다.

### POST 요청 본문 전달하기

프록시가 요청 본문을 대상에 전달하지 못하는 문제를 해결하려면 `proxy.reviveConsumedRequestBodies: true`를 설정한다. 그러면 [http-proxy-middleware](https://github.com/chimurai/http-proxy-middleware?tab=readme-ov-file#intercept-and-manipulate-requests)의 `fixRequestBody` 핸들러가 사용된다.

이 경우 `Content-Type` 헤더를 `application/json` 또는 `application/x-www-form-urlencoded`로 설정해야 한다.

### 프록시 엔드포인트 익스텐션 포인트

프록시 플러그인은 `proxyEndpointsExtensionPoint`도 지원한다. 프록시 플러그인 모듈이 이를 사용하면 엔드포인트를 프로그램으로 추가 등록할 수 있다. 페이로드는 위에서 설명한 app-config와 똑같이 지정한다. app-config에 설정한 엔드포인트는 이렇게 등록한 엔드포인트보다 항상 우선한다.

모듈 패키지의 뼈대를 만들려면 `yarn new`를 실행하고 `backend-module`을 선택한 뒤, 플러그인 ID에 `proxy`를 넣어 프롬프트를 채운다. 그러면 `src/module.ts`와 `src/index.ts` 파일이 있는 `plugins/proxy-backend-module-<moduleId>`가 만들어진다. 생성된 패키지는 `@backstage/backend-plugin-api`에만 의존하므로, 익스텐션 포인트를 제공하는 `@backstage/plugin-proxy-node` 패키지를 추가한다.

```bash
yarn --cwd plugins/proxy-backend-module-demo-additional-endpoints add @backstage/plugin-proxy-node
```

그런 다음 생성된 `src/module.ts`를 아래 예제로 바꾼다.

```ts title="plugins/proxy-backend-module-demo-additional-endpoints/src/module.ts"
import { createBackendModule } from '@backstage/backend-plugin-api';
import { proxyEndpointsExtensionPoint } from '@backstage/plugin-proxy-node/alpha';

export const proxyModuleDemoAdditionalEndpoints = createBackendModule({
  pluginId: 'proxy',
  moduleId: 'demo-additional-endpoints',
  register(reg) {
    reg.registerInit({
      deps: {
        proxyEndpoints: proxyEndpointsExtensionPoint,
      },
      async init({ proxyEndpoints }) {
        // 사용하는 환경에서 자격 증명을 얻는 방식으로 바꾼다.
        const largerExampleAuth = 'Bearer <token>';
        proxyEndpoints.addProxyEndpoints({
          '/simple-example': 'http://simple.example.com:8080',
          '/larger-example/v1': {
            target: 'http://larger.example.com:8080/svc.v1',
            credentials: 'require',
            headers: {
              Authorization: largerExampleAuth,
            },
          },
        });
      },
    });
  },
});
```

```ts title="plugins/proxy-backend-module-demo-additional-endpoints/src/index.ts"
export { proxyModuleDemoAdditionalEndpoints as default } from './module';
```

그다음 백엔드 진입점(보통 `packages/backend/src/index.ts`)에서 프록시 플러그인과 함께 이 모듈을 설치한다.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-proxy-backend'));
backend.add(
  import('@internal/plugin-proxy-backend-module-demo-additional-endpoints'),
);
```
