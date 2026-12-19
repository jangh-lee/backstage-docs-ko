---
title: 카탈로그 그래프 만들기
---

## 개요

Backstage의 소프트웨어 카탈로그는 존재할 수 있는 모든 것을 빠짐없이 모은 목록이 아니라, 엔티티와 엔티티 사이의 관계로 사람이 머릿속에 그리는 모델을 담으려는 것이다. 핵심은 이런 엔티티를 중심으로 기능과 화면을 붙이는 데 있다. 카탈로그의 범위를 알맞게 잡으려면 카탈로그가 끝나고 바깥 세계가 시작되는 "경계"를 정하는 일이 중요하다.
Backstage 소프트웨어 카탈로그는 소프트웨어 컴포넌트와 서비스를 정리하고 찾는 중앙 허브 역할을 한다. 이런 개념을 높은 수준에서 한눈에 보여 주는 데는 뛰어나지만, 컴포넌트와 서비스 사이의 동적인 관계를 실시간으로 추적하는 데는 알맞지 않을 수 있다. 실시간 화면이 필요하면 [어노테이션](https://backstage.io/docs/features/software-catalog/well-known-annotations)으로 그래프의 노드에 적절한 도구를 연결하고, 배포 정보와 그 밖의 실시간 데이터를 보여 주는 사용자 정의 프론트엔드 [플러그인](https://backstage.io/docs/plugins/create-a-plugin)을 개발하면 된다.
Backstage 소프트웨어 카탈로그를 최종 신뢰 원천(source of truth)으로 여기지 않아야 한다는 점도 짚어 둘 만하다. 그보다는 REST API로 카탈로그 UI와 다른 Backstage 플러그인에 정보를 전달하는 캐시 장치로 쓰는 것이 좋다. Backstage의 YAML 파일을 수정할 때는 GitOps 방식을 권장한다. 리포지터리의 YAML 파일을 기본 신뢰 원천으로 삼고, 스캐폴더(Scaffolder)로 UI에서 변경하면 바뀐 내용을 담은 풀 리퀘스트가 리포지터리에 생성되게 한다.

### 카탈로그 그래프를 이루는 디스크립터 구성 요소

[**엔티티:**](https://backstage.io/docs/features/software-catalog/system-model) 엔티티는 그래프에서 하나의 독립된 대상, 개념, 사물을 나타내는 노드다. 노드는 그래프 데이터베이스의 기본 구성 단위이며 엔티티와 그 속성을 나타내는 데 쓰인다.

![엔티티 엔벌로프와 그 apiVersion, kind, metadata, spec 필드를 나타낸 다이어그램](../../assets/software-catalog/entity.drawio.svg)

[**`kind`:**](https://backstage.io/docs/features/software-catalog/descriptor-format#contents) 관련 엔티티를 묶는 넓은 범주다. `kind`는 "service", "database", "team"처럼 엔티티를 높은 수준에서 분류하는 데 쓰인다. 카탈로그에서 엔티티를 필터링하는 수단이 되거나, 관리 중인 엔티티의 종류를 한눈에 보여 주는 데 자주 쓰인다.

[**관계:**](https://backstage.io/docs/features/software-catalog/descriptor-format#common-to-all-kinds-relations) 카탈로그에 있는 서로 다른 엔티티 사이의 연결이다. 관계는 의존성이나 소유권처럼 엔티티 사이의 관계를 표현한다. 도입 조직은 관계를 활용해 사용자가 카탈로그를 탐색하고 엔티티 사이의 관계를 이해하도록 도울 수 있다.

[**스펙:**](https://backstage.io/docs/features/software-catalog/descriptor-format#spec-varies) 명세, 즉 "스펙"은 Backstage 카탈로그에 있는 엔티티의 데이터 구조를 정하는 스키마다. 엔티티의 속성, 관계, 데이터 유형, 제약 조건을 정의해 데이터의 일관성과 정확성을 보장하고, 컴포넌트와 플러그인이 데이터를 쉽게 공유하고 사용할 수 있게 한다. 스펙은 엔티티를 만들거나 확장할 때 유용하며 데이터의 재사용성과 상호 운용성을 높여 준다. spec 섹션은 완전히 사용자 정의할 수 있으며, 사용자는 이 정보를 렌더링하는 컴포넌트와 플러그인을 직접 만들 수 있다.

[**유형:**](https://backstage.io/docs/features/software-catalog/system-model#type) 하나의 `kind` 안에서 엔티티를 분류하는 더 구체적인 범주다. 유형은 "frontend-service"나 "backend-service"처럼 엔티티를 더 세밀하게 분류한다. 엔티티에 대한 추가 맥락과 정보를 제공하고, 사용자가 더 큰 시스템 안에서 엔티티의 역할과 기능을 이해하도록 돕는 데 자주 쓰인다.

[**어노테이션:**](https://backstage.io/docs/features/software-catalog/well-known-annotations) 카탈로그의 엔티티에 붙일 수 있는 키-값 쌍이다. 보통 엔티티에 추가 정보나 메타데이터를 더하는 데 쓰인다. 자동화 도구나 스크립트가 쓰는 정보를 제공하거나, 엔티티를 다루는 사람에게 더 많은 맥락을 주거나, 플러그인이 외부 세계를 참조하게 하는 데 자주 쓰인다.

## 기본으로 지원하는 유스케이스

카탈로그는 [디스크립터](https://backstage.io/docs/features/software-catalog/descriptor-format)를 노드로, [관계](https://backstage.io/docs/features/software-catalog/descriptor-format#common-to-all-kinds-relations)를 에지로 삼아 그래프를 만든다. 기본으로 다음 유스케이스를 지원한다.

- 소유권 추적
- 인벤토리
- 검색
- 라이프사이클 추적
- 실시간 정보 소스 추적
- 의존성 매핑
- API 노출

## 자산 추적

권장하는 방법은 사용자가 직접 관리할 수 있는 catalog-info 파일에 정보를 표현하는 것이다. 리포지터리 내용을 바탕으로 자동 분류하는 것도 도움이 되지만, 처음 파일을 만들 때만 쓰고 이후에는 사람이 직접 관리하게 하기를 권장한다. 자동화는 때때로 실패할 수 있고, 이 메타데이터는 정확하고 믿을 수 있어야 하기 때문이다. 요컨대 이 메타데이터의 무결성을 지키려면 사람이 관리해야 한다.

### 잘 알려진 추적 가능 자산

**컴포넌트**

- 서비스
- 웹사이트
- 라이브러리
- 데이터 파이프라인
- 머신러닝 모델
- 서드파티 소프트웨어 컴포넌트: 서드파티 catalog-info 파일을 모두 모아 둘 별도 리포지터리를 두기를 권장한다.
- Jira 설치본
- Pagerduty

**리소스**

- 물리 리소스: 서버처럼 수명이 긴 리소스에 더 유용할 것이다.
- 클라우드 인프라 서비스

**소유권 - 사용자 - 그룹 기준**

- 사업부
- 팀
- 제품 영역

**이름 짓기 전략:**

- Ldap: 내부 ldap 사용자 이름을 엔티티 이름으로 쓴다. 예: owner: user:my-user 또는 user: my-team-name.

**소유권 전략:**

**팀 기반 소유권:** 시스템의 소유권 개념은 팀 중심이다. 따라서 "owner" 필드는 정해진 규칙에 따라 스쿼드의 LDAP 이름을 참조해야 한다. 개인에게 소유권이 돌아가는 경우가 있을 수 있지만, 이런 예외는 문제를 일으킬 수 있다. 이럴 때는 웹 인터페이스로 사용자에게 알림을 보내 이것이 바로잡아야 할 예외임을 알릴 수 있다. 이 체계를 지키려면 모델의 모든 엔티티에 지정된 소유자가 있어야 하며, 가능하면 LDAP 계층 안의 유효한 팀이어야 한다.

**기능 소유권:** 제품 안의 특정 기능의 소유권과 기능 사이의 관계를 추적하려면 두 가지 방법이 있다. "feature" 같은 새 컴포넌트 [유형](https://backstage.io/docs/features/software-catalog/system-model/#type)을 도입하거나, 아예 새 [`kind`](https://backstage.io/docs/features/software-catalog/descriptor-format/#contents)를 만드는 것이다. 다만 덜 복잡하고 위험이 적으므로 앞의 방법, 즉 "feature" 같은 새 유형을 도입하는 쪽을 권장한다.

**LDAP이 조직 구조를 반영하지 않는 경우:** Workday 같은 시스템이 신뢰 원천이고 LDAP은 사용자 속성에만 쓴다면, 여러 시스템 위에 계층을 하나 두어 Backstage뿐 아니라 조직 전체가 조회할 수 있는 통합 API를 만드는 것이 좋다.

**API**

- OpenApi
- AsyncApi
- graphQL
- gRPC

API에는 네트워크로 연결된 서비스나 라이브러리를 나열할 수 있으며, 시스템 사이의 경계를 이루는 API를 파악할 때 특히 유용하다. 염두에 둘 사항이 몇 가지 있다.

**API 버전:** API의 메이저 버전은 서로 다른 API로 다룰 수 있으며, 버전마다 별도 엔티티 인스턴스를 만들 수 있다(예: metadata.name: my-api-v1, metadata.name: my-api-v2). 하지만 마이너나 패치 수준의 차이에는 이 방법을 권장하지 않는다.

**세부 수준:** 너무 세밀하게 나누는 것은 권장하지 않는다. 지금 형태의 카탈로그는 그런 수준을 표현하기에 좋은 플랫폼이 아닐 수 있다.

**API 사이의 관계:** API를 노출하는 서비스 컴포넌트가 있을 때, 다른 API를 사용하는 주체는 API가 아니라 컴포넌트라는 개념이다.

**프론트엔드용 백엔드(BFF) API:** 프론트엔드 서비스와 백엔드 서비스를 별도 컴포넌트로 만들고, 프론트엔드 컴포넌트의 유형은 "website", 백엔드 컴포넌트의 유형은 "service"로 하기를 제안한다. BFF API는 특정 UI에 맞춘 것이라 다른 쪽에서 쓰지 않으므로 카탈로그에 넣을 필요가 없기 때문이다.

**API 레지스트리:** 조직 안의 모든 API를 살펴보는 것은 API 레지스트리의 전형적인 유스케이스다.

## 참고 모델

**C4 모델:** 영감을 얻으려면 소프트웨어 아키텍처를 시각화하는 패턴을 정의한 [C4 모델](https://c4model.com/)을 살펴볼 수 있다.
