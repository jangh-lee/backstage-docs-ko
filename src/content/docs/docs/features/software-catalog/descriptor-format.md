---
title: 카탈로그 엔티티의 디스크립터 형식
description: 카탈로그 엔티티의 기본 데이터 구조와 의미를 설명하는 디스크립터 형식 문서
sidebar:
  label: YAML 파일 형식
---

이 절에서는 카탈로그 엔티티의 기본 데이터 구조와 의미를 설명한다.

이 내용은 소프트웨어 카탈로그 API에 넘기고 API가 반환하는 오브젝트에도,
소프트웨어 카탈로그가 기본으로 수집할 수 있는 디스크립터 파일에도 똑같이
적용된다. API 요청·응답에서는 JSON 표현을 쓰고, 디스크립터 파일은 사람이 더 쉽게
관리할 수 있도록 YAML 형식을 쓴다. 하지만 두 경우 모두 구조와 의미는 같다.

카탈로그 엔티티 디스크립터 파일의 이름은 원하는 대로 지어도 되지만,
`catalog-info.yaml`로 짓기를 권장한다.

<a id="contents"></a>

## 목차

- [엔티티의 전체 구조](#overall-shape-of-an-entity)
- [모든 `kind` 공통: 엔벨로프](#common-to-all-kinds-the-envelope)
- [모든 `kind` 공통: 메타데이터](#common-to-all-kinds-the-metadata)
- [모든 `kind` 공통: 관계](#common-to-all-kinds-relations)
- [모든 `kind` 공통: 상태](#common-to-all-kinds-status)
- [`kind`: Component](#kind-component)
- [`kind`: Template](#kind-template)
- [`kind`: API](#kind-api)
- [`kind`: Group](#kind-group)
- [`kind`: User](#kind-user)
- [`kind`: Resource](#kind-resource)
- [`kind`: System](#kind-system)
- [`kind`: Domain](#kind-domain)
- [`kind`: Location](#kind-location)

<a id="overall-shape-of-an-entity"></a>

## 엔티티의 전체 구조

다음은 Component 엔티티의 디스크립터 파일 예시다.

```yaml
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: artist-web
  description: The place to be, for great artists
  labels:
    example.com/custom: custom_label_value
  annotations:
    example.com/service-discovery: artistweb
    circleci.com/project-slug: github/example-org/artist-website
  tags:
    - java
  links:
    - url: https://admin.example-org.com
      title: Admin Dashboard
      icon: dashboard
      type: admin-dashboard
spec:
  type: website
  lifecycle: production
  owner: artist-relations-team
  system: public-websites
```

다음은 같은 엔티티를 소프트웨어 카탈로그 API가 JSON으로 반환한 모습이다.

```json
{
  "apiVersion": "backstage.io/v1alpha1",
  "kind": "Component",
  "metadata": {
    "annotations": {
      "backstage.io/managed-by-location": "file:/tmp/catalog-info.yaml",
      "example.com/service-discovery": "artistweb",
      "circleci.com/project-slug": "github/example-org/artist-website"
    },
    "description": "The place to be, for great artists",
    "etag": "ZjU2MWRkZWUtMmMxZS00YTZiLWFmMWMtOTE1NGNiZDdlYzNk",
    "labels": {
      "example.com/custom": "custom_label_value"
    },
    "links": [
      {
        "url": "https://admin.example-org.com",
        "title": "Admin Dashboard",
        "icon": "dashboard",
        "type": "admin-dashboard"
      }
    ],
    "tags": ["java"],
    "name": "artist-web",
    "uid": "2152f463-549d-4d8d-a94d-ce2b7676c6e2"
  },
  "spec": {
    "lifecycle": "production",
    "owner": "artist-relations-team",
    "type": "website",
    "system": "public-websites"
  }
}
```

루트 필드 `apiVersion`, `kind`, `metadata`, `spec`은 _엔벨로프_ 의 일부이며,
모든 `kind`의 엔티티에 공통인 전체 구조를 정의한다. 마찬가지로 `name`,
`labels`, `annotations` 같은 일부 메타데이터 필드는 특별한 의미가 있어서 용도가
예약되어 있고 고유한 형태를 띤다.

이 필드에 대한 자세한 내용은 아래를 참고한다.

<a id="substitutions-in-the-descriptor-format"></a>

## 디스크립터 형식의 치환

디스크립터 형식은 `$text`, `$json`, `$yaml`을 사용한 치환을 지원한다.

`$json: https://example.com/entity.json` 같은 플레이스홀더는 참조한 파일의
내용으로 치환된다. 로케이션과 마찬가지로 절대 URL을 넘기면 설정된 어떤 통합에서든
파일을 참조할 수 있다. 같은 로케이션에 있는 `./referenced.yaml` 같은 상대 경로
파일을 참조할 수도 있다. 상대 참조는 플레이스홀더가 들어 있는
`catalog-info.yaml`의 폴더를 기준으로 처리한다. 플레이스홀더는 세 가지다.

- `$text`: 참조한 파일의 내용을 일반 텍스트로 해석해 문자열로 넣는다.
- `$json`: 참조한 파일의 내용을 JSON으로 해석해 파싱한 구조를 넣는다.
- `$yaml`: 참조한 파일의 내용을 YAML로 해석해 파싱한 구조를 넣는다.

예를 들어 웹 서버에서 API 엔티티의 정의를 불러와 `spec.definition` 필드에
문자열로 넣을 때 쓸 수 있다.

```yaml
apiVersion: backstage.io/v1alpha1
kind: API
metadata:
  name: petstore
  description: The Petstore API
spec:
  type: openapi
  lifecycle: production
  owner: petstore@example.com
  definition:
    $text: https://petstore.swagger.io/v2/swagger.json
```

`github.com` 같은 일반 통합 지점 밖의 대상에서 읽으려면 `backend.reading.allow`
목록에 항목을 추가해 명시적으로 허용해야 한다. 경로를 지정해 대상을 더 제한할
수도 있다. 예:

```yml
backend:
  baseUrl: ...
  reading:
    allow:
      - host: example.com
      - host: '*.examples.org'
      - host: example.net
        paths: ['/api/']
```

<a id="common-to-all-kinds-the-envelope"></a>

## 모든 `kind` 공통: 엔벨로프

루트 엔벨로프 오브젝트의 구조는 다음과 같다.

<a id="apiversion-and-kind-required"></a>

### `apiVersion`과 `kind` [필수]

`kind`는 기술하는 엔티티의 상위 유형이다.
[ADR005](../../architecture-decisions/adr005-catalog-core-entities.md)는
플러그인이 알고 이해할 수 있는 여러 핵심 `kind`를 설명한다. 하지만 Backstage를
쓰는 조직은 다른 `kind`의 엔티티도 카탈로그에 자유롭게 추가할 수 있다.

초기 단계에 카탈로그가 집중하는, 아마도 가장 중심이 되는 엔티티 `kind`는
`Component`다([아래 참고](#kind-component)).

`apiVersion`은 해당 엔티티의 스펙이 따르는 스펙 형식의 버전이다. 버전은 형식을
발전시킬 수 있게 하려고 쓴다. 파서는 `apiVersion`과 `kind` 쌍만으로 나머지
데이터의 내용을 어떻게 해석할지 알 수 있어야 한다.

Backstage 전용 엔티티의 `apiVersion`에는 `backstage.io/` 접두사가 붙는다. 같은
종류의 구조를 쓰는 다른 유형의 오브젝트와 구분하기 위해서다. 이는 쿠버네티스
오브젝트 매니페스트 같은 것과 이 스펙을 함께 둘 때나, 조직이 자체 `kind`의
엔티티를 카탈로그에 추가할 때 중요할 수 있다.

카탈로그 초기 버전에서는 형식이 아직 바뀔 수 있다는 신호로
`backstage.io/v1alpha1` 같은 alpha/beta 버전을 쓴다. 그 뒤로는
`backstage.io/v1` 이상을 쓸 예정이다.

### `metadata` [필수]

엔티티에 대한 메타데이터, 즉 엔티티 스펙 자체에 직접 속하지 않는 정보를 담는
구조다. 이 구조에 대한 자세한 내용은 아래를 참고한다.

<a id="spec-varies"></a>

### `spec` [가변]

엔티티를 기술하는 실제 스펙 데이터다.

`spec`의 정확한 구조는 `apiVersion`과 `kind` 조합에 따라 다르며, 어떤
`kind`에는 `spec`이 아예 없을 수도 있다. 개별 `kind`의 스펙 구조는 이 문서
뒷부분을 참고한다.

<a id="common-to-all-kinds-the-metadata"></a>

## 모든 `kind` 공통: 메타데이터

`metadata` 루트 필드에는 특정한 의미가 있는 예약 필드가 여럿 있다. 아래에서
설명한다.

이 필드 말고도 `metadata` 바로 아래에 다른 필드를 몇 개든 추가할 수 있다. 다만
일반 플러그인과 도구는 그 의미를 이해하지 못할 수 있다는 점을 알아 두자. 자세한
내용은 [모델 확장](extending-the-model.md)을 참고한다.

<a id="name-required"></a>

### `name` [필수]

엔티티의 이름이다. 이 이름은 사람이 엔티티를 알아보는 데에도, 기계나 다른
컴포넌트가 엔티티를 참조하는 데에도(예: URL이나 다른 엔티티 스펙 파일에서)
쓰인다.

이름은 어느 시점에서든 주어진 네임스페이스(지정한 경우) 안에서 `kind`별로
고유해야 한다. 이 고유성 제약은 대소문자를 구분하지 않는다. 엔티티가
레지스트리에서 삭제된 뒤에는 나중에 같은 이름을 다시 쓸 수 있다.

이름은 정해진 형식을 따라야 한다. 이 규칙을 따르지 않는 엔티티는 카탈로그에
등록되지 않는다. 규칙은 조직의 요구에 맞게 설정할 수 있지만, 기본 동작은
다음과 같다.

- 길이가 1 이상 63 이하인 문자열
- `[a-z0-9A-Z]`의 연속으로 이루어져야 하며, 그 사이를 `[-_.]` 중 하나로 구분할
  수 있다

예: `visits-tracking-service`, `CircleciBuildsDumpV2_avro_gcs`

<a id="namespace-optional"></a>

### `namespace` [선택]

엔티티가 속한 네임스페이스의 ID다. 이 필드는 선택 사항이며, 지정했을 때 이름
고유성 제약의 범위를 한정한다는 것 말고는 특별한 의미가 없다.

이름이 겹칠 수 있는 서로 다른 맥락에서 (같은 `kind`의) 엔티티를 수집할 때 쓸 수
있다. 예를 들어 HR 시스템의 사용자와 그룹을 기본 네임스페이스로 가져오면서,
GitHub Enterprise 설치본의 사용자도 수집하고 싶은데 그 사용자 이름이 HR 시스템
사용자와 같을 수 있는 경우다. 이때 GitHub Enterprise 수집 설정에서 해당 사용자를
`"ghe"` 네임스페이스에 두면 충돌을 피할 수 있다.

네임스페이스를 지정하지 않으면 값은 `"default"`로 간주된다.

네임스페이스는 `[a-zA-Z0-9]`의 연속이어야 하고, 그 사이를 `-`로 구분할 수 있으며,
전체 길이는 63자 이하다. 네임스페이스 이름은 대소문자를 구분하지 않으며 대부분의
곳에서 소문자로 표시된다.

예: `tracking-services`, `payment`

네임스페이스를 쓰면 보통 엔티티를 참조할 때 네임스페이스를 명시해야 한다. 어떤
맥락에서는, 특히 엔티티의 catalog-info 정의 YAML 파일에서는 다른 엔티티를 이름으로
참조하는 경우가 많다. 참조 대상이 다른 네임스페이스에 있으면
`<namespace>/<name>` 문법을 써야 하고, 기본 네임스페이스에 있으면 그 부분을
생략해 줄여 쓸 수 있다. 그러므로 보조 네임스페이스가 필요해질 때까지는 단순하게
기본 네임스페이스를 쓰는 것이 실용적이다. 자세한 내용은 [참조 문서](references.md)를
참고한다.

### `uid` [출력]

모든 엔티티는 처음 데이터베이스에 들어갈 때 전역적으로 고유한 ID를 자동으로
부여받는다. 이 필드는 입력 데이터로 지정하는 값이 아니라, 출력 엔티티를 만들 때
데이터베이스 엔진이 직접 생성하는 값이다.

`uid` 값은 안정적인 값으로 보아서는 _안 되며_, 엔티티에 대한 외부 참조로 써서는
_안 된다_. `uid`는 사람이 보기에 바뀌지 않을 것 같은 상황에서도 시간이 지나면서
바뀔 수 있다. 많은 예 가운데 하나를 들면, 똑같은 파일을 등록 해제했다가 다시
등록하면 다른 모든 것이 같아도 `uid` 값은 달라진다. 그러므로 외부에서 이 필드를
읽거나 사용할 이유는 거의 없다.

어떤 식별자로 엔티티를 참조하고 싶다면 언제나
[문자열 형식 엔티티 참조](references.md#string-references)를 써야 한다.

### `title` [선택]

엔티티의 표시 이름으로, 값이 있으면 사용자 인터페이스에서 위의 `name` 속성
대신 표시된다.

이 필드는 `name`이 다루기 번거롭거나 지나치게 기술적으로 느껴질 때 유용하다.
제목에는 대개 엄격한 형식 요구 사항이 없으므로 특수 문자를 넣거나 더 풀어서 쓸
수 있다. 하지만 아주 짧게 유지하고, 제목이 다른 엔티티의 이름과 헷갈리거나 두
엔티티가 같은 제목을 쓰는 상황은 피하자.

이 필드는 표시 용도일 뿐이며 코드의 일부에서는 무시될 수 있다. 예를 들어
[엔티티 참조](references.md)는 제목이 아니라 언제나 `name` 속성을 쓴다.

### `description` [선택]

Backstage에 표시되는, 사람이 읽을 수 있는 엔티티 설명이다. 엔티티의 목적을
한눈에 파악할 수 있도록 짧고 유익하게 써야 한다. 더 자세한 설명과 문서는 다른
곳에 두어야 한다.

### `labels` [선택]

레이블은 엔티티에 붙이는 선택적인 키/값 쌍이며, 용도는
[쿠버네티스 오브젝트 레이블](https://kubernetes.io/docs/concepts/overview/working-with-objects/labels/)과
같다.

주된 용도는 다른 엔티티를 참조하는 것과, 어떤 식으로든 현재 엔티티를 분류하는
정보를 담는 것이다. 쿼리나 필터의 값으로 자주 쓰인다.

키와 값은 모두 문자열이며 다음 제약을 따른다.

키는 선택적인 접두사와 슬래시, 그 뒤의 필수 이름 부분으로 이루어진다. 접두사가
있다면 유효한 소문자 도메인 이름이어야 하며 전체 길이는 253자 이하다. 이름
부분은 `[a-zA-Z0-9]`의 연속을 `[-_.]` 중 하나로 구분한 형태여야 하며 전체 길이는
63자 이하다.

`backstage.io/` 접두사는 Backstage 핵심 컴포넌트용으로 예약되어 있다.

값은 위의 `name`과 같은 제약을 따르는 문자열이다.

<a id="annotations-optional"></a>

### `annotations` [선택]

엔티티에 붙이는, 식별에 쓰이지 않는 임의의 메타데이터를 담은 오브젝트이며, 용도는
[쿠버네티스 오브젝트 어노테이션](https://kubernetes.io/docs/concepts/overview/working-with-objects/annotations/)과
같다.

주로 외부 시스템을 참조하는 데 쓰지만 그 용도로만 한정되지는 않는다. 예를 들어
엔티티를 수집한 git ref, 모니터링·로깅 시스템, PagerDuty 일정 등에 대한 참조가
될 수 있다. 사용자가 디스크립터 YAML 파일에 추가할 수도 있고, 자동화된 시스템이
카탈로그로 수집하는 동안이나 그 뒤에 어노테이션을 추가할 수도 있다.

키와 값은 모두 문자열이며 다음 제약을 따른다.

키는 선택적인 접두사와 슬래시, 그 뒤의 필수 이름 부분으로 이루어진다. 접두사를
지정한다면 유효한 소문자 도메인 이름이어야 하며 전체 길이는 253자 이하다. 이름
부분은 `[a-zA-Z0-9]`의 연속을 `[-_.]` 중 하나로 구분한 형태여야 하며 전체 길이는
63자 이하다.

`backstage.io/` 접두사는 Backstage 핵심 컴포넌트용으로 예약되어 있다.

값의 길이에는 제한이 없지만 문자열이어야 한다.

[잘 알려진 어노테이션](well-known-annotations.md) 목록이 있지만, 누구든 필요에
따라 어노테이션을 자유롭게 추가할 수 있다.

### `tags` [선택]

단일 값 문자열의 목록으로, 예를 들어 카탈로그 엔티티를 여러 방식으로 분류할 때
쓴다. 메타데이터의 레이블은 키-값 쌍이라는 점에서 태그와 다르다.

값은 사용자가 정한다. 예를 들어 컴포넌트에 쓰인 프로그래밍 언어인 `java`나
`go` 같은 값이다.

이 필드는 선택 사항이며 현재 특별한 의미는 없다.

각 태그는 `[a-z0-9:+#]`의 연속을 `-`로 구분한 형태여야 하며 전체 길이는 63자
이하다.

### `links` [선택]

엔티티와 관련된 외부 하이퍼링크 목록이다. 링크는 Backstage 밖에 있을 수 있는
추가적인 맥락 정보를 제공한다. 예를 들어 관리자 대시보드나 외부 CMS 페이지다.

사용자는 디스크립터 YAML 파일에 링크를 추가해 외부 콘텐츠와 리소스에 대한 추가
참조 정보를 제공할 수 있다. 링크는 Backstage 안에서 추가 기능을 구동하기 위한
것이 아니며, 그런 용도는 `annotations`와 `labels`에 맡기는 것이 가장 좋다.
비슷한 유스케이스를 다루는 잘 알려진 `annotation`이 없을 때만 링크를 쓰기를
권장한다.

링크의 필드는 다음과 같다.

| 필드    | 타입   | 설명                                                                                 |
| ------- | ------ | ------------------------------------------------------------------------------------ |
| `url`   | String | [필수] 표준 `uri` 형식의 `url`(예: `https://example.com/some/page`)                  |
| `title` | String | [선택] 사용자가 알아보기 쉬운 링크 표시 이름                                         |
| `icon`  | String | [선택] UI에 표시할 시각적 아이콘을 나타내는 키                                       |
| `type`  | String | [선택] 링크를 특정 그룹으로 분류하는 선택적인 값                                     |

:::note

`icon` 필드 값은 아이콘 라이브러리(예: `material-ui` 아이콘)가 제공하는 특정
아이콘에 대응하는 의미상의 키다. 이 키는 `[a-z0-9A-Z]`의 연속이어야 하며, 그
사이를 `[-_.]` 중 하나로 구분할 수 있다. Backstage는
[app-defaults에 정의된 것](https://github.com/backstage/backstage/blob/master/packages/app-defaults/src/defaults/icons.tsx)처럼
몇 가지 기본 아이콘을 기본으로 지원할 수 있지만, 알맞은 아이콘 컴포넌트 대응은
결국 Backstage를 통합하는 쪽에서 제공해야 한다. 대응을 찾지 못하면 일반적인 대체
아이콘이 제공된다.

:::

`type` 필드의 의미는 정의되어 있지 않다. 도입 조직은 자체 유형 집합을 정의하고
원하는 대로 활용할 수 있다. 예를 들어 `type` 필드로 엔티티에 특정 링크가 있는지
검증하거나, 특정 링크 유형에 맞춘 UI 컴포넌트를 만들 수 있다.

<a id="common-to-all-kinds-relations"></a>

## 모든 `kind` 공통: 관계

`relations` 루트 필드는 현재 엔티티와 다른 엔티티 사이의 관계를 담은 읽기 전용
목록이다. 관계는 [잘 알려진 관계 절](well-known-relations.md)에서 설명한다.
관계는 보통 양방향이어서, 관계 유형이 쌍을 이루어 각각 한 방향을 나타낸다.

API에서 읽어 온 단일 엔티티에 포함된 관계는 다음과 같은 모습일 수 있다.

```js
{
  // ...
  "relations": [
    {
      "type": "ownedBy",
      "targetRef": "group:default/dev.infra"
    }
  ],
  "spec": {
    "owner": "dev.infra",
    // ...
  }
}
```

관계의 필드는 다음과 같다.

| 필드        | 타입   | 설명                                                                       |
| ----------- | ------ | -------------------------------------------------------------------------- |
| `targetRef` | String | 관계의 반대편 끝을 가리키는 완전한 [엔티티 참조](references.md)            |
| `type`      | String | 소스 엔티티에서 대상 엔티티로 향하는 관계의 유형                           |
| `metadata`  | Object | 향후 사용을 위해 예약됨                                                    |

엔티티 디스크립터 YAML 파일에는 이 필드가 들어가지 않는다. 대신 카탈로그
프로세서가 엔티티 디스크립터 데이터와 그 주변을 분석해 관계를 추론하고, 카탈로그에서
읽어 오는 엔티티에 그 관계를 붙인다.

관계가 생성되면 그 데이터에 대해서는 관계를 신뢰할 수 있는 원본으로 보아야 한다.
위 예시에서 플러그인이 엔티티의 소유자를 알아내려면 `spec.owner`보다 관계를
사용하는 편이 낫다. 소유자를 YAML에서 아예 가져오지 않았을 수도 있기 때문이다.
예를 들어 근처의 CODEOWNERS 파일에서 가져왔을 수도 있다. 또한 `spec.owner`는
축약된 형태이며, 의미가 함께 따라붙을 수 있다(예: 지정하지 않으면 기본 `kind`가
`Group`).

잘 알려진 관계나 일반적인 관계와 그 의미의 목록은
[잘 알려진 관계 절](well-known-relations.md)을 참고한다.

<a id="common-to-all-kinds-status"></a>

## 모든 `kind` 공통: 상태

`status` 루트 오브젝트는 엔티티의 현재 상태나 건강 상태에 관한 읽기 전용 상태
집합이다. 상태는 [잘 알려진 상태 절](well-known-statuses.md)에서 설명한다.

현재 정의된 필드는 `items` 배열뿐이다. 배열의 각 항목에는 특정 시스템의 관점에서
본 엔티티 상태의 한 측면을 기술하는 특정 데이터 구조가 들어 있다. 여러 시스템이
각자의 `type` 키로 이 배열에 항목을 넣을 수 있다.

현재 이 필드의 주된 유스케이스는 카탈로그 자체의 수집 프로세스가 오류와 경고
정보를 사용자에게 전달하는 것이다.

API에서 읽어 온 단일 엔티티에 포함된 상태 필드는 다음과 같은 모습일 수 있다.

```js
{
  // ...
  "status": {
    "items": [
      {
        "type": "backstage.io/catalog-processing",
        "level": "error",
        "message": "NotFoundError: File not found",
        "error": {
          "name": "NotFoundError",
          "message": "File not found",
          "stack": "..."
        }
      }
    ]
  },
  "spec": {
    // ...
  }
}
```

상태 항목의 필드는 다음과 같다.

| 필드      | 타입   | 설명                                                                                             |
| --------- | ------ | ------------------------------------------------------------------------------------------------ |
| `type`    | String | 소스별 고유 키인 상태 유형. 각 유형은 배열에 두 번 이상 나타날 수 있다.                          |
| `level`   | String | 상태 항목의 수준·심각도: 'info', 'warning, 'error' 중 하나                                       |
| `message` | String | 사람이 읽도록 상태를 설명하는 짧은 메시지                                                        |
| `error`   | Object | 상태와 관련된, 직렬화된 오류 오브젝트(선택)                                                      |

`type`은 임의의 문자열이지만, 조직 내부에서만 쓰는 것이 아닌 유형에는 충돌을
피하도록 네임스페이스를 붙이기를 권장한다. 예를 들어 Backstage 코어 프로세스가
내보내는 유형에는 위 예시처럼 `backstage.io/` 접두사가 붙는다.

엔티티 디스크립터 YAML 파일에는 `status` 루트 키가 들어가지 않는다. 대신 카탈로그
프로세서가 엔티티 디스크립터 데이터와 그 주변을 분석해 상태 항목을 추론하고,
카탈로그에서 읽어 오는 엔티티에 그 항목을 붙인다.

잘 알려진 상태 유형이나 일반적인 상태 유형의 목록은
[잘 알려진 상태 절](well-known-statuses.md)을 참고한다.

<a id="kind-component"></a>

## `kind`: Component

다음 엔티티 `kind`를 기술한다.

| 필드         | 값                      |
| ------------ | ----------------------- |
| `apiVersion` | `backstage.io/v1alpha1` |
| `kind`       | `Component`             |

Component는 소프트웨어 컴포넌트를 기술한다. 보통 컴포넌트를 이루는 소스 코드와
밀접하게 연결되어 있으며, 개발자가 "소프트웨어 단위"로 여길 만한 것이어야 한다.
대개 별도로 배포하거나 링크할 수 있는 아티팩트가 있다.

이 `kind`의 디스크립터 파일은 다음과 같은 모습일 수 있다.

```yaml
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: artist-web
  description: The place to be, for great artists
spec:
  type: website
  lifecycle: production
  owner: artist-relations-team
  system: artist-engagement-portal
  dependsOn:
    - resource:default/artists-db
  dependencyOf:
    - component:default/artist-web-lookup
  providesApis:
    - artist-api
```

이 `kind`는 [공통 엔벨로프 메타데이터](#common-to-all-kinds-the-metadata) 구조에
더해 다음 구조를 가진다.

### `apiVersion`과 `kind` [필수]

각각 정확히 `backstage.io/v1alpha1`과 `Component`다.

<a id="spectype-required"></a>

### `spec.type` [필수]

컴포넌트의 유형을 나타내는 문자열이다(예: `website`). 이 필드는 필수다.

소프트웨어 카탈로그는 어떤 유형 값이든 받아들이지만, 조직은 이에 대한 적절한 분류
체계를 세우는 데 각별히 신경 써야 한다. Backstage 자체를 포함한 도구는 이 필드를
읽고 값에 따라 다르게 동작할 수 있다. 예를 들어 website 유형 컴포넌트는 Backstage
인터페이스에서 웹사이트 전용 도구를 보여 줄 수 있다.

현재 이 필드의 잘 알려진 일반적인 값은 다음과 같다.

- `service` - 백엔드 서비스로, 보통 API를 노출한다
- `website` - 웹사이트
- `library` - npm 모듈이나 Java 라이브러리 같은 소프트웨어 라이브러리

<a id="speclifecycle-required"></a>

### `spec.lifecycle` [필수]

컴포넌트의 라이프사이클 상태다(예: `production`). 이 필드는 필수다.

소프트웨어 카탈로그는 어떤 라이프사이클 값이든 받아들이지만, 조직은 이에 대한
적절한 분류 체계를 세우는 데 각별히 신경 써야 한다.

현재 이 필드의 잘 알려진 일반적인 값은 다음과 같다.

- `experimental` - 실험 단계이거나 운영 전 초기 단계인 컴포넌트. 사용자가 더
  자리 잡은 다른 컴포넌트보다 이것을 선호하지 않을 수 있다는 것, 또는 신뢰성
  보장이 낮거나 없다는 것을 나타낸다
- `production` - 자리 잡았고 소유자가 있으며 유지 관리되는 컴포넌트
- `deprecated` - 라이프사이클이 끝나 가며 나중에 사라질 수 있는 컴포넌트

### `spec.owner` [필수]

컴포넌트 소유자를 가리키는 [엔티티 참조](references.md#string-references)다(예:
`artist-relations-team`). 이 필드는 필수다.

Backstage에서 컴포넌트의 소유자는 그 컴포넌트에 최종 책임을 지고, 개발하고 유지
관리할 권한과 역량이 있는 단일 엔티티(보통 팀)다. 문제가 생기거나 기능을 요청할
때 연락할 대상이 된다. 이 필드의 주된 목적은 Backstage에서 표시하는 것이다.
카탈로그 항목을 보는 사람이 이 컴포넌트가 누구의 것인지 알 수 있게 하려는 것이다.
예를 들어 런타임 시스템에서 인가를 부여하는 자동화 프로세스에 쓰기 위한 것은
아니다. 컴포넌트를 함께 개발하거나 손대는 사람이 더 있을 수 있지만, 최종 소유자는
언제나 하나다.

| [`kind`](#apiversion-and-kind-required)                | 기본 [`namespace`](#namespace-optional)    | 생성되는 [관계](well-known-relations.md) 유형                                   |
| ------------------------------------------------------ | ------------------------------------------ | ------------------------------------------------------------------------------- |
| [`Group`](#kind-group)(기본값), [`User`](#kind-user)   | 이 엔티티와 같음, 보통 `default`           | [`ownedBy`와 그 역방향 `ownerOf`](well-known-relations.md#ownedby-and-ownerof)  |

### `spec.system` [선택]

컴포넌트가 속한 시스템을 가리키는 [엔티티 참조](references.md#string-references)다
(예: `artist-engagement-portal`). 이 필드는 선택 사항이다.

| [`kind`](#apiversion-and-kind-required) | 기본 [`namespace`](#namespace-optional)    | 생성되는 [관계](well-known-relations.md) 유형                                 |
| --------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------- |
| [`System`](#kind-system)(기본값)        | 이 엔티티와 같음, 보통 `default`           | [`partOf`와 그 역방향 `hasPart`](well-known-relations.md#partof-and-haspart)  |

### `spec.subcomponentOf` [선택]

이 컴포넌트가 일부를 이루는 다른 컴포넌트를 가리키는
[엔티티 참조](references.md#string-references)다(예: `spotify-ios-app`). 이 필드는
선택 사항이다.

| [`kind`](#apiversion-and-kind-required)  | 기본 [`namespace`](#namespace-optional)    | 생성되는 [관계](well-known-relations.md) 유형                                 |
| ---------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------- |
| [`Component`](#kind-component)(기본값)   | 이 엔티티와 같음, 보통 `default`           | [`partOf`와 그 역방향 `hasPart`](well-known-relations.md#partof-and-haspart)  |

### `spec.providesApis` [선택]

컴포넌트가 제공하는 API를 가리키는 [엔티티 참조](references.md#string-references)의
배열이다(예: `artist-api`). 이 필드는 선택 사항이다.

| [`kind`](#apiversion-and-kind-required) | 기본 [`namespace`](#namespace-optional)    | 생성되는 [관계](well-known-relations.md) 유형                                                       |
| --------------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| [`API`](#kind-api)(기본값)              | 이 엔티티와 같음, 보통 `default`           | [`providesApi`와 그 역방향 `apiProvidedBy`](well-known-relations.md#providesapi-and-apiprovidedby)  |

### `spec.consumesApis` [선택]

컴포넌트가 사용하는 API를 가리키는 [엔티티 참조](references.md#string-references)의
배열이다(예: `artist-api`). 이 필드는 선택 사항이다.

| [`kind`](#apiversion-and-kind-required) | 기본 [`namespace`](#namespace-optional)    | 생성되는 [관계](well-known-relations.md) 유형                                                       |
| --------------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| [`API`](#kind-api)(기본값)              | 이 엔티티와 같음, 보통 `default`           | [`consumesApi`와 그 역방향 `apiConsumedBy`](well-known-relations.md#consumesapi-and-apiconsumedby)  |

### `spec.dependsOn` [선택]

컴포넌트가 의존하는 컴포넌트와 리소스를 가리키는
[엔티티 참조](references.md#string-references)의 배열이다(예: `artists-db`). 이
필드는 선택 사항이다.

| [`kind`](#apiversion-and-kind-required) | 기본 [`namespace`](#namespace-optional)    | 생성되는 [관계](well-known-relations.md) 유형                                                 |
| --------------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------- |
| [`Component`](#kind-component)          | 이 엔티티와 같음, 보통 `default`           | [`dependsOn`과 그 역방향 `dependencyOf`](well-known-relations.md#dependson-and-dependencyof)  |
| [`Resource`](#kind-resource)            | 이 엔티티와 같음, 보통 `default`           | [`dependsOn`과 그 역방향 `dependencyOf`](well-known-relations.md#dependson-and-dependencyof)  |

### `spec.dependencyOf` [선택]

이 컴포넌트에 의존하는 컴포넌트와 리소스를 가리키는
[엔티티 참조](references.md#string-references)의 배열이다(예: `artist-web-lookup`).
이 필드는 선택 사항이다.

| [`kind`](#apiversion-and-kind-required) | 기본 [`namespace`](#namespace-optional)    | 생성되는 [관계](well-known-relations.md) 유형                                                 |
| --------------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------- |
| [`Component`](#kind-component)          | 이 엔티티와 같음, 보통 `default`           | [`dependencyOf`와 그 역방향 `dependsOn`](well-known-relations.md#dependson-and-dependencyof)  |
| [`Resource`](#kind-resource)            | 이 엔티티와 같음, 보통 `default`           | [`dependencyOf`와 그 역방향 `dependsOn`](well-known-relations.md#dependson-and-dependencyof)  |

<a id="kind-template"></a>

## `kind`: Template

다음 엔티티 `kind`를 기술한다.

| 필드         | 값                     |
| ------------ | ---------------------- |
| `apiVersion` | `backstage.io/v1beta2` |
| `kind`       | `Template`             |

템플릿 정의는 스캐폴딩 마법사의 프론트엔드 부분에 렌더링되는 파라미터와, 그
컴포넌트를 스캐폴딩할 때 실행되는 단계를 함께 기술한다.

이 `kind`의 디스크립터 파일은 다음과 같은 모습일 수 있다.

```yaml
apiVersion: backstage.io/v1beta2
kind: Template
# 템플릿 자체에 대한 메타데이터
metadata:
  name: v1beta2-demo
  title: Test Action template
  description: scaffolder v1beta2 template demo
  annotations:
    backstage.io/time-saved: PT4H
spec:
  owner: backstage/techdocs-core
  type: service

  # 프론트엔드에서 폼 입력과 함께 렌더링되는 단계
  parameters:
    - title: Fill in some steps
      required:
        - name
      properties:
        name:
          title: Name
          type: string
          description: Unique name of the component
          ui:autofocus: true
          ui:options:
            rows: 5
    - title: Choose a location
      required:
        - repoUrl
      properties:
        repoUrl:
          title: Repository Location
          type: string
          ui:field: RepoUrlPicker
          ui:options:
            allowedHosts:
              - github.com

  # 스캐폴더 백엔드에서 차례로 실행되는 단계
  steps:
    - id: fetch-base
      name: Fetch Base
      action: fetch:template
      input:
        url: ./template
        values:
          name: '{{ parameters.name }}'

    - id: fetch-docs
      name: Fetch Docs
      action: fetch:plain
      input:
        targetPath: ./community
        url: https://github.com/backstage/community/tree/main/backstage-community-sessions

    - id: publish
      name: Publish
      action: publish:github
      input:
        description: 'This is {{ parameters.name }}'
        repoUrl: '{{ parameters.repoUrl }}'

    - id: register
      name: Register
      action: catalog:register
      input:
        repoContentsUrl: {{ steps['publish'].output.repoContentsUrl }}
        catalogInfoPath: '/catalog-info.yaml'
```

이 `kind`는 [공통 엔벨로프 메타데이터](#common-to-all-kinds-the-metadata) 구조에
더해 다음 구조를 가진다.

### `apiVersion`과 `kind` [필수]

각각 정확히 `backstage.io/v1beta2`와 `Template`이다.

### `metadata.tags` [선택]

템플릿에 연결할 수 있는 문자열 목록이다(예: `['recommended', 'react']`).

이 목록은 프론트엔드에서 사용자에게도 표시되므로, 이 태그로 템플릿을 검색하거나
묶을 수 있다.

### `metadata.annotations.[backstage.io/time-saved]` [선택]

누군가 이 템플릿을 사용할 때 절약되는 대략적인 시간을 나타내는 ISO 8601 기간
값이다(예: "8시간 절약"은 `PT8H`, "15분 절약"은 `PT15M`).

`backstage.io/source-template` 어노테이션이나 분석 데이터와 함께 써서 Scaffolder
플러그인 사용으로 절약된 시간을 계산할 수 있다.

### `spec.type` [필수]

템플릿이 생성하는 컴포넌트의 유형이다(예: `website`). 템플릿을 필터링하는 데 쓰이며,
템플릿이 생성하는 Component의 [spec.type](#spectype-required)과 일치하는 것이
이상적이다.

### `spec.parameters` [필수]

`parameters` 키에 대한 자세한 내용은
[여기](../software-templates/writing-templates.md)에서 볼 수 있다.

### `spec.steps` [필수]

`steps` 키에 대한 자세한 내용은
[여기](../software-templates/writing-templates.md)에서 볼 수 있다.

### `spec.owner` [선택]

템플릿 소유자를 가리키는 [엔티티 참조](references.md#string-references)다(예:
`artist-relations-team`). 이 필드는 필수다.

Backstage에서 Template의 소유자는 그 Template에 최종 책임을 지고, 개발하고 유지
관리할 권한과 역량이 있는 단일 엔티티(보통 팀)다. 문제가 생기거나 기능을 요청할
때 연락할 대상이 된다. 이 필드의 주된 목적은 Backstage에서 표시하는 것이다.
카탈로그 항목을 보는 사람이 이 Template이 누구의 것인지 알 수 있게 하려는 것이다.
예를 들어 런타임 시스템에서 인가를 부여하는 자동화 프로세스에 쓰기 위한 것은
아니다. Template을 함께 개발하거나 손대는 사람이 더 있을 수 있지만, 최종 소유자는
언제나 하나다.

| [`kind`](#apiversion-and-kind-required)                | 기본 [`namespace`](#namespace-optional)    | 생성되는 [관계](well-known-relations.md) 유형                                   |
| ------------------------------------------------------ | ------------------------------------------ | ------------------------------------------------------------------------------- |
| [`Group`](#kind-group)(기본값), [`User`](#kind-user)   | 이 엔티티와 같음, 보통 `default`           | [`ownedBy`와 그 역방향 `ownerOf`](well-known-relations.md#ownedby-and-ownerof)  |

<a id="kind-api"></a>

## `kind`: API

다음 엔티티 `kind`를 기술한다.

| 필드         | 값                      |
| ------------ | ----------------------- |
| `apiVersion` | `backstage.io/v1alpha1` |
| `kind`       | `API`                   |

API는 컴포넌트가 노출할 수 있는 인터페이스를 기술한다. API는
[OpenAPI](https://swagger.io/specification/),
[AsyncAPI](https://www.asyncapi.com/docs/reference/specification/latest),
[GraphQL](https://graphql.org/learn/schema/),
[gRPC](https://developers.google.com/protocol-buffers) 등 여러 형식으로 정의할 수
있다.

이 `kind`의 디스크립터 파일은 다음과 같은 모습일 수 있다.

```yaml
apiVersion: backstage.io/v1alpha1
kind: API
metadata:
  name: artist-api
  description: Retrieve artist details
spec:
  type: openapi
  lifecycle: production
  owner: artist-relations-team
  system: artist-engagement-portal
  definition: |
    openapi: "3.0.0"
    info:
      version: 1.0.0
      title: Artist API
      license:
        name: MIT
    servers:
      - url: http://artist.spotify.net/v1
    paths:
      /artists:
        get:
          summary: List all artists
    ...
```

이 `kind`는 [공통 엔벨로프 메타데이터](#common-to-all-kinds-the-metadata) 구조에
더해 다음 구조를 가진다.

### `apiVersion`과 `kind` [필수]

각각 정확히 `backstage.io/v1alpha1`과 `API`다.

### `spec.type` [필수]

API 정의의 유형을 나타내는 문자열이다(예: `openapi`). 이 필드는 필수다.

소프트웨어 카탈로그는 어떤 유형 값이든 받아들이지만, 조직은 이에 대한 적절한 분류
체계를 세우는 데 각별히 신경 써야 한다. Backstage 자체를 포함한 도구는 이 필드를
읽고 값에 따라 다르게 동작할 수 있다. 예를 들어 OpenAPI 유형 API는 Backstage
인터페이스에서 OpenAPI 뷰어 도구로 표시될 수 있다.

현재 이 필드의 잘 알려진 일반적인 값은 다음과 같다.

- `openapi` - [OpenAPI](https://swagger.io/specification/) 버전 2 또는 버전 3
  스펙을 기반으로 한 YAML이나 JSON 형식의 API 정의
- `asyncapi` -
  [AsyncAPI](https://www.asyncapi.com/docs/reference/specification/latest) 버전 2
  또는 버전 3 스펙을 기반으로 한 API 정의
- `graphql` - [GraphQL](https://graphql.org/) 기반 API를 사용하기 위한
  [GraphQL 스키마](https://spec.graphql.org/) 기반 API 정의
- `grpc` - [gRPC](https://grpc.io/)와 함께 쓰는
  [Protocol Buffers](https://developers.google.com/protocol-buffers) 기반 API 정의

### `spec.lifecycle` [필수]

API의 라이프사이클 상태다(예: `production`). 이 필드는 필수다.

소프트웨어 카탈로그는 어떤 라이프사이클 값이든 받아들이지만, 조직은 이에 대한
적절한 분류 체계를 세우는 데 각별히 신경 써야 한다.

현재 이 필드의 잘 알려진 일반적인 값은 다음과 같다.

- `experimental` - 실험 단계이거나 운영 전 초기 단계인 API. 사용자가 더 자리
  잡은 다른 API보다 이것을 선호하지 않을 수 있다는 것, 또는 신뢰성 보장이 낮거나
  없다는 것을 나타낸다
- `production` - 자리 잡았고 소유자가 있으며 유지 관리되는 API
- `deprecated` - 라이프사이클이 끝나 가며 나중에 사라질 수 있는 API

### `spec.owner` [필수]

컴포넌트 소유자를 가리키는 [엔티티 참조](references.md#string-references)다(예:
`artist-relations-team`). 이 필드는 필수다.

Backstage에서 API의 소유자는 그 API에 최종 책임을 지고, 개발하고 유지 관리할
권한과 역량이 있는 단일 엔티티(보통 팀)다. 문제가 생기거나 기능을 요청할 때
연락할 대상이 된다. 이 필드의 주된 목적은 Backstage에서 표시하는 것이다.
카탈로그 항목을 보는 사람이 이 API가 누구의 것인지 알 수 있게 하려는 것이다.
예를 들어 런타임 시스템에서 인가를 부여하는 자동화 프로세스에 쓰기 위한 것은
아니다. API를 함께 개발하거나 손대는 사람이 더 있을 수 있지만, 최종 소유자는
언제나 하나다.

| [`kind`](#apiversion-and-kind-required)                | 기본 [`namespace`](#namespace-optional)    | 생성되는 [관계](well-known-relations.md) 유형                                   |
| ------------------------------------------------------ | ------------------------------------------ | ------------------------------------------------------------------------------- |
| [`Group`](#kind-group)(기본값), [`User`](#kind-user)   | 이 엔티티와 같음, 보통 `default`           | [`ownedBy`와 그 역방향 `ownerOf`](well-known-relations.md#ownedby-and-ownerof)  |

### `spec.system` [선택]

API가 속한 시스템을 가리키는 [엔티티 참조](references.md#string-references)다(예:
`artist-engagement-portal`). 이 필드는 선택 사항이다.

| [`kind`](#apiversion-and-kind-required) | 기본 [`namespace`](#namespace-optional)    | 생성되는 [관계](well-known-relations.md) 유형                                 |
| --------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------- |
| [`System`](#kind-system)(기본값)        | 이 엔티티와 같음, 보통 `default`           | [`partOf`와 그 역방향 `hasPart`](well-known-relations.md#partof-and-haspart)  |

### `spec.definition` [필수]

`spec.type`이 정한 형식에 따른 API 정의다. 이 필드는 필수다.

**참고:** `spec.definition` 안에 API의 기본 URL을 반드시 지정하자. 지정하지 않으면
일부 위젯(OpenAPI 등)은 Backstage 인스턴스의 기본 URL로 대체한다. 다음은 형식별로
API 기본 URL을 지정하는 예시다.

- [OpenAPI 3.x - `server` 필드 사용](https://swagger.io/docs/specification/v3_0/api-host-and-base-path/#:~:text=All%20API%20endpoints%20are%20relative,.com%2Fv1%2Fusers%20.&text=In%20OpenAPI%203.0%2C%20you%20use,base%20URLs%20for%20your%20API.)
- [OpenAPI 2.0 (Swagger) — `host`, `basePath`, `schemes` 사용](https://swagger.io/docs/specification/v2_0/api-host-and-base-path/)
- [AsyncAPI - `server` 필드 사용](https://www.asyncapi.com/docs/concepts/asyncapi-document/structure#servers-field)

<a id="kind-group"></a>

## `kind`: Group

다음 엔티티 `kind`를 기술한다.

| 필드         | 값                      |
| ------------ | ----------------------- |
| `apiVersion` | `backstage.io/v1alpha1` |
| `kind`       | `Group`                 |

그룹은 팀, 사업부, 관심 그룹처럼 느슨하게 모인 사람들 같은 조직 단위를 기술한다.
이 그룹의 구성원은 카탈로그에서 [`User`](#kind-user) `kind`로 모델링한다.

이 `kind`의 디스크립터 파일은 다음과 같은 모습일 수 있다.

```yaml
apiVersion: backstage.io/v1alpha1
kind: Group
metadata:
  name: infrastructure
  description: The infra business unit
spec:
  type: business-unit
  profile:
    displayName: Infrastructure
    email: infrastructure@example.com
    picture: https://example.com/groups/bu-infrastructure.jpeg
  parent: ops
  children: [backstage, other]
  members: [jdoe]
```

이 `kind`는 [공통 엔벨로프 메타데이터](#common-to-all-kinds-the-metadata) 구조에
더해 다음 구조를 가진다.

### `apiVersion`과 `kind` [필수]

각각 정확히 `backstage.io/v1alpha1`과 `Group`이다.

### `spec.type` [필수]

그룹의 유형을 나타내는 문자열이다(예: `team`). 현재 이 필드에 강제되는 값 집합은
없으므로, 도입 조직이 조직 계층에 맞는 명명 체계를 직접 고르면 된다.

이 필드에 흔히 쓰일 수 있는 값은 다음과 같다.

- `team`
- `business-unit`
- `product-area`
- `root` - 원한다면 계층의 공통 가상 루트로 사용

### `spec.profile` [선택]

그룹에 대한 선택적인 프로필 정보로, 주로 표시 용도다. 이 구조의 모든 필드도 선택
사항이다. 이메일은 그룹이 연락용으로 쓰고 싶어 하는 그룹 이메일 같은 것이다.
사진은 그룹을 대표하는 이미지를 가리키는 URL이며, 브라우저가 가져와 그룹 페이지
등에 렌더링할 수 있어야 한다.

프로필의 필드는 다음과 같다.

| 필드                     | 타입   | 설명                                                           |
| ------------------------ | ------ | -------------------------------------------------------------- |
| `displayName`(선택)      | String | 사람이 읽을 수 있는 그룹 이름                                  |
| `email`(선택)            | String | 그룹이 연락용으로 쓰고 싶어 하는 이메일                        |
| `picture`(선택)          | String | 그룹을 대표하는 이미지를 가리키는 URL                          |

### `spec.parent` [선택]

계층에서 바로 위의 부모 그룹이 있다면 그 그룹이다. 모든 그룹에 부모가 있어야 하는
것은 아니며, 카탈로그는 루트가 여러 개인 계층을 지원한다. 하지만 그룹에 부모가 둘
이상 있을 수는 없다.

이 필드는
[엔티티 참조](https://backstage.io/docs/features/software-catalog/references)다.

| [`kind`](#apiversion-and-kind-required) | 기본 [`namespace`](#namespace-optional)    | 생성되는 [관계](well-known-relations.md) 유형                                     |
| --------------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------- |
| [`Group`](#kind-group)(기본값)          | 이 엔티티와 같음, 보통 `default`           | [`childOf`와 그 역방향 `parentOf`](well-known-relations.md#parentof-and-childof)  |

### `spec.children` [필수]

계층에서 이 그룹의 바로 아래 자식 그룹(`parent` 필드가 이 그룹을 가리키는 그룹)이다.
목록은 반드시 있어야 하지만, 자식 그룹이 없으면 비어 있어도 된다. 항목의 순서는
보장되지 않는다.

이 배열의 항목은
[엔티티 참조](https://backstage.io/docs/features/software-catalog/references)다.

| [`kind`](#apiversion-and-kind-required) | 기본 [`namespace`](#namespace-optional)    | 생성되는 [관계](well-known-relations.md) 유형                                     |
| --------------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------- |
| [`Group`](#kind-group)(기본값)          | 이 엔티티와 같음, 보통 `default`           | [`parentOf`와 그 역방향 `childOf`](well-known-relations.md#parentof-and-childof)  |

### `spec.members` [선택]

이 그룹의 직접 구성원인 사용자다. 항목의 순서는 보장되지 않는다.

이 배열의 항목은
[엔티티 참조](https://backstage.io/docs/features/software-catalog/references)다.

| [`kind`](#apiversion-and-kind-required) | 기본 [`namespace`](#namespace-optional)    | 생성되는 [관계](well-known-relations.md) 유형                                         |
| --------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------- |
| [`User`](#kind-user)(기본값)            | 이 엔티티와 같음, 보통 `default`           | [`hasMember`와 그 역방향 `memberOf`](well-known-relations.md#memberof-and-hasmember)  |

<a id="kind-user"></a>

## `kind`: User

다음 엔티티 `kind`를 기술한다.

| 필드         | 값                      |
| ------------ | ----------------------- |
| `apiVersion` | `backstage.io/v1alpha1` |
| `kind`       | `User`                  |

사용자는 직원, 계약자 같은 사람을 기술한다. 사용자는 카탈로그에서
[`Group`](#kind-group) 엔티티에 속한다.

카탈로그의 사용자 항목은 Backstage 생태계에서 인증이 동작하는 방식과 연결되어
있다. 이 개념에 대한 설명은 문서의 [인증](https://backstage.io/docs/auth) 절을
참고한다.

이 `kind`의 디스크립터 파일은 다음과 같은 모습일 수 있다.

```yaml
apiVersion: backstage.io/v1alpha1
kind: User
metadata:
  name: jdoe
spec:
  profile:
    displayName: Jenny Doe
    email: jenny-doe@example.com
    picture: https://example.com/staff/jenny-with-party-hat.jpeg
  memberOf: [team-b, employees]
```

이 `kind`는 [공통 엔벨로프 메타데이터](#common-to-all-kinds-the-metadata) 구조에
더해 다음 구조를 가진다.

### `apiVersion`과 `kind` [필수]

각각 정확히 `backstage.io/v1alpha1`과 `User`다.

### `spec.profile` [선택]

사용자에 대한 선택적인 프로필 정보로, 주로 표시 용도다. 이 구조의 모든 필드도
선택 사항이다. 이메일은 사용자가 연락용으로 쓰고 싶어 하는 주 이메일 같은 것이다.
사진은 사용자를 대표하는 이미지를 가리키는 URL이며, 브라우저가 가져와 프로필
페이지 등에 렌더링할 수 있어야 한다.

프로필의 필드는 다음과 같다.

| 필드                     | 타입   | 설명                                                          |
| ------------------------ | ------ | ------------------------------------------------------------- |
| `displayName`(선택)      | String | 사람이 읽을 수 있는 사용자 이름                               |
| `email`(선택)            | String | 사용자가 연락용으로 쓰고 싶어 하는 이메일                     |
| `picture`(선택)          | String | 사용자를 대표하는 이미지를 가리키는 URL                       |

### `spec.memberOf` [필수]

사용자가 직접 구성원으로 속한 그룹 목록이다(즉, 간접 구성원 관계는 여기에 나열하지
않는다). 목록은 반드시 있어야 하지만, 사용자가 어느 그룹에도 속하지 않으면 비어
있어도 된다. 항목의 순서는 보장되지 않는다.

이 배열의 항목은
[엔티티 참조](https://backstage.io/docs/features/software-catalog/references)다.

| [`kind`](#apiversion-and-kind-required) | 기본 [`namespace`](#namespace-optional)    | 생성되는 [관계](well-known-relations.md) 유형                                         |
| --------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------- |
| [`Group`](#kind-group)(기본값)          | 이 엔티티와 같음, 보통 `default`           | [`memberOf`와 그 역방향 `hasMember`](well-known-relations.md#memberof-and-hasmember)  |

<a id="kind-resource"></a>

## `kind`: Resource

다음 엔티티 `kind`를 기술한다.

| 필드         | 값                      |
| ------------ | ----------------------- |
| `apiVersion` | `backstage.io/v1alpha1` |
| `kind`       | `Resource`              |

Resource는 BigTable 데이터베이스, Pub/Sub 토픽, S3 버킷, CDN처럼 시스템이
동작하는 데 필요한 인프라를 기술한다. 리소스를 컴포넌트, 시스템과 함께 모델링하면
리소스 사용 현황을 시각화하고 그에 맞는 도구를 만들 수 있다.

이 `kind`의 디스크립터 파일은 다음과 같은 모습일 수 있다.

```yaml
apiVersion: backstage.io/v1alpha1
kind: Resource
metadata:
  name: artists-db
  description: Stores artist details
spec:
  type: database
  owner: artist-relations-team
  system: artist-engagement-portal
```

이 `kind`는 [공통 엔벨로프 메타데이터](#common-to-all-kinds-the-metadata) 구조에
더해 다음 구조를 가진다.

### `apiVersion`과 `kind` [필수]

각각 정확히 `backstage.io/v1alpha1`과 `Resource`다.

### `spec.owner` [필수]

리소스 소유자를 가리키는 [엔티티 참조](references.md#string-references)다(예:
`artist-relations-team`). 이 필드는 필수다.

Backstage에서 리소스의 소유자는 그 리소스에 최종 책임을 지고, 개발하고 유지
관리할 권한과 역량이 있는 단일 엔티티(보통 팀)다. 문제가 생기거나 기능을 요청할
때 연락할 대상이 된다. 이 필드의 주된 목적은 Backstage에서 표시하는 것이다.
카탈로그 항목을 보는 사람이 이 리소스가 누구의 것인지 알 수 있게 하려는 것이다.
예를 들어 런타임 시스템에서 인가를 부여하는 자동화 프로세스에 쓰기 위한 것은
아니다. 리소스를 함께 관리하거나 손대는 사람이 더 있을 수 있지만, 최종 소유자는
언제나 하나다.

| [`kind`](#apiversion-and-kind-required)                | 기본 [`namespace`](#namespace-optional)    | 생성되는 [관계](well-known-relations.md) 유형                                   |
| ------------------------------------------------------ | ------------------------------------------ | ------------------------------------------------------------------------------- |
| [`Group`](#kind-group)(기본값), [`User`](#kind-user)   | 이 엔티티와 같음, 보통 `default`           | [`ownedBy`와 그 역방향 `ownerOf`](well-known-relations.md#ownedby-and-ownerof)  |

<a id="spectype-required-4"></a>

### `spec.type` [필수]

리소스의 유형을 나타내는 문자열이다(예: `database`). 이 필드는 필수다. 현재 이
필드에 강제되는 값 집합은 없으므로, 도입 조직이 기술 스택에서 쓰는 리소스에 맞는
명명 체계를 직접 고르면 된다.

이 필드에 흔히 쓰일 수 있는 값은 다음과 같다.

- `database`
- `s3-bucket`
- `kubernetes-cluster`

### `spec.system` [선택]

리소스가 속한 시스템을 가리키는 [엔티티 참조](references.md#string-references)다
(예: `artist-engagement-portal`). 이 필드는 선택 사항이다.

| [`kind`](#apiversion-and-kind-required) | 기본 [`namespace`](#namespace-optional)    | 생성되는 [관계](well-known-relations.md) 유형                                 |
| --------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------- |
| [`System`](#kind-system)(기본값)        | 이 엔티티와 같음, 보통 `default`           | [`partOf`와 그 역방향 `hasPart`](well-known-relations.md#partof-and-haspart)  |

### `spec.dependsOn` [선택]

리소스가 의존하는 컴포넌트와 리소스를 가리키는
[엔티티 참조](references.md#string-references)의 배열이다(예: `artist-lookup`).
이 필드는 선택 사항이다.

| [`kind`](#apiversion-and-kind-required) | 기본 [`namespace`](#namespace-optional)    | 생성되는 [관계](well-known-relations.md) 유형                                                 |
| --------------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------- |
| [`Component`](#kind-component)          | 이 엔티티와 같음, 보통 `default`           | [`dependsOn`과 그 역방향 `dependencyOf`](well-known-relations.md#dependson-and-dependencyof)  |
| [`Resource`](#kind-resource)            | 이 엔티티와 같음, 보통 `default`           | [`dependsOn`과 그 역방향 `dependencyOf`](well-known-relations.md#dependson-and-dependencyof)  |

### `spec.dependencyOf` [선택]

이 리소스에 의존하는 컴포넌트와 리소스를 가리키는
[엔티티 참조](references.md#string-references)의 배열이다(예: `artist-lookup`).
이 필드는 선택 사항이다.

| [`kind`](#apiversion-and-kind-required) | 기본 [`namespace`](#namespace-optional)    | 생성되는 [관계](well-known-relations.md) 유형                                                 |
| --------------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------- |
| [`Component`](#kind-component)          | 이 엔티티와 같음, 보통 `default`           | [`dependencyOf`와 그 역방향 `dependsOn`](well-known-relations.md#dependson-and-dependencyof)  |
| [`Resource`](#kind-resource)            | 이 엔티티와 같음, 보통 `default`           | [`dependencyOf`와 그 역방향 `dependsOn`](well-known-relations.md#dependson-and-dependencyof)  |

<a id="kind-system"></a>

## `kind`: System

다음 엔티티 `kind`를 기술한다.

| 필드         | 값                      |
| ------------ | ----------------------- |
| `apiVersion` | `backstage.io/v1alpha1` |
| `kind`       | `System`                |

시스템은 리소스와 컴포넌트의 모음이다. 시스템은 API를 하나 이상 노출하거나 사용할
수 있다. 시스템은 하나의 추상화 수준으로, 잠재적인 사용자가 모든 컴포넌트의 세부
사항을 지나치게 자세히 들여다보지 않고도 노출된 기능을 파악할 수 있게 해 준다.
또한 소유 팀이 공개할 아티팩트와 API를 결정할 수 있게 해 준다.

이 `kind`의 디스크립터 파일은 다음과 같은 모습일 수 있다.

```yaml
apiVersion: backstage.io/v1alpha1
kind: System
metadata:
  name: artist-engagement-portal
  description: Handy tools to keep artists in the loop
spec:
  owner: artist-relations-team
  domain: artists
```

이 `kind`는 [공통 엔벨로프 메타데이터](#common-to-all-kinds-the-metadata) 구조에
더해 다음 구조를 가진다.

### `apiVersion`과 `kind` [필수]

각각 정확히 `backstage.io/v1alpha1`과 `System`이다.

### `spec.owner` [필수]

시스템 소유자를 가리키는 [엔티티 참조](references.md#string-references)다(예:
`artist-relations-team`). 이 필드는 필수다.

Backstage에서 시스템의 소유자는 그 시스템에 최종 책임을 지고, 개발하고 유지
관리할 권한과 역량이 있는 단일 엔티티(보통 팀)다. 문제가 생기거나 기능을 요청할
때 연락할 대상이 된다. 이 필드의 주된 목적은 Backstage에서 표시하는 것이다.
카탈로그 항목을 보는 사람이 이 시스템이 누구의 것인지 알 수 있게 하려는 것이다.
예를 들어 런타임 시스템에서 인가를 부여하는 자동화 프로세스에 쓰기 위한 것은
아니다. 시스템을 함께 개발하거나 손대는 사람이 더 있을 수 있지만, 최종 소유자는
언제나 하나다.

| [`kind`](#apiversion-and-kind-required)                | 기본 [`namespace`](#namespace-optional)    | 생성되는 [관계](well-known-relations.md) 유형                                   |
| ------------------------------------------------------ | ------------------------------------------ | ------------------------------------------------------------------------------- |
| [`Group`](#kind-group)(기본값), [`User`](#kind-user)   | 이 엔티티와 같음, 보통 `default`           | [`ownedBy`와 그 역방향 `ownerOf`](well-known-relations.md#ownedby-and-ownerof)  |

### `spec.domain` [선택]

시스템이 속한 도메인을 가리키는 [엔티티 참조](references.md#string-references)다
(예: `artists`). 이 필드는 선택 사항이다.

| [`kind`](#apiversion-and-kind-required) | 기본 [`namespace`](#namespace-optional)    | 생성되는 [관계](well-known-relations.md) 유형                                 |
| --------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------- |
| [`Domain`](#kind-domain)(기본값)        | 이 엔티티와 같음, 보통 `default`           | [`partOf`와 그 역방향 `hasPart`](well-known-relations.md#partof-and-haspart)  |

### `spec.type` [선택]

시스템의 유형이다. 현재 이 필드에 강제되는 값 집합은 없으므로, 도입 조직이
카탈로그 계층에 맞는 명명 체계를 직접 고르면 된다. 이 필드는 선택 사항이다.

이 필드에 흔히 쓰일 수 있는 값은 다음과 같다.

- `product`
- `service`
- `feature-set`

<a id="kind-domain"></a>

## `kind`: Domain

다음 엔티티 `kind`를 기술한다.

| 필드         | 값                      |
| ------------ | ----------------------- |
| `apiVersion` | `backstage.io/v1alpha1` |
| `kind`       | `Domain`                |

Domain은 용어, 도메인 모델, 비즈니스 목적, 문서를 공유하는, 즉 하나의 경계
컨텍스트(bounded context)를 이루는 시스템의 모음을 묶는다.

이 `kind`의 디스크립터 파일은 다음과 같은 모습일 수 있다.

```yaml
apiVersion: backstage.io/v1alpha1
kind: Domain
metadata:
  name: artists
  description: Everything about artists
spec:
  owner: artist-relations-team
  subdomainOf: audio-domain
```

이 `kind`는 [공통 엔벨로프 메타데이터](#common-to-all-kinds-the-metadata) 구조에
더해 다음 구조를 가진다.

### `apiVersion`과 `kind` [필수]

각각 정확히 `backstage.io/v1alpha1`과 `Domain`이다.

### `spec.owner` [필수]

도메인 소유자를 가리키는 [엔티티 참조](references.md#string-references)다(예:
`artist-relations-team`). 이 필드는 필수다.

Backstage에서 도메인의 소유자는 그 도메인에 최종 책임을 지고, 개발하고 유지
관리할 권한과 역량이 있는 단일 엔티티(보통 팀)다. 문제가 생기거나 기능을 요청할
때 연락할 대상이 된다. 이 필드의 주된 목적은 Backstage에서 표시하는 것이다.
카탈로그 항목을 보는 사람이 이 도메인이 누구의 것인지 알 수 있게 하려는 것이다.
예를 들어 런타임 시스템에서 인가를 부여하는 자동화 프로세스에 쓰기 위한 것은
아니다. 도메인을 함께 개발하거나 손대는 사람이 더 있을 수 있지만, 최종 소유자는
언제나 하나다.

| [`kind`](#apiversion-and-kind-required)                | 기본 [`namespace`](#namespace-optional)    | 생성되는 [관계](well-known-relations.md) 유형                                   |
| ------------------------------------------------------ | ------------------------------------------ | ------------------------------------------------------------------------------- |
| [`Group`](#kind-group)(기본값), [`User`](#kind-user)   | 이 엔티티와 같음, 보통 `default`           | [`ownedBy`와 그 역방향 `ownerOf`](well-known-relations.md#ownedby-and-ownerof)  |

### `spec.subdomainOf` [선택]

이 도메인이 일부를 이루는 다른 도메인을 가리키는
[엔티티 참조](references.md#string-references)다(예: `audio`). 이 필드는 선택
사항이다.

| [`kind`](#apiversion-and-kind-required) | 기본 [`namespace`](#namespace-optional)    | 생성되는 [관계](well-known-relations.md) 유형                                 |
| --------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------- |
| [`Domain`](#kind-domain)(기본값)        | 이 엔티티와 같음, 보통 `default`           | [`partOf`와 그 역방향 `hasPart`](well-known-relations.md#partof-and-haspart)  |

### `spec.type` [선택]

도메인의 유형이다. 현재 이 필드에 강제되는 값 집합은 없으므로, 도입 조직이
카탈로그 계층에 맞는 명명 체계를 직접 고르면 된다. 이 필드는 선택 사항이다.

이 필드에 흔히 쓰일 수 있는 값은 다음과 같다.

- `product-area`
- `product-group`
- `bundle`

<a id="kind-location"></a>

## `kind`: Location

다음 엔티티 `kind`를 기술한다.

| 필드         | 값                      |
| ------------ | ----------------------- |
| `apiVersion` | `backstage.io/v1alpha1` |
| `kind`       | `Location`              |

로케이션은 카탈로그 데이터를 찾을 다른 위치를 참조하는 표식이다.

이 `kind`의 디스크립터 파일은 다음과 같은 모습일 수 있다.

```yaml
apiVersion: backstage.io/v1alpha1
kind: Location
metadata:
  name: org-data
spec:
  type: url
  targets:
    - http://github.com/myorg/myproject/org-data-dump/catalog-info-staff.yaml
    - http://github.com/myorg/myproject/org-data-dump/catalog-info-consultants.yaml
```

이 `kind`는 [공통 엔벨로프 메타데이터](#common-to-all-kinds-the-metadata) 구조에
더해 다음 구조를 가진다.

### `apiVersion`과 `kind` [필수]

각각 정확히 `backstage.io/v1alpha1`과 `Location`이다.

### `spec` [필수]

`spec` 필드는 필수다. 최소한의 스펙은 빈 오브젝트여야 한다.

### `spec.type` [선택]

스펙에 지정한 대상에 공통인 단일 로케이션 유형이다. 생략하면 엔티티 데이터를
처음 읽어 들인 로케이션의 유형을 물려받는다. 예를 들어 `url` 유형 로케이션을
읽었더니 `spec.type`이 없는 `Location` `kind` 엔티티가 나왔다면, 그 엔티티가
참조하는 대상도 암묵적으로 `url` 유형이 된다. 이 동작은 유용하다. 상대 대상
경로(아래 참고)를 써서 디렉터리 구조로 계층을 정의할 수 있고, 그 계층을 `file`
로케이션으로 로컬 디스크에서 읽든 VCS에 올린 상태로 읽든 똑같이 동작하기 때문이다.

### `spec.target` [선택]

문자열로 된 단일 대상이다. (유형에 따라) 절대 경로나 URL일 수도 있고,
`./details/catalog-info.yaml` 같은 상대 경로일 수도 있다. 상대 경로는 이
Location 엔티티 자체의 위치를 기준으로 해석한다.

### `spec.targets` [선택]

문자열로 된 대상 목록이다. 모두 (유형에 따라) 절대 경로나 URL일 수도 있고,
`./details/catalog-info.yaml` 같은 상대 경로일 수도 있다. 상대 경로는 이 Location
엔티티 자체의 위치를 기준으로 해석한다.

### `spec.presence` [선택]

로케이션의 대상이 반드시 존재해야 하는지를 나타낸다. 지정하지 않으면 기본값은
`'required'`이고, `'optional'`로 지정할 수도 있다.
