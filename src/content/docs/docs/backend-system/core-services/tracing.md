---
title: 트레이싱 서비스(알파)
description: 트레이싱(Tracing) 서비스 문서
---

트레이싱 서비스는 Backstage 백엔드 플러그인에서 애플리케이션 수준 [OpenTelemetry](https://opentelemetry.io/) 트레이스 스팬(span)을 내보내는 통합 인터페이스를 제공한다. OpenTelemetry [계측 범위(Instrumentation Scope)](https://opentelemetry.io/docs/concepts/instrumentation-scope/)로 플러그인마다 스팬의 범위를 자동으로 지정한다. 스팬 라이프사이클(자동 종료, 예외 기록, 오류 상태)을 감싸 주므로 플러그인이 그런 보일러플레이트를 작성할 필요가 없다. HTTP 요청이나 `BackstageCredentials`를 넘기면 인증된 주체(principal)의 아이덴티티로 스팬을 투명하게 보강한다.

:::note
이 서비스는 현재 **알파** 단계이며 `@backstage/backend-plugin-api/alpha`에서 가져온다. API는 향후 릴리스에서 바뀔 수 있다.
:::

## OpenTelemetry 설정하기

트레이싱 서비스는 OpenTelemetry SDK를 직접 설정하지 **않는다**. Backstage 백엔드를 시작하기 전에 익스포터, 샘플러, 리소스 속성을 포함한 OpenTelemetry Node SDK 초기화를 직접 해야 한다. 자세한 내용은 [튜토리얼](../../tutorials/setup-opentelemetry.md)을 따른다.

## OpenTelemetry 자동 계측과의 관계

트레이싱 서비스는 자동 계측을 대체하지 않고 **보완한다**. 자동 계측은 들어오는 HTTP 요청, 나가는 HTTP 호출, 데이터베이스 쿼리 같은 인프라 수준 스팬을 표준 HTTP / DB 속성까지 모두 포함해 자동으로 수집한다. 트레이싱 서비스는 플러그인만 만들 수 있는 **애플리케이션 수준 스팬**과, 그런 인프라 작업에 붙이려는 자식 스팬을 위한 것이다.

HTTP 스팬은 자동 계측되므로, 보통 트레이싱 서비스 스팬에 `http.*` 속성을 직접 설정하지 **않는 것이 좋다**. 부모 HTTP 스팬이 이미 그 속성을 담고 있다. 직접 만든 스팬은 같은 트레이스 안에서 그 HTTP 스팬의 자식이 된다.

## 서비스 사용하기

트레이싱 서비스는 알파 API이므로 서비스 참조를 `coreServices`가 아니라 `@backstage/backend-plugin-api/alpha`에서 가져온다.

```ts
import { createBackendPlugin } from '@backstage/backend-plugin-api';
import { tracingServiceRef } from '@backstage/backend-plugin-api/alpha';

createBackendPlugin({
  pluginId: 'todos',
  register(env) {
    env.registerInit({
      deps: { tracing: tracingServiceRef },
      async init({ tracing }) {
        // ... 라우트/핸들러를 연결하고 `tracing`을 보관한다 ...

        const result = await tracing.startActiveSpan(
          'process-todo',
          async span => {
            span.setAttribute('todo.category', 'personal');
            // ...작업을 수행한다...
            return computeResult();
          },
        );
      },
    });
  },
});
```

`startActiveSpan(name, fn)` 또는 `startActiveSpan(name, options, fn)`은 새 활성 스팬 안에서 `fn`을 실행한다. 스팬은 `fn`이 완료되면 자동으로 끝난다. 오류가 발생하면 예외를 기록하고, 오류의 `name`으로 `error.type`을 설정하고, 스팬 상태를 `ERROR`로 설정한다. 이를 위해 `try/catch/finally`를 작성할 필요가 없다.

서비스로 내보내는 모든 스팬에는 `backstage.plugin.id`(`pluginMetadata.getId()`와 같은 값)로 호출한 플러그인이 자동으로 표시된다. 트레이싱 백엔드는 OpenTelemetry 계측 범위를 들여다보지 않고도 이 값으로 특정 플러그인의 모든 활동을 걸러 낼 수 있다. 스팬이 논리적으로 다른 플러그인이 소유한 작업을 나타낸다면(예: 다른 플러그인의 코드로 디스패치하는 래퍼) 콜백 안에서 `span.setAttribute('backstage.plugin.id', 'other-plugin')`를 호출해 소속을 바꾼다.

## 스팬 옵션

스팬을 설정하려면 콜백 앞의 두 번째 인자로 옵션 객체를 넘긴다.

| 속성 | 타입 | 설명 |
| --- | --- | --- |
| `attributes` | `TracingServiceAttributes` | 스팬을 만들 때 붙일 속성. |
| `kind` | `TracingServiceSpanKind` | 스팬 종류. 기본값은 OpenTelemetry의 `internal`. [스팬 종류](#span-kinds) 참고. |
| `credentials` | `BackstageCredentials` | 인증된 주체의 출처. 주체에서 얻은 속성을 스팬에 더한다. |
| `request` | `Request` | 자격 증명을 추출할 HTTP 요청(주체 추출에만 쓰며 HTTP 속성 부여에는 쓰지 않는다). |

<a id="span-kinds"></a>

### 스팬 종류

| 종류 | 유스케이스 |
| --- | --- |
| `'internal'` | 기본값. 애플리케이션 내부 작업. 예: 처리 파이프라인, 예약 태스크. |
| `'server'` | 프로토콜 수준에서 들어오는 요청을 처리하는 핸들러(예: MCP `tools/call` 서버). |
| `'client'` | 나가는 호출. 보통은 HTTP / RPC 클라이언트 계층에서 자동 계측된다. |
| `'producer'` | 큐나 스트림으로 메시지를 보내는 작업. |
| `'consumer'` | 큐나 스트림에서 메시지를 받는 작업. |

Backstage 애플리케이션 수준 스팬은 대부분 `internal`이다. `kind`를 설정하지 않으면 OpenTelemetry 기본값이 적용된다.

## 콜백 안에서 속성과 상태 설정하기

콜백은 추가 속성이나 상태를 설정할 수 있는 스팬 객체를 받는다.

```ts
await tracing.startActiveSpan('refresh-entity', async span => {
  const entity = await fetchEntity(ref);
  span.setAttribute('catalog.entity.kind', entity.kind);

  if (entity.spec.deprecated) {
    span.setStatus({ code: 'error', message: 'entity is deprecated' });
  }
});
```

스팬 객체가 제공하는 메서드는 다음과 같다.

| 메서드 | 설명 |
| --- | --- |
| `setAttribute(key, value)` | 속성 하나를 설정한다. 값은 원시값이나 원시값 배열이다. |
| `setStatus({ code, message })` | 스팬 상태를 설정한다. `code`는 `'ok'`, `'error'`, `'unset'` 중 하나다. |

## 컨텍스트 전파

트레이싱 서비스는 `@opentelemetry/api`의 해당 네임스페이스를 그대로 반영한 두 하위 객체를 제공한다.

- 컨텍스트 관리용 `tracing.context`(`active`, `with`).
- 컨텍스트 전파용 `tracing.propagation`(`extract`, `getBaggage`, `getActiveBaggage`).

플러그인이 처리하는 요청이 호출자의 컨텍스트를 실행하는 작업에 자동으로 붙이지 않는 트랜스포트나 프레임워크를 거칠 수 있다(예: 메시지 큐 컨슈머에서 디스패치한 핸들러, Express 미들웨어 체인 밖에서 사용자 코드로 다시 들어오는 MCP streamable HTTP 트랜스포트 같은 서드파티 트랜스포트). 이럴 때는 들어온 요청의 헤더에서 트레이스 부모와 배기지(baggage)를 직접 추출하고, 그 컨텍스트를 활성화한 상태로 핸들러를 실행한다.

```ts
router.post('/', async (req, res) => {
  const ctx = tracing.propagation.extract(
    tracing.context.active(),
    req.headers,
  );
  await tracing.context.with(ctx, () =>
    transport.handleRequest(req, res, req.body),
  );
});
```

`propagation.extract`는 헤더 형태의 레코드(`Record<string, string | string[] | undefined>`)를 읽는다. 그래서 Express의 `req.headers`, Node.js `http.IncomingMessage`, 직렬화된 헤더를 담은 페이로드 필드 등 헤더 출처가 무엇이든 똑같이 동작한다.

콜백 안에서 만든 스팬은 `startActiveSpan`으로 만든 것까지 모두 전파된 트레이스의 자식이 되며, 전파된 배기지에 접근할 수 있다.

`propagation.extract`와 `context.active`가 반환하는 컨텍스트는 불투명한 핸들이다. 사용하는 쪽은 이를 API에 다시 넘기기만 하고 내부를 들여다보지 않는다.

## 배기지 읽기

현재 활성 컨텍스트에서 배기지 항목을 읽으려면 `propagation.getActiveBaggage()`를 쓴다. 호출자가 설정한 메타데이터를 스팬으로 전달할 때 유용하다. 예를 들어 호출자가 배기지로 전파한 요청 ID, 테넌트 식별자, 기능 플래그 컨텍스트가 있다. 배기지는 항목의 평면 목록으로 제공되므로, 순회하면서 필요한 키를 찾는다.

```ts
const baggage = tracing.propagation.getActiveBaggage();
for (const [key, entry] of baggage?.getAllEntries() ?? []) {
  if (key === 'app.tenant.id') {
    span.setAttribute('app.tenant.id', entry.value);
  }
}
```

특정 컨텍스트 핸들(예: `propagation.extract`가 반환한 것)을 이미 갖고 있고 그 컨텍스트를 먼저 활성화하지 않은 채 배기지를 읽으려면 `propagation.getBaggage(ctx)`를 쓴다.

반환된 객체가 제공하는 메서드는 다음과 같다.

| 메서드 | 설명 |
| --- | --- |
| `getAllEntries()` | 모든 항목을 `[key, { value }][]`로 반환한다. |

두 호출 모두 배기지가 없으면 `undefined`를 반환한다. 키 하나만 조회하는 기능은 일부러 제공하지 않는다. 배기지는 호출자 메타데이터를 스팬이나 메트릭으로 이어 주는 용도이지, 범용 키-값 저장소가 아니다.

## 주체 정보 보강

`credentials`나 `request` 중 하나를 넘기면 서비스는 주체에서 얻은 속성을 스팬에 더한다.

- `backstage.principal.type`은 주체가 있으면 항상 설정된다(`'user'`, `'service'`, `'none'`). Backstage 고유의 확장이다.
- `enduser.id`는 백엔드 수준에서 [`backend.tracing.capture.endUser`](#capturing-the-authenticated-end-user)를 켰을 때**만** 설정된다. 사용자 주체라면 사용자 엔티티 참조(예: `user:default/alice`)이고, 서비스 주체라면 서비스 subject(예: `external:my-service`)다.

`credentials`와 `request`를 둘 다 넘기면 `credentials`가 우선하며, 서비스는 요청에서 추출하지 않는다. `request`는 자격 증명 추출에만 쓰이며 다른 스팬 속성에는 영향을 주지 않는다.

```ts
async ({ credentials }) => {
  await tracing.startActiveSpan(
    'process-tool-call',
    { credentials },
    async span => {
      // ... 스팬에는 backstage.principal.type이 자동으로 붙고, (켠 경우)
      // 자격 증명의 주체와 일치하는 enduser.id도 붙는다 ...
    },
  );
};
```

<a id="capturing-the-authenticated-end-user"></a>

### 인증된 최종 사용자 기록하기

`backend.tracing.capture.endUser` 플래그는 트레이싱 서비스 스팬에 인증된 주체의 아이덴티티를 `enduser.id`로 포함할지 정한다. 기본값은 `false`이므로 기본적으로 아이덴티티를 내보내지 않는다.

```yaml title="app-config.yaml"
backend:
  tracing:
    capture:
      endUser: true # 기본값은 false
```

이 설정은 백엔드 전체에 적용되며, 이 서비스로 스팬을 만드는 모든 플러그인이 따른다.

## 플러그인별 트레이서 설정

각 플러그인은 `backstage-plugin-<pluginId>`라는 이름의 트레이서를 자동으로 받는다. 운영자는 코드를 바꾸지 않고 특정 플러그인의 OpenTelemetry 계측 범위를 재정의할 수 있다.

```yaml title="app-config.yaml"
backend:
  tracing:
    plugin:
      catalog:
        tracer:
          name: 'custom-catalog-tracer'
          version: '2.0.0'
          schemaUrl: 'https://example.com/schema'
```

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `name` | `string` | `backstage-plugin-<pluginId>` | OpenTelemetry 트레이서 이름 |
| `version` | `string` | — | 트레이서 버전 문자열 |
| `schemaUrl` | `string` | — | 트레이서 스키마 URL |

:::tip
대부분의 플러그인은 이런 설정이 전혀 필요 없다. 기본값만으로 설정 없이도 플러그인마다 스팬을 고유하게 구분하도록 설계되어 있다.
:::
