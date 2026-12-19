---
title: 스케줄러 서비스
description: 스케줄러(Scheduler) 서비스 문서
sidebar:
  label: 스케줄러
---

플러그인을 작성하다 보면 일정에 따라 무언가를 실행하거나, 백엔드 플러그인이 실행되는 인스턴스들에 분산되는 크론 잡 같은 작업이 필요할 때가 있다. 이를 위해 플러그인별 범위를 갖는 태스크 스케줄러를 제공한다. 이 스케줄러로 태스크를 만들고 실행을 조율할 수 있다.

## 서비스 사용하기

다음 예제는 `example` 백엔드에서 스케줄러 서비스를 받아, 인스턴스 전반에서 정해진 간격으로 실행되는 예약 태스크를 등록하는 방법을 보여 준다.

```ts
import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';

createBackendPlugin({
  pluginId: 'example',
  register(env) {
    env.registerInit({
      deps: {
        scheduler: coreServices.scheduler,
      },
      async init({ scheduler }) {
        await scheduler.scheduleTask({
          frequency: { minutes: 10 },
          timeout: { seconds: 30 },
          id: 'ping-google',
          fn: async () => {
            await fetch('http://google.com/ping');
          },
        });
      },
    });
  },
});
```

## REST API

스케줄러는 각 플러그인의 기본 URL 위에 REST API를 노출한다. 이 API로 해당 플러그인의 모든 태스크의 현재 상태를 조회하고 바꿀 수 있다.

### `GET <pluginBaseURL>/.backstage/scheduler/v1/tasks`

해당 플러그인이 시작할 때 등록한 모든 태스크와 각 태스크의 현재 상태를 나열한다.

예를 들어 카탈로그 플러그인의 모든 예약 태스크를 나열하려면 다음과 같이 한다.

```sh
curl 'https://<instance-name>/api/catalog/.backstage/scheduler/v1/tasks'
```

Backstage 데모 인스턴스에서 직접 해 볼 수 있다.

```sh
curl 'https://demo.backstage.io/api/catalog/.backstage/scheduler/v1/tasks'
```

응답 형태는 다음과 같다.

```json
{
  "tasks": [
    {
      "taskId": "InternalOpenApiDocumentationProvider:refresh",
      "pluginId": "catalog",
      "scope": "global",
      "settings": {
        "version": 2,
        "cadence": "PT10S",
        "initialDelayDuration": "PT10S",
        "timeoutAfterDuration": "PT1M"
      },
      "taskState": {
        "status": "idle",
        "startsAt": "2025-04-11T20:35:13.418+02:00",
        "lastRunEndedAt": "2025-04-11T20:35:03.453+02:00"
      },
      "workerState": {
        "status": "initial-wait"
      }
    }
  ]
}
```

각 태스크의 속성은 다음과 같다.

| 필드 | 형식 | 설명 |
| --- | --- | --- |
| `taskId` | 문자열 | 태스크의 고유 ID(플러그인 단위) |
| `pluginId` | 문자열 | 태스크가 예약된 플러그인 |
| `scope` | 문자열 | `local`(각 워커 노드에서 실행되며 겹칠 수 있다. `setInterval`과 비슷하다) 또는 `global`(한 번에 한 워커 노드에서만 겹침 없이 실행된다) |
| `settings` | 객체 | 태스크를 예약할 때 넘긴 초기 설정을 직렬화한 형태. 완전히 고정된 잘 알려진 필드는 `version`뿐이며, 나머지는 쓰는 버전에 따라 다르다 |
| `settings.version` | 문자열 | 설정 객체 형식의 내부 식별자. 이 객체의 형식은 버전마다 완전히 바뀔 수 있다. 이 문서는 버전 2를 기준으로 설명한다 |
| `settings.cadence` | 문자열; ISO 기간 | 태스크 실행 주기. 문자열 `manual`(수동으로 트리거할 때만 실행), 문자 P로 시작하는 ISO 기간 문자열, `cron` 형식 문자열 중 하나 |
| `settings.initialDelayDuration` | 문자열; ISO 기간 | 서비스가 안정될 시간을 주려고 서비스 시작 시 워커가 작업을 찾기 전에 기다리는 시간. ISO 기간 문자열(설정한 경우) |
| `settings.timeoutAfterDuration` | 문자열; ISO 기간 | 태스크가 시작된 뒤 얼마가 지나면 타임아웃으로 보고 재시도 대상으로 삼는지 |
| `taskState` | 객체 | 태스크의 현재 상태(자세한 내용은 아래 참고) |
| `workerState` | 객체 | 태스크를 맡은 워커의 상태 |

`taskState` 형태는 태스크가 지금 실행 중인지에 따라 다르다. 실행 중일 때는 다음과 같다.

| 필드 | 형식 | 선택 여부 | 설명 |
| --- | --- | --- | --- |
| `taskState.status` | 문자열 | | `running` |
| `taskState.startedAt` | 문자열; ISO 타임스탬프 | | 현재 태스크 실행이 시작된 시각 |
| `taskState.timesOutAt` | 문자열; ISO 타임스탬프 | | 현재 태스크 실행이 그 전에 끝나지 않으면 타임아웃되는 시각 |
| `taskState.lastRunError` | 문자열; JSON으로 직렬화한 오류 | 선택 | 태스크를 마지막으로 실행할 때 오류가 발생했다면 이 필드에 담긴다 |
| `taskState.lastRunEndedAt` | 문자열; ISO 타임스탬프 | 선택 | 태스크의 마지막 실행이 끝난 시각 |

