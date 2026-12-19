---
title: "ADR009: 엔티티 참조"
slug: docs/architecture-decisions/adrs-adr009
description: 엔티티 참조에 관한 아키텍처 결정 기록(ADR) 로그
---

## 배경

카탈로그 파일 형식의 스펙은 [ADR002](./adr002-default-catalog-file-format.md)에
잘 설명되어 있지만, 카탈로그에서 다른 엔티티에 대한 참조를 어떻게 표현해야
하는지에 관한 안내는 없었다. 또한 Backstage 프론트엔드의 URL에서 엔티티를 어떻게
참조하는지를 두고도 혼란이 있었다.

[Issue 1947](https://github.com/backstage/backstage/issues/1947)에서 논의한 끝에
다음과 같이 결정했다.

## YAML 파일의 엔티티 참조

사람이 직접 작성하는, 이름으로 엔티티를 참조하는 텍스트 형식은 다음과 같다.
대괄호는 생략할 수 있음을 뜻한다.

```text
[<kind>:][<namespace>/]<name>
```

즉 한 부분에서 세 부분까지가 이 순서대로, 추가 인코딩 없이, 정확히 이 구분
문자로 이어진다. `kind`와 `namespace`의 생략 가능 여부는 맥락에 따라 다르며,
맥락에 따른 기본 대체값이 있을 수도 없을 수도 있다.

이 형식으로 충분하지 않거나, 기계가 만드는 교환 형식에서 이런 관계를 더 풍부하게
표현하고 싶다면 다음과 같은 중첩 구조를 사용할 수 있다.

```yaml
kind: <kind>
namespace: <namespace>
name: <name>
```

이 중 항상 필수인 것은 `name`뿐이다. `kind`와 `namespace`의 생략 가능 여부는
맥락에 따라 다르며, 맥락에 따른 기본 대체값이 있을 수도 없을 수도 있다. 이 구조에
들어갈 수 있는 그 밖의 모든 키 값은 향후 용도를 위해 예약되어 있다.

항상 유효한 전체 엔티티 이름을 표현하려는 시스템이나 사용자는 문자열 형식이든
복합 형식이든 세 부분을 모두 제공해야 한다.

형식에 관한 전체 설명은
[문서](https://backstage.io/docs/features/software-catalog/references)에서 볼 수 있다.

## URL의 엔티티 참조

Backstage 프론트엔드에서 이름으로 엔티티를 참조할 때, 참조를 담은 URL은 다음
형식을 따라야 한다.

```text
:namespace/:kind/:name
```

세 부분은 어떤 경우에도 모두 필수다. 엔티티가 `metadata.namespace`에
네임스페이스를 명시하지 않으면 카탈로그에서 `namespace`의 기본값은 문자열
`"default"`다.

따라서 엔티티 참조의 문자열 형식을 URL 세그먼트 하나로 쓰는 것은 권장하지 않는다.
URL에 안전하지 않은 문자를 쓰게 되어 위험과 혼란이 생길 수 있고, URL도 보기
흉해지기 때문이다.
