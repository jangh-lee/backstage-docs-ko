---
title: 엔티티 참조
description: 엔티티 사이의 참조를 표현하는 방법
---

엔티티는 다른 엔티티를 참조해야 하는 경우가 많다. 예를 들어
[Component](descriptor-format.md#kind-component) 엔티티는 Group 엔티티나 User
엔티티를 언급해 자신의 소유자를 선언할 수 있고, User 엔티티는 자신이 속한 Group
엔티티를 선언할 수 있다. 이 글에서는 yaml 엔티티 선언 파일에 이런 참조를 쓰는 방법을
설명한다.

카탈로그의 각 엔티티는
[kind](descriptor-format.md#apiversion-and-kind-required),
[네임스페이스](descriptor-format.md#namespace-optional),
[이름](descriptor-format.md#name-required)의 세 값으로 고유하게 식별된다. 하지만
이것을 모두 직접 입력하기는 번거롭다. 또 많은 경우 `kind`와 네임스페이스는 고정되어
있거나, 추론할 수 있거나, 적절한 기본값을 둘 수 있다. 그래서 카탈로그는 작성자를
돕기 위한 몇 가지 방법을 제공한다.

각 참조는 두 방식 중 하나로 표현할 수 있다. 간결한 문자열이나 복합 참조 구조다.

<a id="string-references"></a>

## 문자열 참조

가장 흔한 방식이며 거의 모든 상황에서 쓰인다.

문자열은 `[<kind>:][<namespace>/]<name>` 형식이다. 즉 별도 인코딩 없이 이 순서대로
한 부분에서 세 부분까지로 이루어진다.

- 선택 사항: `kind`와 그 뒤의 콜론
- 선택 사항: 네임스페이스와 그 뒤의 슬래시
- 이름

이름은 항상 필수다. 맥락에 따라 `kind`나 네임스페이스, 또는 둘 다 생략할 수 있다.
생략하면 어떤 값이 쓰일지는 맥락에 따라 다르며, 어디에 어떤 규칙이 적용되는지는 관련
문서에 명시되어야 한다.

엔티티 참조 문자열은 엔티티 식별자로 시스템 사이에 자주 전달된다. 이때 참조는 항상
완전해야 한다(세 부분을 모두 갖춰야 한다). 보내는 쪽은 참조를 항상 `en-US` 로케일의
소문자로 만들어야 하며, 이 작업을 자동으로 해 주는
[`stringifyEntityRef` 함수](https://backstage.io/api/stable/functions/_backstage_catalog-model.index.stringifyEntityRef.html)를
쓰는 것이 좋다. 받는 쪽은 이 규칙을 지키지 않는 송신자 때문에 생기는 문제를 피하도록
들어오는 참조를 대소문자 구분 없이 다뤄야 한다.

```yaml
# 예시:
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: petstore
  namespace: external-systems
  description: Petstore
spec:
  type: service
  lifecycle: experimental
  owner: group:pet-managers
  providesApis:
    - petstore
    - internal/streetlights
    - hello-world
```

`spec.owner` 필드는 참조다. 여기서는 사용자가 `group:pet-managers` 문자열을 주었다.
즉 `kind`는 `Group`이고, 네임스페이스는 생략되었으며, 이름은 `pet-managers`다. 이
맥락에서는 참조를 파싱하는 코드가 네임스페이스의 대체값으로 `default`를 쓰도록 정해져
있다. 따라서 카탈로그에 `kind`가 `Group`이고, 네임스페이스가 `default`이며(사실 이
값도 기본값이라 해당 엔티티의 yaml 파일에서 생략할 수 있다), 이름이 `pet-managers`인
다른 엔티티가 있을 것으로 기대한다.

`providesApis`의 항목도 참조다. 여기서는 어느 항목도 `kind`를 지정할 필요가 없다.
이 자리에서 지원하는 `kind`가 하나뿐임을 맥락으로 알 수 있기 때문이다. 두 번째 항목은
네임스페이스를 지정하지만 나머지는 지정하지 않는다. 이 맥락에서 기본값은 참조를 담은
엔티티와 같은 네임스페이스(여기서는 `external-systems`)다. 그래서 세 참조는 사실상
`api:external-systems/petstore`, `api:internal/streetlights`,
`api:external-systems/hello-world`로 확장된다. 카탈로그에는 이 참조와 일치하는 API
`kind` 엔티티 세 개가 있을 것으로 기대한다.

위에서 말한 축약(`kind`나 네임스페이스 생략)은 엔티티 입력 YAML 데이터에 _한해서만_
적용된다. 프로토콜, 저장 시스템, 또는 외부에서 엔티티를 가리킬 때 엔티티 참조는 항상
세 부분을 모두 갖춘다.

<a id="compound-references"></a>

## 복합 참조

참조를 더 장황하게 표현하는 방식으로, `kind`-네임스페이스-이름 세 값 각각을
오브젝트의 필드로 나타낸다. Backstage 코드에서 이 구조를 볼 수 있지만, 일반적으로
프로토콜이나 플러그인 사이, 외부 시스템과의 사이에서는 쓰지 않아야 한다. 그런 경우에는
문자열 형식을 쓰는 것이 좋다. 문자열 형식은 의미가 더 명확하고, 문자열일 뿐이라
전달하기도 쉽다.
