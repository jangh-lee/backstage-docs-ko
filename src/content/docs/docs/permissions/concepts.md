---
title: 개념
description: 권한 프레임워크의 주요 개념 목록
---

<a id="permission"></a>

### 권한

사용자가 Backstage 안에서 수행하는 모든 동작은 권한으로 나타낼 수 있다. [소프트웨어 템플릿](../references/glossary.md#software-templates) 실행처럼 복잡한 동작은 흐름 전반에서 여러 권한에 대한 [인가](../references/glossary.md#authorization)가 필요할 수 있다. 권한은 고유한 이름으로 식별하며, 해당 동작을 설명하는 속성 집합을 선택적으로 포함한다. [플러그인](../references/glossary.md#plugin)은 자신이 적용하는 권한을 정의하고 노출할 책임이 있으며, 권한 프레임워크의 제한을 적용할 책임도 있다.

<a id="policy"></a>

### 정책

사용자 [권한](../references/glossary.md#permission-permission-plugin)은 사용자가 정의한 중앙 권한 정책이 인가한다. 큰 틀에서 정책은 Backstage 사용자와 권한을 받아 허용 또는 거부 결정을 반환하는 함수이다. 정책은 코드로 표현하므로, 프레임워크가 역할 기반 접근 제어(RBAC)나 속성 기반 접근 제어(ABAC) 같은 특정 [인가](../references/glossary.md#authorization) 모델에 묶이지 않는다.

<a id="policy-decision-versus-enforcement"></a>

### 정책 결정과 적용의 구분

인가 시스템의 중요한 책임은 두 가지다. 사용자가 어떤 일을 할 수 있는지 결정하는 것, 그리고 그 결정을 적용하는 것이다. Backstage 권한 프레임워크에서는 정책이 결정을 맡고, 플러그인(주로 백엔드)이 그 결정을 적용한다.

<a id="resources-and-rules"></a>

### 리소스와 규칙

많은 경우 권한은 사용자가 다른 오브젝트와 상호작용하는 일을 나타낸다. 이 오브젝트에는 정책 작성자가 더 세밀한 접근 권한을 정의하는 데 쓸 수 있는 정보가 있을 가능성이 크다. 권한 프레임워크는 이를 위해 [리소스](../references/glossary.md#resource-permission-plugin)와 [규칙](../references/glossary.md#rule-permission-plugin)이라는 두 가지 추상화를 도입한다. 예를 들어 카탈로그 플러그인은 카탈로그 엔티티를 위한 리소스와, 엔티티에 특정 어노테이션이 있는지 확인하는 규칙을 정의한다.

<a id="conditional-decisions"></a>

### 조건부 결정

[규칙](../references/glossary.md#rule-permission-plugin)은 결정에 쓰기 전에 추가 데이터가 필요하다. [규칙](../references/glossary.md#rule-permission-plugin)을 관련 정보에 바인딩하면 [조건](../references/glossary.md#condition-permission-plugin)이 된다. 조건부 결정은 [권한 프레임워크](#permission)가 평가를 해당 [리소스](../references/glossary.md#resource-permission-plugin)를 소유한 [플러그인](../references/glossary.md#plugin)에 위임하도록 알린다. 조건부 결정이 나온 권한 요청은 제공된 조건이 모두 참으로 평가되면 허용된다.

좋은 예가 카탈로그 플러그인의 "has annotation" 규칙이다. 이 규칙은 엔티티에서 어떤 어노테이션을 찾아야 하는지 알아야 한다. 이 경우 권한 프레임워크는 카탈로그 플러그인의 요청에 조건부 결정으로 응답한다. 그러면 카탈로그 플러그인은 "has annotations" 조건에 맞는 엔티티를 올바르게 필터링해야 한다. 이런 조건부 동작은 정책과 리소스 스키마의 결합을 피하게 해 주고, 플러그인이 복잡한 규칙을 효율적으로 평가할 수 있게 한다. 예를 들어 플러그인은 오브젝트를 메모리에 불러와 필터링하는 대신 조건부 결정을 데이터베이스 쿼리로 변환할 수 있다.
