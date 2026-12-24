---
title: 카탈로그 엔티티 사이의 잘 알려진 관계
description: 의미가 정해진 잘 알려진 관계 목록. 카탈로그 엔티티에 붙일 수 있고 플러그인이 필요에 따라 사용한다.
sidebar:
  label: 잘 알려진 관계
---

이 절에서는 의미가 정해진 잘 알려진
[엔티티 관계 유형](descriptor-format.md#common-to-all-kinds-relations)을 나열한다.
이 관계는 카탈로그 엔티티에 붙일 수 있고 플러그인이 필요에 따라 사용한다.

관계 집합을 확장하려면 [모델 확장하기](extending-the-model.md)를 참고한다.

<a id="relations"></a>

## 관계

현재 활발히 쓰이는 것으로 알려진 관계 목록이다(전체 목록은 아니다).

각 관계에는 _source_(암묵적으로 관계를 가진 엔티티), _target_(source가 관계를 맺는
엔티티), 그리고 source가 target과 어떤 관계인지 알려 주는 <em>type</em>이 있다. 관계에는
방향이 있다. 보통 관계 유형은 쌍을 이루며, 반대편 엔티티는 반대 방향으로 반대 관계를
가진다(예: `A`를 조회하면 `A.ownedBy.B`가 보이고, `B`를 조회하면 `B.ownerOf.A`가
보인다).

<a id="ownedby-and-ownerof"></a>

### `ownedBy`와 `ownerOf`

소유 관계다. 소유자는 보통 조직 엔티티([User](descriptor-format.md#kind-user) 또는
[Group](descriptor-format.md#kind-group))이고, 다른 쪽 엔티티는 무엇이든 될 수 있다.

Backstage에서 엔티티의 소유자는 그 엔티티를 최종적으로 책임지며, 개발하고 유지보수할
권한과 능력이 있는 단 하나의 엔티티(보통 팀)다. 문제가 생기거나 기능을 요청할 때 소유자가
연락 창구가 된다. 이 관계의 주된 목적은 Backstage에서 표시하는 것이다. 그래서 카탈로그
엔티티를 보는 사람이 이 엔티티가 누구의 것인지 이해할 수 있다. 예를 들어 런타임
시스템에서 인가를 부여하는 것 같은 자동화 프로세스에 쓰면 안 된다. 엔티티를 함께
개발하거나 다루는 다른 사람이 있을 수 있지만, 최종 소유자는 항상 하나다.

이 관계는 보통 소유되는 엔티티에 `spec.owner`가 있으면 그 값을 바탕으로 생성된다.

<a id="providesapi-and-apiprovidedby"></a>

### `providesApi`와 `apiProvidedBy`

[API](descriptor-format.md#kind-api) 엔티티와의 관계로, 보통
[Component](descriptor-format.md#kind-component)에서 맺는다.

이 관계는 컴포넌트가 API를 노출한다는 것을 나타낸다. 즉 그 API를 소비할 수 있는 호출
가능한 엔드포인트를 컴포넌트가 호스팅한다는 뜻이다.

이 관계는 보통 해당 컴포넌트나 시스템의 `spec.providesApis`를 바탕으로 생성된다.

<a id="consumesapi-and-apiconsumedby"></a>

### `consumesApi`와 `apiConsumedBy`

[API](descriptor-format.md#kind-api) 엔티티와의 관계로, 보통
[Component](descriptor-format.md#kind-component)에서 맺는다.

이 관계는 컴포넌트가 API를 소비한다는 것을 나타낸다. 즉 컴포넌트가 그 API의
엔드포인트에 의존한다는 뜻이다.

이 관계는 보통 해당 컴포넌트나 시스템의 `spec.consumesApis`를 바탕으로 생성된다.

<a id="dependson-and-dependencyof"></a>

### `dependsOn`과 `dependencyOf`

다른 엔티티에 대한 의존성을 나타내는 관계다.

이 관계는 어떤 엔티티가 동작하려면 다른 엔티티가 필요하다는 것을 일반적으로 표현한다.
예를 들어 웹 사이트 컴포넌트가 빌드에 라이브러리 컴포넌트를 필요로 한다거나, 서비스
컴포넌트가 영구 저장소 리소스를 쓴다는 것을 표현할 수 있다.

이 관계는 보통 해당 컴포넌트나 리소스의 `spec.dependsOn`을 바탕으로 생성된다.

<a id="parentof-and-childof"></a>

### `parentOf`와 `childOf`

트리를 만드는 부모/자식 관계다. 예를 들어 [그룹](descriptor-format.md#kind-group)
사이의 조직 구조를 나타내는 데 쓴다.

이 관계는 보통 `spec.parent`나 `spec.children`, 또는 둘 다를 바탕으로 한다.

<a id="memberof-and-hasmember"></a>

### `memberOf`와 `hasMember`

구성원 관계로, 보통 [그룹](descriptor-format.md#kind-group)에 속한
[사용자](descriptor-format.md#kind-user)에 쓴다.

이 관계는 보통 `spec.memberOf`를 바탕으로 한다.

<a id="partof-and-haspart"></a>

### `partOf`와 `hasPart`

[Domain](descriptor-format.md#kind-domain),
[System](descriptor-format.md#kind-system),
[Component](descriptor-format.md#kind-component) 엔티티와의 관계로, 보통
[Component](descriptor-format.md#kind-component),
[API](descriptor-format.md#kind-api),
[System](descriptor-format.md#kind-system),
[Domain](descriptor-format.md#kind-domain)에서 맺는다.

이 관계는 컴포넌트가 더 큰 컴포넌트에 속한다는 것, 컴포넌트나 API나 리소스가 시스템에
속한다는 것, 시스템이 도메인 아래에 묶인다는 것, 또는 도메인이 더 큰 도메인에 속한다는
것을 나타낸다.

이 관계는 보통 `spec.system`이나 `spec.domain`을 바탕으로 한다.
