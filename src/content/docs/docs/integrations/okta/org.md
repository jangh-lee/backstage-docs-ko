---
title: Okta 조직 데이터
description: Okta의 조직 데이터를 Backstage로 수집한다
sidebar:
  label: 조직 데이터
---

Backstage 카탈로그가 사용자와 그룹 같은 조직 데이터를 Okta에서 직접
수집하도록 설정할 수 있다. 그 결과 Okta 조직을 그대로 반영하는
[`User`](../../features/software-catalog/descriptor-format.md#kind-user) 및
[`Group`](../../features/software-catalog/descriptor-format.md#kind-group) `kind`
엔티티 계층이 만들어진다.

이 통합은 커뮤니티가 관리하는
[`@roadiehq/catalog-backend-module-okta`](https://github.com/RoadieHQ/roadie-backstage-plugins/tree/main/plugins/backend/catalog-backend-module-okta)
플러그인이 제공하며, [Roadie](https://roadie.io/)가 소유하고 관리한다.

## 설치와 설정

인증 방식(API 토큰과 OAuth 2.0), 사용자·그룹 필터링, 사용자 정의 이름 지정
전략, 엔티티 트랜스포머를 포함한 설정 방법은
[Roadie가 관리하는 플러그인 문서](https://github.com/RoadieHQ/roadie-backstage-plugins/tree/main/plugins/backend/catalog-backend-module-okta)를 참고한다.
