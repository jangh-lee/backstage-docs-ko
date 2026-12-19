---
title: 감사 이벤트
description: 쿠버네티스 클러스터와 리소스에 대한 접근 추적.
---

쿠버네티스 백엔드는 다양한 작업에 대해 감사 이벤트를 내보낸다. 이벤트는 `eventId`로 논리적으로 묶이며, `queryType`으로 작업 그룹 안에서 한 번 더 구분한다.

## 클러스터 이벤트

- **`cluster-fetch`**: 클러스터 정보를 조회한다.

  `queryType`으로 필터링한다.

  - **`list`**: 설정된 클러스터를 가져온다. (GET `/api/kubernetes/clusters`) — 기본(`low`) 심각도.
  - **`proxy`**: 쿠버네티스 API로 요청을 프록시한다. (`/api/kubernetes/proxy/*`)
    - `medium` 심각도로 기록된다.
    - 추가 메타데이터로 `clusterName`, `method`, `path`가 포함된다.

- **참고:** 기본적으로 `queryType: list`인 `cluster-fetch`나 `resource-fetch` 같은 "low" 심각도 감사 이벤트는 기록되지 않는다. 이 이벤트는 "debug" 수준에 매핑되는데, Backstage는 기본적으로 "info" 수준으로 로깅하기 때문이다. 이 이벤트를 보려면 `app-config.yaml`에서 `backend.auditor.severityLogLevelMappings.low: info`를 설정한다. 심각도 매핑에 관한 자세한 내용은 [감사 서비스 문서](https://backstage.io/docs/backend-system/core-services/auditor/#severity-levels-and-default-mappings)를 참고한다.

## 리소스 이벤트

- **`resource-fetch`**: 카탈로그 엔티티에 해당하는 쿠버네티스 리소스를 조회한다. 기본(`low`) 심각도.

  `queryType`으로 필터링한다.

  - **`workloads`**: 엔티티의 워크로드 오브젝트를 가져온다. (POST `/api/kubernetes/resources/workloads/query`)
  - **`custom`**: 엔티티의 사용자 정의 리소스를 가져온다. (POST `/api/kubernetes/resources/custom/query`)
  - **`services`**: 서비스별로 쿠버네티스 오브젝트를 가져온다. (POST `/api/kubernetes/services/:serviceId`) @deprecated

  조회 대상 카탈로그 엔티티는 `entityRef`로 필터링해 식별한다.
