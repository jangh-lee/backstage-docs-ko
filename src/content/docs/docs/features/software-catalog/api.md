---
title: API
slug: docs/features/software-catalog/software-catalog-api
description: 소프트웨어 카탈로그 API
---

소프트웨어 카탈로그 백엔드에는 외부 시스템이 활용할 수 있는 JSON 기반 REST API가
있다. 이 페이지는 그 형태와 기능을 설명한다. 이 API의 OpenAPI 스펙은
[여기](https://github.com/backstage/backstage/blob/master/plugins/catalog-backend/src/schema/openapi.yaml)에서 볼 수 있다.
OpenAPI 엔드포인트를 시각화하고 브라우저에서 직접 호출해 볼 수 있는 UI는 [여기](https://www.postman.com/backstage-io/workspace/catalog-api/overview)에 있다.

## 개요

API는 몇 가지 기능 그룹으로 나뉜다. 그룹마다 아래에 별도 절이 있다.

> **참고:** 이 페이지는 API에서 가장 많이 쓰는 일부만 설명하며, 아직 작성 중이다.

이 글의 URL 경로는 모두 카탈로그 설치 위치를 가리키는 기본 URL 뒤에 붙는다고
가정한다. 예를 들어 아래 절에 나온 경로가 `/entities`이고 로컬 개발 중 카탈로그가
`http://localhost:7007/api/catalog`에 있다면 전체 URL은
`http://localhost:7007/api/catalog/entities`가 된다. 실제 URL은 조직마다, 특히
프로덕션에서는 다를 수 있지만 보통 앱 설정의 `backend.baseUrl` 끝에
`/api/catalog`를 붙인 값이다.

엔드포인트의 일부 또는 전부가 `Bearer` 토큰을 담은 `Authorization` 헤더를 받거나
요구할 수 있다. 이 토큰은
[`identity API`](https://backstage.io/api/stable/variables/_backstage_core-plugin-api.index.identityApiRef.html)가
반환하는 Backstage 토큰이어야 한다.

## 엔티티

엔티티를 직접 읽는 엔드포인트다. 여기서 노출하는 것은 최종 엔티티다. 즉 처음
수집한 원시 엔티티 데이터가 아니라 모든 처리와 스티칭(stitching) 과정을 거친
결과물이다. 이 과정과 차이는 [엔티티의 일생](./life-of-an-entity.md)에서 자세히
설명한다.

### 관계 응답 형식

카탈로그 API 응답은 관계 대상을 `targetRef` 필드로 나타낸다. 사용 중단(deprecated)된
`target` 오브젝트와 `catalog.enableRelationsCompatibility` 설정은 제거되었다.
외부 카탈로그 API 소비자가 `relation.target`을 읽는다면 `relation.targetRef`를
쓰도록 고친다. `targetRef` 값은 완전한 [엔티티 참조](references.md)다.

엔티티의 `relations` 배열은 관계 `type`으로 먼저 정렬하고 그다음 `targetRef`로
정렬한다. 문자열은 UTF-16 코드 단위로 비교한다. 이 순서는 데이터베이스나 그
콜레이션에 좌우되지 않으므로, 예를 들어 대문자가 소문자보다 앞에 온다.
클라이언트는 다른 순서에 의존하면 안 된다.

### `GET /entities/by-query`

엔티티를 조회한다. 아래 절에서 설명하는 다음 쿼리 파라미터를 지원한다.

- [`filter`](#filtering): 전체 엔티티 중 일부만 고른다
- [`fields`](#field-selection): 각 엔티티의 전체 데이터 구조 중 일부만
  고른다
- `limit`: 반환할 엔티티 수를 제한한다(기본값 20)
- [`orderField`](#ordering): 엔티티 순서를 정한다
- [`fullTextFilter`](#full-text-filtering): 텍스트로 엔티티를 필터링한다
- [`cursor`](#pagination): 다음 또는 이전 엔티티 묶음을 가져온다

반환 형식은 다음과 같은 JSON이다.

```json
{
  "items": [{ "kind": "Component", "metadata": { "name": "foo" } }],
  "totalItems": 4,
  "pageInfo": {
    "nextCursor": "a-cursor",
    "prevCursor": "another-cursor"
  }
}
```

<a id="filtering"></a>

#### 필터링

각 엔티티와 비교할 필터 세트를 하나 이상 넘길 수 있다. 필터 세트 하나는 여러
조건으로 이루어지며, 모든 조건이 맞아야 참이 된다(조건 사이는 사실상 AND다).
엔티티가 결과에 들어가려면 필터 세트 중 하나 이상이 참이어야 한다(필터 세트
사이는 사실상 OR다).

예:

```text
/entities/by-query?filter=kind=user,metadata.namespace=default&filter=kind=group,spec.type

  Return entities that match

    Filter set 1:
      Condition 1: kind = user
                   AND
      Condition 2: metadata.namespace = default

    OR

    Filter set 2:
      Condition 1: kind = group
                   AND
      Condition 2: spec.type exists
```

각 조건은 `<key>` 형식이거나 `<key>=<value>` 형식이다. 첫 번째 형식은 특정 키가
(값과 상관없이) 있는지 확인하고, 두 번째 형식은 키가 있고 특정 값을 갖는지
확인한다. 모든 검사는 항상 대소문자를 _구분하지 않는다_.

어느 경우든 키는 엔티티 데이터 안의 단순화한 JSON 경로다. 경로의 각 부분은
오브젝트의 키이며, 탐색은 배열 안으로도 내려간다. 특수한 형식이 두 가지 있다.

- 단순 값 유형(문자열 등)인 배열 항목은 키가 그 항목의 문자열이고 값이 문자열
  `true`인 키-값 쌍으로 매칭된다
- 관계는 `relations.<type>=<targetRef>` 형식으로 매칭할 수 있다

개념을 보여 주는 단순한 예를 보자.

```json
{
  "a": {
    "b": ["c", { "d": 1 }],
    "e": 7
  }
}
```

이 데이터는 다음 조건 중 어느 것과도 매칭된다.

- `a`
- `a.b`
- `a.b.c`
- `a.b.c=true`
- `a.b.d`
- `a.b.d=1`
- `a.e`
- `a.e=7`

실제로 쓸 만한 예를 몇 가지 더 보자.

- 모든 고아 엔티티(orphan) 반환:

  `/entities/by-query?filter=metadata.annotations.backstage.io/orphan=true`

- 모든 사용자와 그룹 반환:

  `/entities/by-query?filter=kind=user&filter=kind=group`

- 모든 서비스 컴포넌트 반환:

  `/entities/by-query?filter=kind=component,spec.type=service`

- `java` 태그가 붙은 모든 엔티티 반환:

  `/entities/by-query?filter=metadata.tags.java`

- `ops` 그룹의 멤버인 모든 사용자 반환(그룹의 완전한
  [참조](references.md)를 쓴다는 점에 유의한다):

  `/entities/by-query?filter=kind=user,relations.memberof=group:default/ops`

<a id="full-text-filtering"></a>

#### 전체 텍스트 필터링

`fullTextFilterTerm` 쿼리 파라미터로 엔티티 필드 전반에서 텍스트를 검색할 수 있다.
엔티티 YAML 필드 값에서 대소문자를 구분하지 않는 부분 문자열 매칭을 한다.
검색은 `_`와 `%`를 리터럴 문자로 취급한다. 예를 들어 `payments_api`는
`payments_api_v2`와 매칭되지만 `payments-api`와는 매칭되지 않는다.

기본적으로 `fullTextFilterFields` 파라미터를 지정하지 않으면 현재 정렬 필드
(`orderField`)를 대상으로 검색하고, 정렬 필드가 없으면 `metadata.uid`를 대상으로
검색한다. 따라서 필드를 명시하지 않으면 기대한 필드에서 매칭되지 않을 수 있다.

검색할 필드를 정하려면 `fullTextFilterFields` 쿼리 파라미터에 엔티티 필드 경로를
쉼표로 구분해 넘긴다.

쿼리 파라미터:

- `fullTextFilterTerm` - 검색할 텍스트(대소문자 구분 없음, 부분 문자열 매칭)
- `fullTextFilterFields` - 검색 대상 엔티티 필드 경로를 쉼표로 구분한 목록
  (예: `metadata.name,metadata.title`)

예:

```text
/entities/by-query?fullTextFilterTerm=my-service&fullTextFilterFields=metadata.name,metadata.title

  Return entities whose metadata.name OR metadata.title contains "my-service"
```

실제로 쓸 만한 예를 몇 가지 더 보자.

- 이름으로 컴포넌트 검색:

  `/entities/by-query?filter=kind=component&fullTextFilterTerm=payment&fullTextFilterFields=metadata.name`

- 이름과 제목 모두에서 검색:

  `/entities/by-query?filter=kind=system&fullTextFilterTerm=platform&fullTextFilterFields=metadata.name,metadata.title`

- 다른 필터와 함께 사용(예: 특정 그룹이 소유한 엔티티):

  `/entities/by-query?filter=kind=component,relations.ownedBy=group:default/my-team&fullTextFilterTerm=api&fullTextFilterFields=metadata.name`

:::note

전체 텍스트 필터링과 커서 기반 페이지네이션은 함께 쓸 수 없다. `cursor`를 넘기면
`fullTextFilterTerm`과 `fullTextFilterFields`는 무시된다. 커서에 첫 요청의 원래
필터 파라미터가 이미 담겨 있기 때문이다.

:::

<a id="field-selection"></a>

#### 필드 선택

기본적으로 엔티티 전체를 반환하지만, `fields` 쿼리 파라미터로 엔티티 데이터 중
남길 부분을 고를 수 있다. 그러면 응답이 작아져 더 빨리 전송되고, 카탈로그가 더
효율적인 쿼리를 수행할 수도 있다.

쿼리 파라미터 값은 위와 같은 단순화한 JSON 경로를 쉼표로 구분한 목록이다. 각
경로는 출력에 남기려는 값의 키나 하위 트리 루트의 키에 해당한다. 나머지는
잘려 나간다. 예를 들어 `?fields=metadata.name,metadata.annotations,spec`을
지정하면 각 엔티티의 `metadata`에서 `name`과 `annotations` 필드만 남기고(키가
최대 두 개인 오브젝트가 된다), `spec`은 통째로 그대로 두며, `relations` 같은
다른 루트는 모두 잘라 낸다.

실제로 쓸 만한 예를 몇 가지 더 보자.

- 각 엔티티의 완전한 참조를 만들 수 있을 만큼만 데이터 반환:

  `/entities/by-query?fields=kind,metadata.namespace,metadata.name`

<a id="ordering"></a>

#### 정렬

기본적으로 엔티티는 내부 `uid` 순으로 반환된다. `orderField` 쿼리 파라미터로 이
순서를 바꿀 수 있다.

예를 들어 이름순으로 엔티티를 반환하려면 다음과 같이 한다.

`/entities/by-query?orderField=metadata.name,asc`

각 파라미터 뒤에는 사전순 오름차순이면 `asc`, 사전순 내림차순(역순)이면
`desc`를 붙일 수 있다.

> **참고:** `orderField`를 여러 번 넘길 수는 있지만, 현재 `/entities/by-query`
> 엔드포인트는 **첫 번째** 값만 적용한다. 추가 `orderField` 값은 무시된다(백엔드가
> 경고를 로그로 남긴다). 여러 필드 정렬은
> [backstage#17560](https://github.com/backstage/backstage/issues/17560)에서
> 추적하고 있다. 지금 당장 여러 필드 정렬이 필요하다면 여러 `order` 파라미터를
> 따르는 레거시 `GET /entities` 엔드포인트를 사용한다.

<a id="pagination"></a>

#### 페이지네이션

`cursor` 쿼리 파라미터를 넘겨 엔티티 집합을 커서 기반으로 페이지네이션할 수 있다.
`cursor` 값은 응답의 `pageInfo` 속성 아래에 반환된다.

```json
  "pageInfo": {
    "nextCursor": "a-cursor",
    "prevCursor": "another-cursor"
  }
```

`nextCursor`가 있으면 이를 써서 다음 엔티티 묶음을 가져올 수 있다. 같은 방식으로
`prevCursor`가 있으면 이전 엔티티 묶음을 가져올 수 있다.

- [`filter`](#filtering): 전체 엔티티 중 일부만 고른다
- [`fields`](#field-selection): 각 엔티티의 전체 데이터 구조 중 일부만
  고른다
- `limit`: 반환할 엔티티 수를 제한한다(기본값 20)
- [`orderField`](#ordering): 엔티티 순서를 정한다
- `fullTextFilter`
  **참고**: [`filter`, `orderField`, `fullTextFilter`]와 `cursor`는 함께 쓸 수 없다.
  즉 `cursor`를 쿼리 파라미터로 넘길 때는 [`filter`, `orderField`, `fullTextFilter`] 중
  어느 것도 바꿀 수 없다. 이 속성을 바꾸면 페이지네이션에 영향을 주기 때문이다. `filter`, `orderField`, `fullTextFilter` 중 하나라도 `cursor`와 함께 지정하면 `cursor`만 반영된다.

### `POST /entities/by-query`

`GET` 방식과 같은 기능을 지원하지만, URL 길이 제한을 지키지 않아도 되도록 `POST`
본문에 담아 보낸다. 또한 표현력이 더 높은 고급 쿼리 형식도 지원한다(아래 참고).
응답 형식은 같다.

#### 필터 조건식으로 조회하기

필터 조건식(predicate)을 넘겨 카탈로그의 엔티티 중 일부를 고를 수 있다. 조건식은
선택 사항인 논리식 트리(`$all`, `$any`, `$not` 사용)로 이루어지며, 끝은 사용자 정의
매처(예: `$exists`, `$in`, `$hasPrefix`, `$contains`)를 쓸 수 있는 필터 세트다.

필터 조건식은 예를 들어 다음과 같은 모양이다.

```js
{
  "query": {
    "$all": [
      {
        "kind": "Component",
        "spec.type": { "$in": ["service", "website"] }
      },
      {
        "$not": {
          "metadata.annotations.backstage.io/orphan": "true"
        }
      }
    ]
  }
}
```

필터 세트는 키가 오브젝트 안을 가리키는 점(.)으로 구분된 경로이고, 값이
원시값(문자열, 숫자, 불리언)이거나 아래에 설명한 사용자 정의 매처인 오브젝트다.
단순한 필터 세트의 예는 다음과 같다.

```js
// 엔티티가 다음을 모두 만족해야 한다(조건 사이에
// 암묵적인 AND가 있다)
{
  // kind 필드를 리터럴과 대소문자 구분 없이 비교한다
  "kind": "Component",
  // spec 안의 type 필드는 사용자 정의 매처로 비교한다(아래 참고)
  "spec.type": { "$in": ["service", "website"] }
}
```

논리식 트리가 있든 없든 쿼리의 루트는 항상 오브젝트다. `$` 기호로 시작하는
키 하나만 가진 노드는 특별한 의미를 갖는다.

- `$not`: 논리 부정.

  값은 식 하나여야 한다. 예:

  ```js
  // kind가 Component가 아닌 엔티티와 매칭된다
  {
    "$not": {
      "kind": "Component",
    }
  }
  ```

  `$not`은 오른쪽 값 매처에서 쓸 수 없다는 점에 유의한다.

  ```js
  // ❌ 틀림
  { "kind": { "$not": "Component" } }
  // ✅ 맞음
  { "$not": { "kind": "Component" } }
  ```

- `$all`: 주어진 모든 식이 각 엔티티와 매칭되어야 한다.

  값은 식의 배열이어야 한다. 예:

  ```js
  // kind가 Component이면서 type이 website인 엔티티와 매칭된다
  {
    "$all": [
      { "kind": "Component" },
      { "spec.type": "website" }
    ]
  }
  ```

  빈 배열은 항상 모든 엔티티와 매칭된다.

- `$any`: 여러 식 중 하나 이상이 엔티티와 매칭되어야 한다.

  값은 식의 배열이어야 한다. 예:

  ```js
  // kind가 Component이거나 type이 website인 엔티티와 매칭된다
  {
    "$any": [
      { "kind": "Component" },
      { "spec.type": "website" }
    ]
  }
  ```

  빈 배열은 아무것과도 매칭되지 않는다.

- `$exists`: 필드가 있는지 확인한다.

  값이 `true`면 엔티티에 그 필드가 (값과 상관없이) 있어야 하고, `false`면 없어야
  한다. 예:

  ```js
  // 값이 무엇이든 상관없이 그 어노테이션이 없는
  // 엔티티와 매칭된다
  {
    "metadata.annotations.backstage.io/orphan": {
      "$exists": false
    },
  }
  ```

- `$in`: 필드가 여러 원시값 중 하나를 갖는지 확인한다.

  값은 문자열, 숫자, 불리언 값의 배열이어야 한다. 예:

  ```js
  // type이 service이거나 website인 엔티티와 매칭된다
  {
    "spec.type": {
      "$in": ["service", "website"]
    }
  }
  ```

  매칭은 대소문자를 구분하지 않는다. 빈 배열은 아무것과도 매칭되지 않는다.

- `$hasPrefix`: 필드가 특정 접두사 텍스트로 시작하는 문자열인지 확인한다.

  값은 문자열이다. 예:

  ```js
  // 프로젝트 슬러그 어노테이션이 "backstage/"로 시작하는 엔티티와 매칭된다
  {
    "metadata.annotations.github.com/project-slug": {
      "$hasPrefix": "backstage/"
    }
  }
  ```

  매칭은 대소문자를 구분하지 않으며, 정확히 일치하는 문자열과 주어진 접두사로
  시작하는 문자열을 모두 잡는다.

- `$contains`: 배열에 주어진 식과 매칭되는 요소가 있는지 확인한다.

  이 매처는 제한적으로만 지원한다. 한 가지 유스케이스는 관계다.

  ```js
  {
    // type과 (선택적으로) targetRef만 지원하며, targetRef에는
    // 동등 비교나 "$in"만 쓸 수 있다
    "relations": {
      "$contains": {
        "type": "ownedBy",
        "targetRef": {
          "$in": ["user:default/foo", "group:default/bar"]
        }
      }
    }
  }
  ```

  다른 유스케이스는 태그처럼 원시값으로 매칭하는 배열이다. 예:

  ```js
  {
    // 항목이 원시값인 배열 필드에 쓸 수 있다
    // (보통 문자열이지만 숫자와 불리언도 지원한다)
    "metadata.tags": {
      "$contains": "java"
    }
  }
  ```

### `GET /entities`

엔티티 목록을 반환한다.

:::note

이 엔드포인트는 사용 중단(deprecated)되었다. 더 효율적인 구현과 커서 기반
페이지네이션을 제공하는 `GET /entities/by-query`를 대신 쓴다.

:::

이 엔드포인트는 아래 절에서 설명하는 다음 쿼리 파라미터를 지원한다.

- [`filter`](#filtering): 전체 엔티티 중 일부만 고른다
- [`fields`](#field-selection): 각 엔티티의 전체 데이터 구조 중 일부만
  고른다
- [`offset`, `limit`, `after`](#pagination): 페이지네이션

반환 형식은 [`Entity`](descriptor-format.md)의 배열인 JSON이다.

#### 필터링

각 엔티티와 비교할 필터 세트를 하나 이상 넘길 수 있다. 필터 세트 하나는 여러
조건으로 이루어지며, 모든 조건이 맞아야 참이 된다(조건 사이는 사실상 AND다).
엔티티가 결과에 들어가려면 필터 세트 중 하나 이상이 참이어야 한다(필터 세트
사이는 사실상 OR다).

예:

```text
/entities?filter=kind=user,metadata.namespace=default&filter=kind=group,spec.type

  Return entities that match

    Filter set 1:
      Condition 1: kind = user
                   AND
      Condition 2: metadata.namespace = default

    OR

    Filter set 2:
      Condition 1: kind = group
                   AND
      Condition 2: spec.type exists
```

각 조건은 `<key>` 형식이거나 `<key>=<value>` 형식이다. 첫 번째 형식은 특정 키가
(값과 상관없이) 있는지 확인하고, 두 번째 형식은 키가 있고 특정 값을 갖는지
확인한다. 모든 검사는 항상 대소문자를 _구분하지 않는다_.

어느 경우든 키는 엔티티 데이터 안의 단순화한 JSON 경로다. 경로의 각 부분은
오브젝트의 키이며, 탐색은 배열 안으로도 내려간다. 특수한 형식이 두 가지 있다.

- 단순 값 유형(문자열 등)인 배열 항목은 키가 그 항목의 문자열이고 값이 문자열
  `true`인 키-값 쌍으로 매칭된다
- 관계는 `relations.<type>=<targetRef>` 형식으로 매칭할 수 있다

개념을 보여 주는 단순한 예를 보자.

```json
{
  "a": {
    "b": ["c", { "d": 1 }],
    "e": 7
  }
}
```

이 데이터는 다음 조건 중 어느 것과도 매칭된다.

- `a`
- `a.b`
- `a.b.c`
- `a.b.c=true`
- `a.b.d`
- `a.b.d=1`
- `a.e`
- `a.e=7`

실제로 쓸 만한 예를 몇 가지 더 보자.

- 모든 고아 엔티티(orphan) 반환:

  `/entities?filter=metadata.annotations.backstage.io/orphan=true`

- 모든 사용자와 그룹 반환:

  `/entities?filter=kind=user&filter=kind=group`

- 모든 서비스 컴포넌트 반환:

  `/entities?filter=kind=component,spec.type=service`

- `java` 태그가 붙은 모든 엔티티 반환:

  `/entities?filter=metadata.tags.java`

- `ops` 그룹의 멤버인 모든 사용자 반환(그룹의 완전한
  [참조](references.md)를 쓴다는 점에 유의한다):

  `/entities?filter=kind=user,relations.memberof=group:default/ops`

#### 필드 선택

기본적으로 엔티티 전체를 반환하지만, `fields` 쿼리 파라미터로 엔티티 데이터 중
남길 부분을 고를 수 있다. 그러면 응답이 작아져 더 빨리 전송되고, 카탈로그가 더
효율적인 쿼리를 수행할 수도 있다.

쿼리 파라미터 값은 위와 같은 단순화한 JSON 경로를 쉼표로 구분한 목록이다. 각
경로는 출력에 남기려는 값의 키나 하위 트리 루트의 키에 해당한다. 나머지는
잘려 나간다. 예를 들어 `?fields=metadata.name,metadata.annotations,spec`을
지정하면 각 엔티티의 `metadata`에서 `name`과 `annotations` 필드만 남기고(키가
최대 두 개인 오브젝트가 된다), `spec`은 통째로 그대로 두며, `relations` 같은
다른 루트는 모두 잘라 낸다.

실제로 쓸 만한 예를 몇 가지 더 보자.

- 각 엔티티의 완전한 참조를 만들 수 있을 만큼만 데이터 반환:

  `/entities?fields=kind,metadata.namespace,metadata.name`

### 정렬

기본적으로 엔티티는 정해지지 않았지만 안정적인 순서로 반환된다. `order` 쿼리
파라미터를 하나 이상 넘겨 이 순서를 바꿀 수 있다.

각 파라미터는 사전순 오름차순이면 `asc:`, 사전순 내림차순(역순)이면 `desc:`로
시작하고, 그 뒤에 엔티티 키를 가리키는 점(.)으로 구분된 경로가 온다. 정렬은
대소문자를 구분하지 않는다. 정렬 지시를 여러 개 주면 뒤에 오는 지시일수록
우선순위가 낮다(우선순위가 높은 지시의 값이 같을 때만 적용된다).

예:

```text
/entities?order=asc:kind&order=desc:metadata.name
```

이렇게 하면 출력을 먼저 kind 오름차순으로 정렬하고, 같은 kind 안에서(그 kind가
여러 개라면) 이름 내림차순으로 정렬한다. 결과 집합의 모든 엔티티에 있지 않은
필드를 주면, 그 필드가 없는 엔티티는 원하는 순서와 상관없이 해당 정렬 단계에서
항상 맨 뒤로 간다.

#### 페이지네이션

`offset`과 `limit` 쿼리 파라미터를 넘겨 엔티티 집합을 전통적인 방식으로
페이지네이션할 수 있다. 커서 기반 페이지네이션을 할 때 이전 페이지 다음의 결과
페이지를 반환하는 `after` 쿼리 파라미터도 있다.

다음 페이지 데이터가 있는 페이지네이션 응답에는 다음 페이지의 쿼리 경로를
가리키는 `Link`, `rel="next"` 헤더가 붙는다.

예: 첫 페이지 가져오기

```text
GET /entities?limit=2
HTTP/1.1 200 OK
link: </entities?limit=2&after=eyJsaW1pdCI6Miwib2Zmc2V0IjoyfQ%3D%3D>; rel="next"

[{"metadata":{...
```

`Link` 헤더가 있으므로 다음 페이지 가져오기:

```text
GET /entities?limit=2&after=eyJsaW1pdCI6Miwib2Zmc2V0IjoyfQ%3D%3D
HTTP/1.1 200 OK
link: </entities?limit=2&after=eyJsaW1pdCI6Miwib2Zmc2V0Ijo0fQ%3D%3D>; rel="next"

[{"metadata":{...
```

### `GET /entities/by-uid/<uid>`

`metadata.uid` 필드 값으로 엔티티를 가져온다.

반환 형식은 단일 [`Entity`](descriptor-format.md)인 JSON이며, 그 UID의 엔티티가
없으면 404 오류를 반환한다.

### `DELETE /entities/by-uid/<uid>`

`metadata.uid` 필드 값으로 엔티티를 삭제한다.

> **참고:** 이 삭제 방법은 고아 엔티티에는 적합하지만, 로케이션이 활발히 갱신하고
> 있는 "살아 있는" 엔티티를 제거하는 데는 적합하지 않다. 아래 내용을 읽는다.

가장 흔한 사용 흐름은 로케이션을 등록하고(아래 참고), 카탈로그가 그 로케이션과
거기서 생겨날 수 있는 하위 트리를 계속 최신 상태로 유지하는 것이다. 즉 카탈로그는
실제 원본 데이터 소스를 실시간으로 반영하는 뷰다. 카탈로그에서 엔티티를 "살려
두는" 무언가가 있다면, 이 절의 방법으로 삭제해도 곧 다시 나타난다. 엔티티를
제대로 제거하려면 보통 그 엔티티를 나타나게 하는 로케이션의 등록을 해제해야 한다.

하지만 `Location` 엔티티에서 파일 참조를 지운 뒤처럼 고아 엔티티가 생겼거나,
프로세서가 더 이상 엔티티를 만들지 않는다면 이 삭제 방법이 적합하다.

반환 형식은 해당 UID의 엔티티가 있었든 없었든 항상 빈 204 응답이다.

### `GET /entities/by-name/<kind>/<namespace>/<name>`

`kind`, `metadata.namespace`, `metadata.name` 필드 값으로 엔티티를 가져온다. 이
세 값은 엔티티의 고유한 [참조](references.md) 3요소를 이룬다는 점에서 특별하다.

반환 형식은 단일 [`Entity`](descriptor-format.md)인 JSON이며, 그 참조 3요소의
엔티티가 없으면 404 오류를 반환한다.

### `GET /entities/by-name/{kind}/{namespace}/{name}/ancestry`

엔티티 참조로 엔티티의 계보(ancestry)를 가져온다.

### `POST /entities/by-refs`

엔티티 참조로 엔티티 여러 개를 한 번에 가져온다. GraphQL 리졸버처럼 특정 엔티티를
많이 효율적으로 가져와야 할 때 유용하다.

요청 본문은 다음과 같은 JSON이다.

```json
{
  "entityRefs": ["component:default/foo", "api:default/bar"],
  "fields": ["kind", "metadata.name"]
}
```

`entityRefs`의 각 항목은 가져오려는 엔티티의 참조다. `fields` 배열은 선택 사항이며
위의 `GET /entities` fields와 같은 방식으로 동작한다. 즉 각 엔티티의 특정
부분만 가져올 때 쓴다.

반환 형식은 다음과 같은 JSON이다.

```json
{
  "items": [{ "kind": "Component", "metadata": { "name": "foo" } }, null]
}
```

`items` 배열은 입력 `entityRefs` 배열과 _길이가 같고_ _순서도 같다_. 각 요소에는
해당 엔티티 데이터가 들어 있으며, 그 참조의 엔티티가 카탈로그에 없으면 `null`이
들어 있다.

### `POST /refresh`

`entityRef`에 해당하는 엔티티를 갱신한다.

요청 본문은 다음과 같은 JSON이다.

```json
{
  "entityRef": "<string>"
}
```

### `POST /validate-entity`

전달한 엔티티에 스키마 오류가 없는지 검증한다.

요청 본문은 다음과 같은 JSON이다.

```json
{
  "location": "<string>",
  "entity": {}
}
```

## 로케이션

### `GET /locations`

로케이션 목록을 반환한다.

응답 형식은 다음과 같은 JSON이다.

```json
[
  {
    "data": {
      "id": "b9784c38-7118-472f-9e22-5638fc73bab0",
      "target": "https://git.example.com/example-project/example-repository/blob/main/catalog-info.yaml",
      "type": "url"
    }
  }
]
```

### `GET /locations/{id}`

로케이션 ID로 로케이션을 가져온다.

응답 형식은 다음과 같은 JSON이다.

```json
{
  "id": "b9784c38-7118-472f-9e22-5638fc73bab0",
  "target": "https://git.example.com/example-project/example-repository/blob/main/catalog-info.yaml",
  "type": "url"
}
```

### `GET /locations/by-entity/{kind}/{namespace}/{name}`

주어진 엔티티를 참조하는 로케이션을 가져온다.

응답 형식은 다음과 같은 JSON이다.

```json
{
  "id": "b9784c38-7118-472f-9e22-5638fc73bab0",
  "target": "https://git.example.com/example-project/example-repository/blob/main/catalog-info.yaml",
  "type": "url"
}
```

### `GET /entity-facets?facet=<string>&facet=<string>&filter=<string>&filter=<string>`

주어진 필터와 매칭되는 엔티티 패싯(facet)을 모두 가져온다.

응답 형식은 다음과 같은 JSON이다.

```json
{
  "facets": [
    {
      "value": "<string>",
      "count": 1
    }
  ]
}
```

### `POST /locations`

카탈로그가 수집할 로케이션을 추가한다.

성공하면 응답 코드는 `HTTP/1.1 201 Created`이고 다음과 같은 JSON을 반환한다.

```json
{
  "entities": [],
  "location": {
    "id": "b9784c38-7118-472f-9e22-5638fc73bab0",
    "target": "https://git.example.com/example-project/example-repository/blob/main/catalog-info.yaml",
    "type": "url"
  }
}
```

로케이션이 이미 있으면 응답 코드는 `HTTP/1.1 409 Conflict`이고 다음과 같은 JSON을 반환한다.

```json
{
  "error": {
    "message": "Location url:https://git.example.com/example-project/example-repository/blob/main/catalog-info.yaml already exists",
    "name": "ConflictError",
    "stack": "ConflictError: Location url:https://git.example.com/example-project/example-repository/blob/main/catalog-info.yaml already exists\n..."
  },
  "request": {
    "method": "POST",
    "url": "/locations"
  },
  "response": {
    "statusCode": 409
  }
}
```

`?dryRun=true` 쿼리 파라미터를 지원한다. 이 파라미터를 주면 검증만 하고 데이터베이스에는 아무것도 쓰지 않는다. 검증을 통과하면 응답 JSON의 `entities` 필드에 로케이션에 있는 엔티티가 채워진다.

### `POST /analyze-location`

주어진 로케이션을 검증한다.

요청 본문은 다음과 같은 JSON이다.

```json
{
  "location": {
    "type": "<string>",
    "target": "<string>"
  },
  "catalogFileName": "<string>"
}
```

응답 형식은 다음과 같은 JSON이다.

```json
{
  "generateEntities": [
    {
      "fields": [
        {
          "description": "<string>",
          "value": "<string>",
          "state": "needsUserInput",
          "field": "<string>"
        },
        {
          "description": "<string>",
          "value": {},
          "state": "analysisSuggestedNoValue",
          "field": "<string>"
        }
      ],
      "entity": {}
    }
  ],
  "existingEntityFiles": [
    {
      "entity": "<Entity>",
      "isRegistered": "<boolean>",
      "location": {
        "target": "<string>",
        "type": "<string>"
      }
    }
  ]
}
```

### `DELETE /locations/{id}`

ID로 로케이션을 삭제한다. 성공하면 응답 코드는 `HTTP/1.1 204 No Content`다.

## 기타

TODO
