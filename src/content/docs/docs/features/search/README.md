---
title: Backstage 검색
slug: docs/features/search
description: Backstage 검색으로 Backstage 생태계에서 찾고 있는 정보를 정확히 찾을 수 있다.
sidebar:
  label: 개요
---

## 무엇인가?

Backstage 검색으로 Backstage 생태계에서 찾고 있는 정보를 정확히 찾을 수 있다.

## 기능

- 원하는 검색 엔진을 직접 가져와 쓸 수 있는 검색.
- 콜레이터(collator)를 만들어 플러그인과 다른 소스의 콘텐츠를 쉽게 인덱싱하도록 확장할 수 있는 검색.
- 조합 가능한 검색 페이지 경험을 만들 수 있는 검색.
- 검색 결과마다 모양과 느낌을 바꿀 수 있는 검색.

더 자세한 [아키텍처](./architecture.md)와 [기술 스택](./architecture.md#tech-stack)을 참고한다.

## 프로젝트 로드맵

현재 계획은 없다. 커뮤니티가 주도하는 아이디어와 이니셔티브는 [`search` 레이블이 붙은 Backstage 이슈](https://github.com/backstage/backstage/issues?q=is%3Aopen+is%3Aissue+label%3Asearch)에서
확인한다.

## 지원 현황

다음 절에서는 현재 Backstage 검색이 지원하는 플러그인과 검색 엔진을 보여 준다.

<a id="plugins-integrated-with-backstage-search"></a>

### Backstage 검색과 통합된 플러그인

| 플러그인                                                                                                                                                                        | 지원 상태 |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| 소프트웨어 카탈로그                                                                                                                                                              | ✅             |
| [TechDocs](./how-to-guides.md#how-to-customize-fields-in-the-software-catalog-or-techdocs-index)                                                                              | ✅             |
| [Stack Overflow](https://github.com/backstage/backstage/blob/master/plugins/search-backend-module-stack-overflow-collator/README.md#index-stack-overflow-questions-to-search) | ✅             |

### 검색 엔진

검색 엔진을 어떻게 사용하는지 개요는 [Backstage 검색 아키텍처](architecture.md)를
참고한다.

| 검색 엔진                                                               | 지원 상태 |
| ---------------------------------------------------------------------------- | -------------- |
| [Elasticsearch/OpenSearch](./search-engines.md#elasticsearch-and-opensearch) | ✅             |
| [Lunr](./search-engines.md#lunr)                                             | ✅             |
| [Postgres](./search-engines.md#postgres)                                     | 커뮤니티 ✅   |

더 많은 플러그인 통합과 검색 엔진 지원을 이야기하고 싶다면 [연락한다](#get-involved).

<a id="get-involved"></a>

## 참여하기

질문이나 피드백이 있거나 검색 기능 발전을 돕고 싶다면
[Discord 채팅방](https://github.com/backstage/backstage#community)의 **#search** 채널로
연락한다.
