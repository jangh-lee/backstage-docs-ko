---
title: 감사 이벤트
description: 스캐폴더 접근을 추적한다.
---

스캐폴더(Scaffolder) 백엔드는 여러 작업에 대해 감사 이벤트를 내보낸다. 이벤트는 `eventId`로 논리적으로 묶이며, 필요하면 `subEventId`로 더 구분한다.

<a id="template-events"></a>

## 템플릿 이벤트

- **`template-parameter-schema`**: 템플릿 파라미터 스키마를 조회한다. (GET `/v2/templates/:namespace/:kind/:name/parameter-schema`)

<a id="action-events"></a>

## 액션 이벤트

- **`action-fetch`**: 설치된 액션을 조회한다. (GET `/v2/actions`)

<a id="task-events"></a>

## 태스크 이벤트

- **`task`**: 스캐폴더 태스크 관련 작업.

  `actionType`으로 필터링한다.

  - **`create`**: 새 태스크를 만든다. (POST `/v2/tasks`)
  - **`list`**: 모든 태스크의 세부 정보를 가져온다. (GET `/v2/tasks`)
  - **`get`**: 특정 태스크의 세부 정보를 가져온다. (GET `/v2/tasks/:taskId`)
  - **`cancel`**: 실행 중인 태스크를 취소한다. (POST `/v2/tasks/:taskId/cancel`)
  - **`retry`**: 실패한 태스크를 다시 시도한다. (POST `/v2/tasks/:taskId/retry`)
  - **`stream`**: 태스크 로그 스트림을 조회한다. (GET `/v2/tasks/:taskId/eventstream`)
  - **`events`**: 태스크 로그 스냅샷을 조회한다. (GET `/v2/tasks/:taskId/events`)
  - **`dry-run`**: 드라이 런(dry run) 태스크를 만든다. (POST `/v2/dry-run`) 드라이 런과 관련된 이벤트의 감사 로그에는 모두 `meta.isDryLog` 플래그가 `true`로 설정된다.
  - **`stale-cancel`**: 오래된 태스크를 자동으로 취소한다.
  - **`execute`**: 실제 스캐폴더 태스크 실행의 시작과 완료를 추적한다. 이 이벤트는 드라이 런 중에는 발생하지 않는다.
