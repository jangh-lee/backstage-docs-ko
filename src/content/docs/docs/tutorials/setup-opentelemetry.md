---
title: OpenTelemetry 설정하기
description: Backstage에 OpenTelemetry 메트릭과 트레이스 익스포터를 설정하는 튜토리얼
---

Backstage는 [OpenTelemetry](https://opentelemetry.io/)로 컴포넌트를 계측해 트레이스와 메트릭을 보고한다.

이 튜토리얼은 Backstage 백엔드 패키지에 익스포터를 설정하는 방법을 보여 준다. 시연을 위해 Prometheus 익스포터를 쓰지만, 필요에 맞는 다른 익스포터로 바꿔 쓸 수 있다. 예를 들어 [OTLP 익스포터](https://opentelemetry.io/docs/instrumentation/js/exporters/)에 관한 글을 참고한다. 이 튜토리얼에는 JSON/HTTP 익스포터로 트레이스를 내보내는 방법도 포함되어 있으며, 대상으로는 Jaeger가 이상적이다. 이 역시 [OTLP 익스포터](https://opentelemetry.io/docs/instrumentation/js/exporters/) 문서에서 지원하는 도구를 확인해 필요에 맞게 바꿀 수 있다.

## 의존성 설치

OpenTelemetry Node SDK와 `auto-instrumentations-node` 패키지를 사용한다.

카탈로그 같은 Backstage 패키지는 OpenTelemetry API를 사용해 사용자 정의 트레이스와 메트릭을 보낸다.
`auto-instrumentations-node`는 Express 같은 라이브러리에서 호출되는 코드의 스팬(span)을 자동으로 만든다.
`@opentelemetry/api`를 백엔드에 직접 추가하면 SDK와 Backstage 패키지가 SDK가 지원하는 하나의 API 버전을 공유하게 된다.

```bash
yarn --cwd packages/backend add \
    @opentelemetry/api \
    @opentelemetry/sdk-node \
    @opentelemetry/auto-instrumentations-node \
    @opentelemetry/exporter-prometheus \
    @opentelemetry/exporter-trace-otlp-http
```

## 설정

`packages/backend/src` 폴더에 `instrumentation.js` 파일을 만든다.

```js title="in packages/backend/src/instrumentation.js"
// 워커 스레드 때문에 두 번 이상 실행되지 않도록 방지
const { isMainThread } = require('node:worker_threads');

if (isMainThread) {
  const { NodeSDK } = require('@opentelemetry/sdk-node');
  const {
    getNodeAutoInstrumentations,
  } = require('@opentelemetry/auto-instrumentations-node');
  const { PrometheusExporter } = require('@opentelemetry/exporter-prometheus');
  const {
    OTLPTraceExporter,
  } = require('@opentelemetry/exporter-trace-otlp-http');

  // 모든 네트워크 인터페이스의 9464 포트, /metrics 경로로 메트릭을 내보낸다
  const prometheusExporter = new PrometheusExporter({ host: '0.0.0.0' });
  // 트레이스를 localhost:4318/v1/traces로 전송한다
  const otlpTraceExporter = new OTLPTraceExporter({
    // Jaeger의 기본 트레이스 엔드포인트 URL
    url: 'http://localhost:4318/v1/traces',
  });
  const sdk = new NodeSDK({
    metricReaders: [prometheusExporter],
    traceExporter: otlpTraceExporter,
    instrumentations: [getNodeAutoInstrumentations()],
  });

  sdk.start();
}
```

Prometheus 익스포터는 기본적으로 `localhost`에서만 연결을 받는다. 그러면 다른 컨테이너나 다른 호스트에서 실행 중인 Prometheus 서버가 메트릭을 수집(scrape)할 수 없다. 그래서 예제에서는 `host`를 `0.0.0.0`으로 설정했다. 메트릭에 로컬 머신에서만 접근하게 하려면 `host` 옵션을 생략한다.

`getNodeAutoInstrumentations()`에 들어 있는 계측을 모두 쓸 필요는 없을 가능성이 높다. [문서](https://www.npmjs.com/package/@opentelemetry/auto-instrumentations-node)를 확인해 알맞게 조정한다.

### 뷰

OpenTelemetry의 기본 히스토그램 버킷은 밀리초 단위지만, 카탈로그 처리에서 만드는 히스토그램은 초 단위로 메트릭을 내보낸다. 필요에 맞게 이를 조정할 수 있다. 다음과 같이 [뷰(Views) 기능](https://opentelemetry.io/docs/concepts/signals/metrics/#views)을 쓰면 된다.

이 예제는 `@opentelemetry/sdk-metrics` 패키지의 `AggregationType`을 사용하므로, 이 패키지를 백엔드에 추가해야 한다.

```bash
yarn --cwd packages/backend add @opentelemetry/sdk-metrics
```

```js
const { AggregationType } = require('@opentelemetry/sdk-metrics');

const prometheus = new PrometheusExporter({ host: '0.0.0.0' });
const sdk = new NodeSDK({
  metricReaders: [prometheus],
  views: [
    {
      instrumentName: 'catalog.test',
      aggregation: {
        type: AggregationType.EXPLICIT_BUCKET_HISTOGRAM,
        options: {
          boundaries: [0.01, 0.1, 0.5, 1, 5, 10, 25, 50, 100, 500, 1000],
        },
      },
    },
  ],
});
```

위 설정은 모든 히스토그램 버킷이 같은 설정을 쓰게 한다. 더 구체적으로 지정하려면 다음과 같이 한다.

```js
const prometheus = new PrometheusExporter({ host: '0.0.0.0' });
const sdk = new NodeSDK({
  metricReaders: [prometheus],
  views: [
    {
      instrumentName: 'catalog.test',
      aggregation: {
        type: AggregationType.EXPLICIT_BUCKET_HISTOGRAM,
        options: {
          boundaries: [
            0, 0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 30, 60, 120, 300, 1000,
          ],
        },
      },
    },
  ],
});
```

## 로컬 개발 환경 설정

NodeSDK와 자동 계측은 어떤 라이브러리를 가져오기(import) **전에** 설정해야 한다.
그래서 애플리케이션을 시작할 때 Node.js의
[`--require`](https://nodejs.org/api/cli.html#-r---require-module) 플래그를 사용한다.

로컬 개발에서는 `packages/backend/package.json`에 필요한 플래그를 추가하면 된다.

```json title="packages/backend/package.json"
"scripts": {
  "start": "backstage-cli package start --require ./src/instrumentation.js",
  ...
```

이제 `yarn start`로 평소처럼 Backstage 인스턴스를 시작하면 <http://localhost:9464/metrics>에서 메트릭을 볼 수 있다.

### 문제 해결

메트릭이나 트레이스가 동작하지 않는다면 OpenTelemetry가 제공하는 진단 도구를 활용할 수 있다.

`sdk.start()` 호출 전에 다음 코드를 추가한다.

```js
const { diag, DiagConsoleLogger, DiagLogLevel } = require('@opentelemetry/api');

diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.DEBUG);
```

이렇게 하면 OpenTelemetry 디버그 로그가 추가된다. 이 로그를 보면 무언가 기대한 대로 동작하지 않는 이유를 더 잘 파악할 수 있다.

로그 양이 많으므로 프로덕션에는 적용하지 않기를 권장한다.

## 프로덕션 환경 설정

`.dockerignore`에 다음 줄을 추가한다.

```text
!packages/backend/src/instrumentation.js
```

권장하는 `.dockerignore` 설정을 따르고 있다면, 이 줄이 있어야 Docker 빌드가 계측 파일을 무시하지 않는다.

`Dockerfile`에서 `instrumentation.js` 파일을 작업 디렉터리 루트로 복사한다.

```dockerfile
COPY --chown=${NOT_ROOT_USER}:${NOT_ROOT_USER} packages/backend/src/instrumentation.js ./
```

그런 다음 이 파일을 가리키는 `--require` 플래그를 CMD 배열에 추가한다.

```dockerfile
// highlight-remove-next-line
CMD ["node", "packages/backend", "--config", "app-config.yaml"]
// highlight-add-next-line
CMD ["node", "--require", "./instrumentation.js", "packages/backend", "--config", "app-config.yaml"]
```

OpenTelemetry 기능을 비활성화하거나 설정해야 한다면 조정할 수 있는 [환경 변수](https://opentelemetry.io/docs/specs/otel/configuration/sdk-environment-variables/)가 많이 있다.

### 사용 가능한 메트릭

다음 메트릭을 사용할 수 있다.

- `catalog_entities_count`: 카탈로그에 있는 전체 엔티티 수
- `catalog_registered_locations_count`: 카탈로그에 등록된 전체 로케이션 수
- `catalog_relations_count`: 엔티티 간 전체 관계 수
- `catalog.processed.entities.count`: 처리된 엔티티 수
- `catalog.processing.duration`: 전체 처리 흐름을 실행하는 데 걸린 시간
- `catalog.processors.duration`: 카탈로그 프로세서를 실행하는 데 걸린 시간
- `catalog.processing.queue.delay`: 처리 대상으로 예약된 시점부터 실제로 처리를 시작하기까지의 지연 시간
- `catalog.stitched.entities.count`: 스티칭된 엔티티 수
- `catalog.stitching.duration`: 전체 스티칭 흐름을 실행하는 데 걸린 시간
- `catalog.stitching.queue.length`: 현재 스티칭 큐에 있는 엔티티 수
- `catalog.stitching.queue.delay`: 스티칭 대상으로 예약된 시점부터 실제로 스티칭을 시작하기까지의 지연 시간
- `scaffolder.task.count`: 태스크 실행 횟수
- `scaffolder.task.duration`: 태스크 실행 시간
- `scaffolder.step.count`: 단계 실행 횟수
- `scaffolder.step.duration`: 단계 실행 시간
- `backend_tasks.task.runs.count`: 태스크가 실행된 전체 횟수. `result` 레이블은 실행이 시작될 때 `started`, 끝날 때 `completed`, `failed`, `aborted` 중 하나다. `aborted`는 취소나 종료로 실행이 중단되었다는 뜻이다
- `backend_tasks.task.runs.duration`: 태스크 실행 시간의 히스토그램
- `backend_tasks.task.runs.started`: 각 태스크(`taskId` 레이블)가 마지막으로 시작된 Unix epoch 시간(초)을 기록하는 게이지
- `backend_tasks.task.runs.completed`: 각 태스크(`taskId` 레이블)가 마지막으로 완료된 Unix epoch 시간(초)을 기록하는 게이지

## 참고 자료

- [OpenTelemetry Node.js 시작하기](https://opentelemetry.io/docs/instrumentation/js/getting-started/nodejs/)
- [OpenTelemetry NodeSDK API](https://open-telemetry.github.io/opentelemetry-js/classes/_opentelemetry_sdk_node.NodeSDK.html)
