---
title: 잘 알려진 액션
description: 액션 레지스트리에 포함된 잘 알려진 액션 목록.
---

이 절에서는 [액션 레지스트리](../backend-system/core-services/actions-registry.md)에 등록된 잘 알려진 [액션](../backend-system/core-services/actions.md)을 나열한다.

## 액션

액션 레지스트리에 포함된 것으로 알려진 액션 목록이다(전체 목록은 아니다). 항목 형식은 "`action-name` (액션 제목): 짧은 액션 설명"이다.

### Auth

- `auth.who-am-i` (Who Am I): 현재 인증된 사용자의 카탈로그 엔티티와 사용자 정보를 반환한다. 이 액션은 사용자 자격 증명이 필요하며 서비스 자격 증명이나 인증되지 않은 자격 증명으로는 사용할 수 없다.

### Catalog

- `catalog.get-catalog-entity` (Get Catalog Entity): 소프트웨어 카탈로그에서 엔티티 하나를 가져온다.
- `catalog.query-catalog-entities` (Query Catalog Entities): 조건자(predicate) 필터를 사용해 Backstage 소프트웨어 카탈로그에서 엔티티를 조회한다.
- `catalog.register-entity` (Register entity in the Catalog): 원격 `catalog-info.yaml` 파일을 가리키는 Location 엔티티를 만들어 Backstage 카탈로그에 엔티티를 하나 이상 등록한다.
- `catalog.unregister-entity` (Unregister entity from the Catalog): Location 엔티티와 그 엔티티가 소유한 모든 엔티티를 Backstage 카탈로그에서 등록 해제한다.
- `catalog.validate-entity` (Validate Catalog Entity): 소프트웨어 카탈로그에서 사용할 `catalog-info.yaml` 파일 내용을 검증하는 데 쓸 수 있다.
- `catalog.get-catalog-model-description` (Get a Catalog Model Description): 등록된 모든 엔티티 `kind`와 그 JSON 스키마, 어노테이션, 레이블, 태그, 관계를 포함해 현재 카탈로그 모델을 마크다운 형식으로 설명해 반환한다. 선택 인자로 `catalog.query-catalog-entities`와 같은 문법의 `query` 조건자를 받으며, 이를 이용해 설명 범위를 특정 `kind`, 관계, 어노테이션, 레이블, 태그로 좁힌다.

### Notifications

- `notifications.get-notifications` (Get Notifications): 현재 인증된 사용자의 알림을 가져온다. 기본적으로 읽지 않은 알림만 반환한다. 읽음 상태(`unread`, `read`, `saved`, `all`), 심각도, 토픽, 자유 텍스트 검색, 생성 날짜로 필터링할 수 있다. `offset`과 `limit`으로 페이지네이션을 지원한다.

### Kubernetes

- `kubernetes.get-kubernetes-clusters` (Get Kubernetes Clusters): 이 Backstage 인스턴스에 등록된 모든 쿠버네티스 클러스터를 이름, 선택적 표시 제목, 선택적 대시보드 URL과 함께 나열한다.
- `kubernetes.get-kubernetes-resources-for-entity` (Get Kubernetes Resources for Entity): 등록된 모든 클러스터에서 카탈로그 엔티티와 연결된 실시간 쿠버네티스 리소스(파드, 디플로이먼트, 서비스 등)를 가져온다. `name`, 선택적 `kind`(기본값 `Component`), 선택적 `namespace`(기본값 `default`)를 받는다. 엔티티에는 `backstage.io/kubernetes-id` 또는 `backstage.io/kubernetes-label-selector` 어노테이션이 있어야 한다.

### Scaffolder

- `scaffolder.dry-run-template` (Dry Run Scaffolder Template): 스캐폴더 템플릿을 드라이 런(dry run)해 변경 없이 검증한다. 성공하면 실행 로그를, 검증에 실패하면 오류를 반환한다.
- `scaffolder.list-scaffolder-actions` (List Scaffolder Actions): 설치된 모든 스캐폴더 액션을 나열한다.
- `scaffolder.list-scaffolder-tasks` (List Scaffolder Tasks): 생성된 스캐폴더 태스크를 나열한다.
- `scaffolder.execute-template` (Execute Scaffolder Template): 템플릿 참조와 입력 파라미터 값으로 스캐폴더 템플릿을 실행한다.
- `scaffolder.get-scaffolder-task-logs` (Get Scaffolder Task Logs): 지정한 스캐폴더 태스크의 로그를 가져온다.

### Search

- `search.query` (Query Search Engine): 모든 문서 유형 또는 선택한 문서 유형에 걸쳐 Backstage 검색 엔진에서 문서를 조회한다.

### TechDocs

- `techdocs.get-techdocs-metadata` (Get TechDocs Metadata): 특정 TechDocs 사이트의 메타데이터를 가져온다. 사이트 이름, 설명, 내비게이션 구조, 페이지를 포함한다.
