---
title: "ADR002: 기본 소프트웨어 카탈로그 파일 형식"
slug: docs/architecture-decisions/adrs-adr002
description: 기본 소프트웨어 카탈로그 파일 형식에 관한 아키텍처 결정 기록(ADR) 로그
---

## 배경

Backstage에는 모든 소프트웨어 컴포넌트 등을 추적하는 데 쓸 수 있는 소프트웨어
카탈로그 기능이 들어 있다. 카탈로그는 여러 소스의 데이터를 바탕으로 동작할 수
있는데, 패키지에 포함된 소스 중 하나는 사용자 정의 데이터베이스 기반 카탈로그다.
이 카탈로그는 원하는 버전 관리 시스템에 있는 작은 디스크립터 파일의 내용을
바탕으로 스스로를 자동 갱신할 수 있다. 개발자는 이 파일을 만들어 코드와 나란히
관리하고, 카탈로그 시스템은 그에 맞춰 반응한다.

이 ADR은 이 디스크립터 파일의 기본 형식을 설명한다.

### 영감

Spotify 내부에서는 자체 개발한 소프트웨어 카탈로그 시스템을 많이 사용하며, 이
시스템은 Backstage를 비롯한 인프라의 중요한 부분에서 핵심 역할을 한다. 그
카탈로그의 사용자 경험, 교훈, 일부 메타데이터를 오픈 소스 작업으로 옮겨 오고 있다.

