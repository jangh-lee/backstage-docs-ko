---
title: 감사 이벤트
description: 소프트웨어 카탈로그 접근을 추적하는 방법
---

카탈로그 백엔드는 여러 작업에서 감사 이벤트를 발생시킨다. 이벤트는 `eventId`로 논리적으로 묶이고, `subEventId`가 한 작업 그룹 안에서 이벤트를 더 세분한다.

## 엔티티 이벤트

- **`entity-fetch`**: 엔티티를 조회한다.
- **참고:** 기본적으로 `entity-fetch` 같은 심각도 "low" 감사 이벤트는 로그에 남지 않는다. 이 이벤트는 "debug" 레벨에 대응하는데 Backstage의 기본 로그 레벨은 "info"이기 때문이다. `entity-fetch` 이벤트를 보려면 `app-config.yaml`에 `backend.auditor.severityLogLevelMappings.low: info`를 설정한다. 심각도 매핑의 자세한 내용은 [감사 서비스 문서](https://backstage.io/docs/backend-system/core-services/auditor/#severity-levels-and-default-mappings)를 참고한다.

  `queryType`으로 필터링한다.

  - **`all`**: 모든 엔티티를 조회한다. (GET `/entities`)
  - **`by-id`**: UID로 엔티티 하나를 조회한다. (GET `/entities/by-uid/:uid`)
  - **`by-name`**: `kind`, 네임스페이스, 이름으로 엔티티 하나를 조회한다. (GET `/entities/by-name/:kind/:namespace/:name`)
  - **`by-query`**: 필터 쿼리로 엔티티 여러 개를 조회한다. (GET `/entities/by-query`)
  - **`by-refs`**: 엔티티 참조로 엔티티를 일괄 조회한다. (POST `/entities/by-refs`)
  - **`ancestry`**: 엔티티의 계보(ancestry)를 조회한다. (GET `/entities/by-name/:kind/:namespace/:name/ancestry`)

- **`entity-mutate`**: 엔티티를 변경한다.

  `actionType`으로 필터링한다.

  - **`delete`**: 엔티티 하나를 삭제한다. 참고: 영구 삭제가 아니므로 상위 로케이션이 카탈로그에 남아 있으면 엔티티가 복원된다. (DELETE `/entities/by-uid/:uid`)
  - **`refresh`**: 엔티티 갱신을 예약한다. (POST `/entities/refresh`)

- **`entity-validate`**: 엔티티를 검증한다. (POST `/entities/validate`)

- **`entity-facets`**: 엔티티 패싯을 조회한다. (GET `/entity-facets`)

## 로케이션 이벤트

- **`location-fetch`**: 로케이션을 조회한다.

  `actionType`으로 필터링한다.

  - **`all`**: 모든 로케이션을 조회한다. (GET `/locations`)
  - **`by-id`**: ID로 로케이션 하나를 조회한다. (GET `/locations/:id`)
  - **`by-entity`**: 엔티티 참조와 연결된 로케이션을 조회한다. (GET `/locations/by-entity`)

- **`location-mutate`**: 로케이션을 변경한다.

  - **`create`**: 새 로케이션을 만든다. (POST `/locations`)
  - **`delete`**: 로케이션과 연결된 엔티티를 삭제한다. (DELETE `/locations/:id`)

- **`location-analyze`**: 로케이션을 분석한다. (POST `/locations/analyze`)