태스크가 유휴 상태일 때는 다음과 같다.

| 필드 | 형식 | 선택 여부 | 설명 |
| --- | --- | --- | --- |
| `taskState.status` | 문자열 | | `idle` |
| `taskState.startsAt` | 문자열; ISO 타임스탬프 | 선택 | 다음 실행이 예약된 시각. 태스크가 수동 예약을 쓰면 설정되지 않는다 |
| `taskState.lastRunError` | 문자열; JSON으로 직렬화한 오류 | 선택 | 태스크를 마지막으로 실행할 때 오류가 발생했다면 이 필드에 담긴다 |
| `taskState.lastRunEndedAt` | 문자열; ISO 타임스탬프 | 선택 | 태스크의 마지막 실행이 끝난 시각 |

`workerState` 형태는 다음과 같다.

| 필드 | 설명 |
| --- | --- |
| `workerState.status` | 태스크를 맡은 워커의 상태. `initial-wait`(서비스 시작 직후), `running`(태스크가 지금 실행 중), `idle`(태스크가 지금 실행 중이 아님) 중 하나 |

### `POST <pluginBaseURL>/.backstage/scheduler/v1/tasks/<taskId>/trigger`

다음 예약 시간대를 기다리지 않고 지정한 태스크 ID를 즉시 실행하도록
예약한다.

예를 들어 특정 카탈로그 태스크를 트리거하려면 다음과 같이 한다.

```bash
curl -X POST "https://<instance-name>/api/catalog/.backstage/scheduler/v1/tasks/InternalOpenApiDocumentationProvider:refresh/trigger"
```

실제로 동작하는 예는 다음과 같다.

```bash
curl -X POST "https://demo.backstage.io/api/catalog/.backstage/scheduler/v1/tasks/InternalOpenApiDocumentationProvider:refresh/trigger"
```

워커가 태스크 실행 시점이 됐음을 알아채고 실제로 가져가기까지 약간의 지연이
더 있을 수 있다. 보통 1초가 안 걸리지만 달라질 수 있다.

요청에는 본문이 없다.

응답은 다음과 같다.

- 성공하면 `200 OK`
- 이 플러그인에 그런 태스크가 등록되어 있지 않으면 `404 Not Found`
- 태스크가 이미 실행 중이면 `409 Conflict`

### `POST <pluginBaseURL>/.backstage/scheduler/v1/tasks/<taskId>/cancel`

지정한 태스크 ID의 실행 중인 태스크를 취소한다.

`<taskId>`는 URL에서 하나의 경로 세그먼트로 남도록 URL 인코딩해야 한다
(예: JavaScript의 `encodeURIComponent`나 표준 퍼센트 인코딩을
쓴다).

예를 들어 특정 카탈로그 태스크를 취소하려면 다음과 같이 한다.

```bash
curl -X POST "https://<instance-name>/api/catalog/.backstage/scheduler/v1/tasks/InternalOpenApiDocumentationProvider%3Arefresh/cancel"
```

실제로 동작하는 예는 다음과 같다.

```bash
curl -X POST "https://demo.backstage.io/api/catalog/.backstage/scheduler/v1/tasks/InternalOpenApiDocumentationProvider%3Arefresh/cancel"
```

워커가 태스크가 취소됐음을 알아채기까지 약간의 지연이 더 있을 수 있다.
최대 몇 초가 걸릴 수 있다. 또한 넘겨받은 중단 시그널에 제대로 반응하는 것은
태스크 구현의 몫이다.

스케줄러는 태스크가 취소되거나, 타임아웃을 넘기거나, 백엔드가 종료될 때
태스크에 넘긴 시그널을 중단시킨다. 이때 태스크는 작업을 멈추는 것이 좋다.
예를 들어 단계 사이에 `signal.throwIfAborted()`를 호출하면 된다. 시그널이
중단된 뒤 태스크가 던지는 오류는 중단된 이유에 따라 다르게 보고된다.

- 취소나 종료 뒤에는 실행을 실패로 보지 않으며, 오류는 debug 레벨로만
  기록한다. 취소된 실행은 `Task was cancelled` 오류로 기록된다.
- 타임아웃 뒤에는 태스크가 정상적으로 반환하더라도 실행을 항상 실패로 본다.
  경고를 기록하고, 타임아웃을 해당 실행의 오류로 기록한다.

요청에는 본문이 없다.

응답은 다음과 같다.

- 성공하면 `200 OK`
- 이 플러그인에 그런 태스크가 등록되어 있지 않으면 `404 Not Found`
- 태스크가 실행 중이 아니면 `409 Conflict`

## 테스트

`@backstage/backend-test-utils` 패키지는 `mockServices.scheduler`를 제공한다. 이는 테스트에서 쓸 수 있는 스케줄러 서비스의 목(mock) 구현이다. `startTestBackend`는 기본으로 이 목 구현을 쓰며, 수동 실행이나 초기 지연으로 설정되지 않은 등록 태스크는 시작할 때 바로 실행한다.

테스트에서 더 세밀하게 제어하려면 전용 인스턴스를 쓸 수 있다.

```ts
it('should trigger a task', async () => {
  const scheduler = mockServices.scheduler();

  const { server } = await startTestBackend({
    features: [scheduler.factory()],
  });

  await scheduler.triggerTask('some-task-id');

  // 다음으로 플러그인 상태가 그에 맞게 바뀌었는지 확인한다
  // 예: API를 호출하거나 데이터베이스 상태를 확인한다
});
```