여기서 설명하는 파일 형식은
[쿠버네티스 오브젝트 형식](https://kubernetes.io/docs/concepts/overview/working-with-objects/kubernetes-objects/)에서도
많은 영감을 받았다.

### 핵심 개념

디스크립터 파일은 여러 개이며, 각 파일의 위치(예: 버전 관리 시스템 안의 위치)는
모두 소프트웨어 카탈로그에 등록된다. 등록 방법은 이 문서에서 다루지 않는다.
Backstage 안에서 직접 등록할 수도 있고, CI/CD 파이프라인의 push 이벤트나 버전
관리 시스템의 웹훅 트리거 등으로 등록할 수도 있다.

각 파일은 [Backstage 시스템 모델](https://github.com/backstage/backstage/issues/390)에
따라 엔티티를 하나 이상 설명한다. 이 엔티티는 모두 공통 구조와 명명법을 따르며,
소프트웨어 카탈로그에 저장되어 그곳에서 조회할 수 있다.

엔티티는 서로 구별되는 이름을 가지며, 그 이름으로 서로를 참조할 수 있다.

## 형식

디스크립터 파일은 [YAML](https://yaml.org/spec/1.2/spec.html) 형식을 사용한다.
직접 작성할 수도 있고 자동화 도구로 만들 수도 있다. 각 파일은 (`---`로 구분된)
YAML 문서 여러 개로 이루어질 수 있으며, 문서 하나가 엔티티 하나를 설명한다.

다음은 임의의 데이터를 넣은 엔티티 정의 예시다.

```yaml
---
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: frobs-awesome
  description: |
    Backend service that implements the Frobs API, as defined
    in [the Frobs RFC](https://example.com/spec/frob.html).
  labels:
    system: frobs
    lifecycle: production
    example.com/service-discovery-name: frobsawesome
  annotations:
    circleci.com/project-slug: github/example-org/frobs-awesome
spec:
  type: service
```

루트 필드인 `apiVersion`, `kind`, `metadata`, `spec`은 <em>엔벨로프(envelope)</em>의
일부로, 모든 종류의 엔티티에 공통된 전체 구조를 정의한다. 마찬가지로 메타데이터
필드인 `name`, `namespace`, `labels`, `annotations`는 특별한 의미를 지니며, 예약된
용도와 고유한 형태가 있다.

이 필드의 자세한 내용은 아래를 참고한다.

## 엔벨로프

루트 엔벨로프 오브젝트의 구조는 다음과 같다.

### `apiVersion`과 `kind`

`kind`는 설명하는 엔티티의 상위 유형으로, 보통
[Backstage 시스템 모델](https://github.com/backstage/backstage/issues/390)에서 가져온다.
카탈로그의 첫 버전은 `Component` kind에 집중한다.

`apiVersion`은 이 파일이 기준으로 삼는 해당 엔티티의 스펙 형식 버전이다. 버전은
형식을 발전시켜 나가기 위해 쓰며, 파서는 `apiVersion`과 `kind`의 조합만으로
문서의 나머지 내용을 어떻게 해석할지 알 수 있어야 한다.

Backstage 전용 엔티티의 `apiVersion`에는 `backstage.io/` 접두사가 붙는다. 같은
구조를 공유하는 다른 종류의 오브젝트와 구별하기 위해서다. 예를 들어 이 스펙을
쿠버네티스 오브젝트 매니페스트와 함께 둘 때 의미가 있다.

카탈로그의 초기 버전에서는 형식이 아직 바뀔 수 있음을 알리기 위해
`backstage.io/v1alpha1` 같은 알파/베타 버전을 쓴다. 그 이후에는
`backstage.io/v1` 이상을 쓴다.

### `metadata`

엔티티에 관한 메타데이터, 즉 엔티티 스펙 자체에 직접 속하지 않는 정보를 담는
구조다. 이 구조의 자세한 내용은 아래를 참고한다.

### `spec`

엔티티를 설명하는 실제 스펙 데이터다.

`spec`의 정확한 구조는 `apiVersion`과 `kind`의 조합에 따라 달라지며, 어떤
kind에는 `spec`이 아예 없을 수도 있다. 특정 kind의 스펙 구조는 이 문서 뒷부분을
참고한다.

## 메타데이터

`metadata` 루트 필드의 중첩 구조는 다음과 같다.

### `name`

엔티티의 이름이다. 이 이름은 사람이 눈으로 엔티티를 알아보는 데도 쓰이고,
기계나 다른 컴포넌트가 엔티티를 참조하는 데도(예: URL이나 다른 엔티티 스펙
파일에서) 쓰인다.

이름은 어느 시점에서든 (지정된 경우) 주어진 네임스페이스 안에서 kind별로
고유해야 한다. 이 고유성 제약은 대소문자를 구분하지 않는다. 엔티티가 레지스트리에서
삭제된 뒤에는 나중에 같은 이름을 다시 쓸 수 있다.

이름은 정해진 형식을 따라야 한다. 이 규칙을 따르지 않는 엔티티는 카탈로그에
등록할 수 없다. 규칙은 조직의 필요에 맞게 설정할 수 있지만 기본 동작은 다음과
같다.

- 길이가 1 이상 63 이하인 문자열
- `[-_.]` 중 하나로 구분될 수 있는 `[a-z0-9A-Z]` 시퀀스로 이루어져야 한다

예: `visits-tracking-service`, `CircleciBuildsDs_avro_gcs`

### `namespace`

엔티티가 속한 네임스페이스의 `name`이다. 이 필드는 선택 사항이며, 지정된 경우
이름 고유성 제약의 범위를 정하는 것 외에는 현재 특별한 의미가 없다. 향후 용도를
위해 예약되어 있으며 더 넓은 의미를 갖게 될 수 있다.

네임스페이스도 카탈로그의 일부가 될 수 있으며 `v1` / `Namespace` 엔티티다. 즉
Backstage 전용이 아니라 쿠버네티스의 네임스페이스와 같다.

### `description`

Backstage에 표시되는, 사람이 읽을 수 있는 엔티티 설명이다. 엔티티의 목적을 한눈에
파악할 수 있도록 짧고 유익하게 쓰는 것이 좋다. 더 자세한 설명과 문서는 다른 곳에
둔다.

### `labels`

레이블은 엔티티에 붙이는 선택적 키/값 쌍이며, 쓰임새는
[쿠버네티스 오브젝트 레이블](https://kubernetes.io/docs/concepts/overview/working-with-objects/labels/)과
같다.

주된 목적은 다른 엔티티를 참조하거나, 어떤 식으로든 현재 엔티티를 분류하는 정보를
담는 것이다. 쿼리나 필터의 값으로 자주 쓰인다.

키와 값은 모두 문자열이며 다음 제약을 따른다.

키는 선택적인 접두사와 슬래시, 그리고 필수인 이름 부분으로 이루어진다. 접두사는
유효한 소문자 도메인 이름이어야 하며 전체 253자 이하여야 한다. 이름 부분은
`[-_.]` 중 하나로 구분된 `[a-zA-Z0-9]` 시퀀스여야 하며 전체 63자 이하여야 한다.

`backstage.io/` 접두사는 Backstage 코어 컴포넌트용으로 예약되어 있다.
`system` 같은 일부 키에는 미리 정해진 의미도 있다.

값은 위의 `name`과 같은 제약을 따르는 문자열이다.

### `annotations`

엔티티에 붙이는 임의의 비식별 메타데이터를 담은 오브젝트로, 쓰임새는
[쿠버네티스 오브젝트 어노테이션](https://kubernetes.io/docs/concepts/overview/working-with-objects/annotations/)과
같다.

주된 목적은 외부 시스템을 참조하는 것이지만 이에 한정되지는 않는다. 예를 들어
엔티티를 수집한 git ref, 모니터링·로깅 시스템, pagerduty 일정 등을 참조할 수 있다.

키와 값은 모두 문자열이며 다음 제약을 따른다.

키는 선택적인 접두사와 슬래시, 그리고 필수인 이름 부분으로 이루어진다. 접두사는
유효한 소문자 도메인 이름이어야 하며 전체 253자 이하여야 한다. 이름 부분은
`[-_.]` 중 하나로 구분된 `[a-zA-Z0-9]` 시퀀스여야 하며 전체 63자 이하여야 한다.

`backstage.io/` 접두사는 Backstage 코어 컴포넌트용으로 예약되어 있다.

값의 길이에는 제한이 없지만 문자열이어야 한다.

## Component

| 필드         | 값                      |
| ------------ | ----------------------- |
| `apiVersion` | `backstage.io/v1alpha1` |
| `kind`       | `Component`             |

이 kind의 `spec` 오브젝트는 다음과 같다.

| 필드   | 타입   | 필수 | 설명                                   |
| ------ | ------ | ---- | -------------------------------------- |
| `type` | String | 예   | 컴포넌트 유형. 예: `service`.          |
