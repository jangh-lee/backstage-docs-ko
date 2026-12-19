---
title: 메트릭 서비스 (alpha)
description: 메트릭(Metrics) 서비스 문서
---

메트릭 서비스는 Backstage 백엔드 플러그인에서 애플리케이션 수준 메트릭을 내보내는 통합 인터페이스를 제공한다. [OpenTelemetry](https://opentelemetry.io/) Meter API를 감싸고, OpenTelemetry [계측 범위(Instrumentation Scope)](https://opentelemetry.io/docs/concepts/instrumentation-scope/)로 플러그인마다 메트릭의 범위를 자동으로 지정한다. 그래서 텔레메트리 백엔드는 각 메트릭을 어느 플러그인이 만들었는지 식별할 수 있다.

:::note
이 서비스는 현재 **alpha** 단계이며 `@backstage/backend-plugin-api/alpha`에서 가져온다. 향후 릴리스에서 API가 바뀔 수 있다.
:::

## OpenTelemetry 설정하기

메트릭 서비스는 OpenTelemetry SDK 자체를 설정하지 **않는다**. Backstage 백엔드를 시작하기 전에 익스포터, 리소스 속성, 뷰를 포함한 OpenTelemetry Node SDK 초기화를 직접 해야 한다. 자세한 내용은 [튜토리얼](../../tutorials/setup-opentelemetry.md)을 따른다.

## OpenTelemetry 자동 계측과의 관계

메트릭 서비스는 자동 계측을 대체하지 않고 **보완한다**. 자동 계측은 HTTP 요청 수와 처리 시간 같은 인프라 수준 신호를 자동으로 수집한다. 메트릭 서비스는 처리된 엔티티, 완료된 태스크, 활성 세션처럼 플러그인만 제공할 수 있는 **애플리케이션 수준 메트릭**을 위한 것이다.

```ts
// 자동 계측이 자동으로 제공하는 것:
//   http.server.request.duration{method="GET", route="/catalog/entities"}

// MetricsService로 직접 제공하는 것:
const processed = metrics.createCounter('entities.processed.total', {
  description: 'Total entities processed during refresh',
});
processed.add(entities.length, { operation: 'refresh' });
```

## 서비스 사용하기

메트릭 서비스는 alpha API이므로 서비스 참조를 `coreServices`가 아니라 `@backstage/backend-plugin-api/alpha`에서 가져온다.

```ts
import { createBackendPlugin } from '@backstage/backend-plugin-api';
import { metricsServiceRef } from '@backstage/backend-plugin-api/alpha';

createBackendPlugin({
  pluginId: 'todos',
  register(env) {
    env.registerInit({
      deps: {
        metrics: metricsServiceRef,
      },
      async init({ metrics }) {
        const todoCount = metrics.createCounter('todos.total', {
          description: 'Total number of todos',
        });

        // 나중에 todo를 추가할 때:
        todoCount.add(1, { 'todo.category': 'personal' });
      },
    });
  },
});
```

## 계측기 유형

이 서비스는 OpenTelemetry 명세에 맞춰 동기 계측기(instrument)와 관찰 가능(observable, 비동기) 계측기를 모두 제공한다.

### 동기 계측기

동기 계측기는 측정이 일어나는 곳에서 바로 쓴다.

| 메서드                | 설명                                    | 사용 예                        |
| --------------------- | --------------------------------------- | ------------------------------ |
| `createCounter`       | 단조 증가하는 합계(음수가 아닌 증가분)  | 전체 요청 수, 처리된 엔티티 수 |
| `createUpDownCounter` | 증가하거나 감소할 수 있는 합계          | 활성 커넥션, 큐 깊이           |
| `createHistogram`     | 값의 분포(예: 처리 시간, 크기)          | 요청 지연 시간, 페이로드 크기  |
| `createGauge`         | 특정 시점의 값                          | CPU 사용량, 메모리 사용률      |

```ts
const counter = metrics.createCounter('todos.completed.total', {
  description: 'Total todos completed',
});
counter.add(1, { 'todo.status': 'completed' });

const histogram = metrics.createHistogram('todo.duration', {
  description: 'Time spent processing a todo',
  unit: 'seconds',
  advice: { explicitBucketBoundaries: [0.01, 0.05, 0.1, 0.5, 1, 5] },
});
histogram.record(durationInSeconds, {
  'todo.category': 'personal',
  'todo.status': 'completed',
});

const upDown = metrics.createUpDownCounter('todos.in_flight', {
  description: 'Number of todos currently in flight',
});
upDown.add(1);
// ... 나중에
upDown.add(-1);
```

### 관찰 가능 계측기

관찰 가능 계측기는 메트릭을 수집할 때 호출되는 콜백을 쓴다. 계산 비용이 크거나 데이터베이스 같은 외부 소스에서 오는 메트릭에 유용하다.

| 메서드                          | 설명                                       | 사용 예                           |
| ------------------------------- | ------------------------------------------ | --------------------------------- |
| `createObservableCounter`       | 단조 증가하는 합계. 콜백으로 보고한다      | 외부 API에서 수집한 전체 항목 수  |
| `createObservableUpDownCounter` | 늘거나 줄 수 있는 합계. 콜백으로 보고한다  | 커넥션 풀 크기                    |
| `createObservableGauge`         | 특정 시점의 값. 콜백으로 보고한다          | 행 수, 캐시 적중률                |

```ts
const entityCount = metrics.createObservableGauge('catalog.entities.count', {
  description: 'Total amount of entities in the catalog',
});

entityCount.addCallback(async gauge => {
  const results = await getEntityCountsByKind();
  for (const { kind, count } of results) {
    gauge.observe(count, { kind });
  }
});
```

## 메트릭 옵션

모든 `create*` 메서드는 선택 사항인 `MetricOptions` 오브젝트를 받는다.

| 속성          | 유형     | 설명                                                        |
| ------------- | -------- | ----------------------------------------------------------- |
| `description` | `string` | 사람이 읽을 수 있는 메트릭 설명                             |
| `unit`        | `string` | 측정 단위(예: `'seconds'`, `'{entity}'`, `'bytes'`)         |
| `advice`      | `object` | 집계 힌트. 히스토그램의 `explicitBucketBoundaries` 등       |

## 타입 안전한 속성

메트릭 계측기는 `add`, `record`, `observe`에 넘기는 속성을 제한하는 제네릭 타입 파라미터를 받는다.

```ts
interface TodoAttributes {
  'todo.category': string;
  'todo.status': 'completed' | 'in_progress' | 'blocked';
}

const completed = metrics.createCounter<TodoAttributes>(
  'todos.completed.total',
  { description: 'Total todos completed' },
);

// 타입 안전한 속성이 강제된다
completed.add(1, { 'todo.category': 'personal', 'todo.status': 'completed' });
```

## 고급 설정

이 서비스는 `app-config.yaml`의 `backend.metrics.plugin.<pluginId>.meter` 아래에서 선택적 설정을 읽는다. 운영자는 이 설정으로 코드를 바꾸지 않고 특정 플러그인의 OpenTelemetry 계측 범위를 재정의할 수 있다.

:::tip
각 플러그인은 `backstage-plugin-<pluginId>`라는 이름의 미터(meter)를 자동으로 받는다. 보통은 따로 설정할 필요가 없다.
:::

```yaml
backend:
  metrics:
    plugin:
      catalog:
        meter:
          name: 'custom-catalog-meter'
          version: '2.0.0'
          schemaUrl: 'https://example.com/schema'
```

| 속성        | 유형     | 기본값                        | 설명                       |
| ----------- | -------- | ----------------------------- | -------------------------- |
| `name`      | `string` | `backstage-plugin-<pluginId>` | OpenTelemetry 미터 이름    |
| `version`   | `string` | —                             | 미터 버전 문자열           |
| `schemaUrl` | `string` | —                             | 미터 스키마 URL            |
