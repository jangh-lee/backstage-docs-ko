---
title: Keycloak 조직 데이터
description: Keycloak의 조직 데이터를 Backstage로 수집한다
sidebar:
  label: 조직 데이터
---

Backstage 카탈로그가 사용자와 그룹 같은 조직 데이터를 Keycloak에서 직접
수집하도록 설정할 수 있다. 그 결과 Keycloak 렐름(realm)을 그대로 반영하는
[`User`](../../features/software-catalog/descriptor-format.md#kind-user) 및
[`Group`](../../features/software-catalog/descriptor-format.md#kind-group) `kind`
엔티티 계층이 만들어진다.

이 통합은 커뮤니티가 관리하는
[`@backstage-community/plugin-catalog-backend-module-keycloak`](https://github.com/backstage/community-plugins/tree/main/workspaces/keycloak/plugins/catalog-backend-module-keycloak)
플러그인이 제공한다.

Keycloak에서 사용자와 그룹을 수집하면 Keycloak 인증과 함께 쓰기 좋다. 가져온
User 엔티티를 로그인 리졸버가 로그인한 사용자와 매칭할 수 있기 때문이다. 설정
방법은
[Keycloak 인증 프로바이더](../../auth/keycloak/provider.md)
문서를 참고한다.

## 설치와 설정

Keycloak 클라이언트 권한, 스케줄 설정, 사용자·그룹 트랜스포머를 포함한 설정
방법은
[플러그인 문서](https://github.com/backstage/community-plugins/tree/main/workspaces/keycloak/plugins/catalog-backend-module-keycloak)를 참고한다.
