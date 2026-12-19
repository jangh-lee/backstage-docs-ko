---
title: 모델 확장
description: 카탈로그 모델 확장 문서
---

Backstage 카탈로그의 [엔티티 데이터 모델](descriptor-format.md)은
[쿠버네티스 오브젝트 형식](https://kubernetes.io/docs/concepts/overview/working-with-objects/kubernetes-objects/)을
기반으로 하며, 의미 체계도 상당 부분 빌려 왔다. 이 페이지는 그 의미 체계를 좀
더 높은 수준에서 설명하고, 조직에 맞게 확장하는 방법을 다룬다.

Backstage에는 기본으로 여러 카탈로그 개념이 들어 있다.

- `Component`, `User` 등 버전이 매겨진 내장 _`kind`_ 가 여러 개 있다. 각 `kind`는
  엔티티의 상위 개념을 담고, 엔티티 정의 데이터의 스키마를 정의한다.
- 엔티티는 루트에 _메타데이터_ 오브젝트와 _스펙_ 오브젝트를 둘 다 가진다.
- 각 `kind`에는 _유형(type)_ 이 있을 수도 있고 없을 수도 있다. 예를 들어
  컴포넌트에는 `service`, `website` 같은 잘 알려진 유형이 여럿 있다. 유형은
  엔티티의 성격을 더 자세히 나타내며, 인터페이스에 노출되는 기능에 영향을 줄
  수 있다.
- 엔티티에는 _[어노테이션](well-known-annotations.md)_ 을 여러 개 붙일 수 있다.
  어노테이션은 사람이 디스크립터 파일에 직접 추가하거나, 엔티티가 카탈로그로
  수집될 때 자동화된 프로세스가 추가한다.
- 엔티티에는 _레이블_ 을 여러 개 붙일 수 있다.
- 엔티티에는 _관계_ 가 여러 개 있을 수 있으며, 관계는 엔티티끼리 어떤 식으로
  연관되는지를 나타낸다.

아래에서 이를 확장하는 여러 방법을 소개한다.

## 기존 `kind`에 새 `apiVersion` 추가

의도 예시:

> "이 핵심 `kind`를 발전시키고 싶다. 의미를 조금 바꿀 테니 `apiVersion`을 한
> 단계 올리겠다."

> "이 핵심 `kind`가 꽤 잘 맞기는 하지만 마음대로 발전시키고 싶다. 그래서
> 우리 회사의 `apiVersion` 공간으로 옮기고, `backstage.io` 대신 그것을 쓰겠다."

`backstage.io` `apiVersion` 공간은 Backstage 메인테이너용으로 예약되어 있다.
이 공간 안의 버전을 바꾸거나 추가하지 말아 달라.

자체 [`apiVersion`](descriptor-format.md#apiversion-and-kind-required) 공간을
추가하면 사실상 기반 `kind`에서 갈라져 나와 자신만의 `kind`를 만드는 셈이다.
엔티티 `kind`는 `apiVersion` + `kind` 쌍으로 식별된다. 그래서 결과 엔티티가
핵심 엔티티와 비슷하더라도 플러그인이 그 데이터를 파싱하거나 이해할 수 있다는
보장은 없다. 새 `kind` 추가는 아래를 참고한다.

## 새 `kind` 추가

의도 예시:

> "패키지에 들어 있는 `kind`로는 부족하다. 어느 내장 `kind`에도 잘 맞지 않는
> 다른 대상을 모델링하고 싶다."

> "이 핵심 `kind`가 꽤 잘 맞기는 하지만 마음대로 발전시키고 싶다. 그래서
> 우리 회사의 `apiVersion` 공간으로 옮기고, `backstage.io` 대신 그것을 쓰겠다."

[`kind`](descriptor-format.md#apiversion-and-kind-required)는 스키마를 공유하는
엔티티의 포괄적인 계열, 말하자면 하나의 개념이다. Backstage에는 Backstage에서
모델링하려는 다양한 요구에 유용하다고 판단한 내장 `kind`가 여럿 들어 있다.
기본 목표는 대상을 이 `kind`에 대응시키는 것이지만, 때로는 그 범위를 넘어
확장하고 싶거나 확장해야 할 수도 있다.

새 `apiVersion`을 도입하는 것은 사실상 새 `kind`를 추가하는 것과 같다.
플러그인 대부분은 내장 `@backstage/catalog-model` 패키지를 기준으로 컴파일되며,
`kind`가 그 패키지와 일치한다고 기대한다는 점을 염두에 두자.

카탈로그 백엔드 자체는 저장소와 API 관점에서 저장하는 엔티티의 `kind`를
신경 쓰지 않는다. 새 `kind`로 확장하는 일은 주로 `CatalogBuilder`로 백엔드
카탈로그를 빌드할 때 그 `kind`가 검증을 통과하도록 허용하고, 플러그인이 새
`kind`를 이해할 수 있게 만드는 문제다.

사용하는 쪽에서는 이야기가 다르다. `kind`를 추가하면 영향이 매우 크다.
Backstage의 근간은 어떤 의미를 부여한 엔티티에 동작과 화면, 기능을 붙이는
것이다. 코드 곳곳에서 하드 코딩된 `X`로 `if (kind === 'X')`를 확인하고,
`@backstage/catalog-model` 같은 패키지에서 가져온 구체적인 타입으로 캐스팅한다.

어느 내장 `kind`에도 맞지 않는 대상을 모델링하고 싶다면 언제든 Backstage
메인테이너에게 연락해 어떻게 진행하는 것이 좋을지 논의하자.

결국 새 `kind`를 추가한다면 `apiVersion`에 적절한 접두사로 네임스페이스를
반드시 붙여야 한다. 보통 조직 이름을 기반으로 한다(예: `my-company.net/v1`).
또한 내장 `kind`와 충돌하지 않는 새 `kind` 식별자를 고르자.

## 기존 `kind`에 새 유형 추가

의도 예시:

> "분명히 컴포넌트인데, 지금까지 본 유형 어디에도 딱 들어맞지 않는다."

> "우리는 팀을 "team"이라고 부르지 않는다. 그룹 유형에 "flock"을 넣으면 안
> 될까?"

일부 엔티티 `kind`는 스펙에 `type` 필드가 있다. 조직은 여기에 한 `kind` 안의
다양한 엔티티를 자유롭게 표현할 수 있다. 이 필드는 조직에 맞는 분류 체계를
따르는 것이 좋다. 고른 값에 따라 Backstage에서 그 엔티티에 활성화되는 작업과
화면이 달라질 수 있다. Spotify 내부의 모델은 몇 년 사이 크게 성장해서, 이제
컴포넌트 유형에 ML 모델, 앱, 데이터 파이프라인 등 많은 것이 포함된다.

기존 유형 어디에도 맞지 않는 소프트웨어를 Other 같은 포괄 유형에 넣고 싶을
수도 있다. 이를 권하지 않는 이유는 몇 가지다. 첫째, 엔지니어가 소프트웨어를
설명할 때 쓰는 개념 모델과 맞추는 편이 낫다는 것을 경험으로 알게 되었다.
둘째, Backstage는 플러그인으로 인프라 도구를 통합해 엔지니어가 소프트웨어를
관리하도록 돕는다. 컴포넌트 유형마다 관리에 쓰이는 플러그인이 다르다.

예를 들어
[Lighthouse 플러그인](https://github.com/backstage/community-plugins/tree/main/workspaces/lighthouse/plugins/lighthouse)은
웹사이트에만 의미가 있다. 소프트웨어를 구체적으로 모델링할수록 상황에 맞는
플러그인을 제공하기 쉬워진다.

새 유형을 추가하는 데는 노력이 비교적 적게 들고 위험도 작다. 카탈로그
백엔드는 어떤 유형 값이든 받아들이지만, 새 유형에 특정 동작을 붙이려면
플러그인을 업데이트해야 할 수도 있다.

## 엔티티 엔벨로프나 메타데이터 필드의 검증 규칙 변경

의도 예시:

> "기존 카탈로그를 가져오고 싶은데 metadata.name에 허용되는 기본 문자 집합이
> 너무 엄격하다."

> "어노테이션 값에 문자열만이 아니라 어떤 데이터든 저장할 수 있도록 어노테이션
> 규칙을 바꾸고 싶다."

로케이션에서 읽어 들인 원시 엔티티 데이터는 필드 형식 검증 단계를 거친다. 이
단계에서는 기본 엔벨로프와 메타데이터의 타입과 문법이 올바른지, 즉 엔티티
`kind`에 특정되지 않는 부분을 확인한다. 백엔드를 빌드할 때 카탈로그 전용
`catalogModelExtensionPoint`를 쓰면 이 검증기 중 일부나 전부를 교체할 수
있다(아직 기존 백엔드 시스템을 쓴다면 `CatalogBuilder`에서 직접 교체한다).

이런 확장의 위험과 영향은 무엇을 하려는지에 따라 다르다. 예를 들어 `kind`,
네임스페이스, 이름에 쓸 수 있는 문자 집합을 넓히는 것은 대체로 무해하지만,
눈여겨볼 예외가 몇 가지 있다. 예컨대 이 값에 콜론이나 슬래시가 절대 들어가지
않는다고 가정하는 코드가 있고, URL에 안전하지 않은 문자를 허용하면 인자
인코딩에 신경 쓰지 않는 플러그인이 깨질 위험이 있다. 어노테이션에 문자열이
아닌 값을 지원하는 것은 가능할 수도 있지만 실제 환경에서 아직 시도된 적이
없다. 예측하기 어려운 수준으로 플러그인이 깨질 가능성이 높다.

카탈로그에 데이터를 채운 뒤에 규칙을 이전보다 _더 엄격하게_ 만들지 않도록
주의해야 한다. 그러면 이전에 유효했던 엔티티에 처리 오류가 생기고 갱신에
실패할 위험이 있다.

이런 확장을 하기 전에 Backstage 메인테이너나 지원 파트너에게 연락해 유스케이스를
논의하기를 권장한다.

다음은 `metadata.name` 필드의 형식 규칙을 완화하는 예시다.

```ts
import { createBackend } from '@backstage/backend-defaults';
import { createBackendModule } from '@backstage/backend-plugin-api';
import { catalogModelExtensionPoint } from '@backstage/plugin-catalog-node/alpha';

const myCatalogCustomizations = createBackendModule({
  pluginId: 'catalog',
  moduleId: 'catalog-customization',
  register(reg) {
    reg.registerInit({
      deps: {
        catalogModel: catalogModelExtensionPoint,
      },
      async init({ catalogModel }) {
        catalogModel.setFieldValidators({
          // 이것은 setFieldValidators에 넘길 수 있는 여러 메서드 중
          // 하나일 뿐이다. 나머지는 사용하는 편집기가 찾아 줄 것이다.
          // 안의 길이 검사와 정규식은 예시일 뿐이므로 필요에 따라
          // 조정해도 되지만, 변경 사항을 충분히 테스트해서
          // 올바르게 동작하는지 확인하자.
          isValidEntityName(value) {
            return (
              typeof value === 'string' &&
              value.length >= 1 &&
              value.length <= 63 &&
              /^[A-Za-z0-9@+_.-]+$/.test(value)
            );
          },
        });
      },
    });
  },
});

const backend = createBackend();
// ... 다른 백엔드 기능과 카탈로그 백엔드 자체를 여기에 추가한다 ...
backend.add(myCatalogCustomizations);
backend.start();
```

## 핵심 엔티티 필드의 검증 규칙 변경

의도 예시:

> "소유자가 필수인 게 마음에 들지 않는다. 선택 사항이면 좋겠다."

로케이션에서 읽고 정책 검사를 거친 엔티티 데이터는 프로세서 체인으로 보내진다.
체인에서는 `validateEntityKind` 단계를 구현한 프로세서를 찾아 데이터가 알려진
`kind`인지, 그 스키마를 따르는지 확인한다. 알려진 모든 핵심 `kind`에 대해 이를
구현하고 데이터를 고정된 검증 스키마와 대조하는 내장 프로세서가 있다.
`CatalogBuilder`로 백엔드 카탈로그를 빌드할 때 이 프로세서를 데이터를 다르게
검증하는 자체 프로세서로 교체할 수 있다. 교체할 프로세서의 이름은 내장
프로세서의 이름인 `BuiltinKindsEntityProcessor`와 같아야 한다.

이런 확장은 위험이 크며, 변경 내용에 따라 생태계 전반에 큰 영향을 줄 수 있다.
그래서 일반적인 경우에는 권장하지 않는다. 많은 플러그인과 프로세서, 심지어
코어 자체도 데이터 모양을 가정하고 `@backstage/catalog-model` 패키지에서
TypeScript 데이터 타입을 가져와 쓴다.

## 메타데이터 오브젝트에 새 필드 추가

의도 예시:

> "우리 엔티티에는 보조 속성이 하나 있는데, 여러 엔티티 `kind`에서 표현하고
> 싶고 스펙 필드로는 잘 맞지 않는다."

메타데이터 오브젝트는 현재 확장할 수 있게 열려 있다. 메타데이터에서 발견된
알 수 없는 필드는 카탈로그에 그대로 저장된다. 하지만 메타데이터를 과도하게
확장하는 것은 조심하기를 바란다. 첫째, 향후 모델 확장과 충돌할 위험이 있다.
둘째, 이런 확장은 다른 곳에 두는 편이 더 자연스러운 경우가 많다. 주로
메타데이터의 레이블이나 어노테이션이고, 때로는 새 컴포넌트 유형 같은 것을
만드는 편이 나을 수도 있다.

메타데이터가 알맞은 자리인 경우도 있다. 그런 경우를 만났고 다른 사람에게도
해당될 것 같다면, 언제든 Backstage 메인테이너나 지원 파트너에게 연락해
유스케이스를 논의하자. 어쩌면 코어 모델을 확장해 여러분과 다른 사람 모두에게
도움이 될 수도 있다.

## 기존 `kind`의 스펙 오브젝트에 새 필드 추가

의도 예시:

> "내장 Component `kind`는 괜찮지만, 운영 환경인지 스테이징 환경인지 나타내는
> 필드를 스펙에 하나 더 추가하고 싶다."

`kind`의 스키마 검증은 보통 엔티티 `spec`에 "알 수 없는" 필드를 금지하지
않으며, 카탈로그는 그 안에 무엇이 있든 그대로 저장한다. 그래서 카탈로그
관점에서는 대개 문제없이 동작한다.

이런 필드 추가에는 앞에서 말한 메타데이터 확장과 같은 위험이 따른다. 첫째,
향후 모델 확장과 충돌할 위험이 있다. 둘째, 이런 확장은 다른 곳에 두는 편이 더
자연스러운 경우가 많다. 주로 메타데이터의 레이블이나 어노테이션이고, 때로는
새 컴포넌트 유형 같은 것을 만드는 편이 나을 수도 있다.

스펙이 알맞은 자리인 경우도 있다. 그런 경우를 만났고 다른 사람에게도 해당될
것 같다면, 언제든 Backstage 메인테이너나 지원 파트너에게 연락해 유스케이스를
논의하자. 어쩌면 코어 모델을 확장해 여러분과 다른 사람 모두에게 도움이 될 수도
있다.

## 새 어노테이션 추가

의도 예시:

> "자체 제작한 빌드 시스템에는 이름 붙은 파이프라인 세트라는 개념이 있다. 각
> 컴포넌트를 해당 파이프라인 세트와 연결해서 빌드 상태를 보여 주고 싶다."

> "서비스 상태를 자동으로 모니터링하는 알림 시스템이 있고, 서비스를 알림 풀에
> 연결하는 통합 키가 있다. Backstage에서 서비스에 진행 중인 알림을 보여 주고
> 싶으니 그 통합 키를 어떻게든 엔티티에 붙이면 좋겠다."

어노테이션은 주로 플러그인이 기능 감지나 외부 시스템 연결에 쓰도록 만든 것이다.
사람이 추가하기도 하지만, 수집 시점에 프로세서가 자동으로 생성하는 경우가 많다.
[잘 알려진 어노테이션](well-known-annotations.md) 목록이 있지만 다른
어노테이션을 자유롭게 추가해도 된다. 다음 이름 규칙만 지키면 다른 시스템에
위험이나 영향을 주지 않는다.

- `backstage.io` 어노테이션 접두사는 Backstage 메인테이너용으로 예약되어 있다.
  이 접두사에 무언가를 추가하고 싶다면 우리에게 연락하자.
- 잘 알려진 서드파티 시스템과 관련된 어노테이션에는 도메인 접두사를 붙이는
  것이 바람직하다. 읽는 사람이 이해하기 쉽고 그 시스템(또는 시스템 제작사)과
  분명히 연결되도록 붙인다. 예를 들어 pagerduty 관련 어노테이션에는
  `pagerduty.com` 접두사를 쓸 수 있다. 하지만 LDAP 어노테이션에 `ldap.com`을
  쓰는 것은 적절하지 않을 수 있다. 그 도메인은 LDAP 재단이나 회사 같은 곳과
  직접 관련이 있거나 그곳이 소유한 도메인이 아니기 때문이다.
- 접두사가 전혀 없는 어노테이션은 해당 Backstage 인스턴스 안에서만 쓰는
  것으로 간주되며, 그 범위에서는 자유롭게 쓸 수 있다. 하지만 조직 밖에서는
  쓰지 않는 것이 좋다. 예를 들어 어노테이션을 생성하거나 사용하는 플러그인을
  오픈 소스로 공개한다면, 그 어노테이션에는 회사 도메인이나 해당 어노테이션과
  관련된 도메인을 접두사로 반드시 붙여야 한다.

## 새 레이블 추가

의도 예시:

> "우리 프로세스 정리 시스템이 특정 속성이 있는 컴포넌트를 주기적으로 찾아내고
> 싶어 한다."

> "서비스 소유자가 컴포넌트에 표시만 해 두면 CD 시스템이 그 서비스의 SRV
> 레코드를 자동으로 생성할지 말지 알 수 있으면 좋겠다."

레이블은 주로 특정 속성이 있는 엔티티를 찾으려는 외부 시스템이 엔티티를
필터링하는 데 쓰도록 만든 것이다. 기능 감지나 선택에 쓰이기도 한다. 예를 들어
`deployments.my-company.net/register-srv: "true"` 레이블을 추가할 수 있다.

이 글을 쓰는 시점에는 레이블 사용이 매우 제한적이며, 레이블을 가장 잘 쓰는
방법을 아직 커뮤니티와 함께 정리하는 중이다. 유스케이스에 레이블이 가장 잘
맞는다고 생각한다면 Backstage 메인테이너에게 알려 주면 고맙겠다.

레이블은 자유롭게 추가해도 된다. 다음 이름 규칙만 지키면 다른 시스템에 위험이나
영향을 주지 않는다.

- `backstage.io` 레이블 접두사는 Backstage 메인테이너용으로 예약되어 있다. 이
  접두사에 무언가를 추가하고 싶다면 우리에게 연락하자.
- 잘 알려진 서드파티 시스템과 관련된 레이블에는 도메인 접두사를 붙이는 것이
  바람직하다. 읽는 사람이 이해하기 쉽고 그 시스템(또는 시스템 제작사)과 분명히
  연결되도록 붙인다. 예를 들어 pagerduty 관련 레이블에는 `pagerduty.com`
  접두사를 쓸 수 있다. 하지만 LDAP 레이블에 `ldap.com`을 쓰는 것은 적절하지
  않을 수 있다. 그 도메인은 LDAP 재단이나 회사 같은 곳과 직접 관련이 있거나
  그곳이 소유한 도메인이 아니기 때문이다.
- 접두사가 전혀 없는 레이블은 해당 Backstage 인스턴스 안에서만 쓰는 것으로
  간주되며, 그 범위에서는 자유롭게 쓸 수 있다. 하지만 조직 밖에서는 쓰지 않는
  것이 좋다. 예를 들어 레이블을 생성하거나 사용하는 플러그인을 오픈 소스로
  공개한다면, 그 레이블에는 회사 도메인이나 해당 레이블과 관련된 도메인을
  접두사로 반드시 붙여야 한다.

## 새 관계 유형 추가

의도 예시:

> "우리에게는 소유권과는 별개인 서비스 유지 관리 책임이라는 개념이 있다. 이를
> 개별 사용자와의 관계로 만들고 싶다."

> "팀과 전사 부서의 대응 관계를 관계로 명시적으로 모델링하고 싶다. 조직 구성의
> 핵심이고 자주 조회하기 때문이다."

어떤 프로세서든 엔티티를 처리하는 동안 관계를 내보낼 수 있으며, `CatalogBuilder`로
백엔드 카탈로그를 빌드할 때 새 프로세서를 추가할 수 있다. 프로세서는 엔티티
데이터 자체나 다른 곳에서 모은 정보를 바탕으로 관계를 내보낸다. 관계는 방향이
있어서 소스 엔티티에서 대상 엔티티로 향한다. 또한 관계는 그 관계를 만들어 낸
엔티티, 즉 관계를 내보낼 때 처리 대상이던 엔티티에 묶인다. 관계는 끊어진
상태(카탈로그에 그 이름으로 실제 존재하지 않는 대상을 참조)일 수 있으므로,
호출하는 쪽은 이를 알고 있어야 한다.

[잘 알려진 관계](well-known-relations.md) 목록이 있지만 자체 관계를 내보내도
된다. 관계에 방향이 있고 소스와 대상이 [엔티티 참조](references.md)여야 한다는
사실은 바꿀 수 없지만, 유형은 직접 만들 수 있다. 새 관계 유형을 받아들이기 위해
카탈로그 백엔드를 수정할 필요는 없다.

이 글을 쓰는 시점에는 관계 유형에 대한 네임스페이스나 접두사 체계가 없다. 유형에
특정 문자만 들어 있는지 검증하지도 않는다. 이에 대한 규칙이 정해질 때까지는
문자, 대시, 숫자만 쓰는 것이 좋다. 또한 향후 핵심 관계 유형과 충돌하지 않도록
유형에 접두사를 붙이는 방법도 고려할 수 있다. 예:
`myCompany-maintainerOf` + `myCompany-maintainedBy`.

코어에 포함할 만한 관계 유형을 제안하고 싶다면 Backstage 메인테이너나 지원
파트너에게 연락하자.

## 잘 알려진 관계 유형을 새 용도로 사용

의도 예시:

> "ownerOf/ownedBy 관계 유형이 사용자가 우리 회사 전용 ServiceAccount `kind`의
> 기술 소유자임을 표현하는 데 잘 맞을 것 같아서, 이 관계 유형을 재사용하고 싶다."

이 글을 쓰는 시점에는 아직 아무도 가 보지 않은 영역이다. 예를 들어 어떤 관계의
문서에 관계의 한쪽 끝이 보통 User나 Group이라고 적혀 있다면, 사용하는 쪽에는
`if (x.kind === 'User') {} else {}` 형태의 조건문이 있을 가능성이 높다. 이런
코드는 예상하지 못한 `kind`가 나타나면 혼란에 빠진다.

이미 자리 잡은 관계 유형의 용도를 조직 밖에까지 영향을 주는 방식으로 넓히고
싶다면 Backstage 메인테이너나 지원 파트너에게 연락해 위험과 영향을 논의하자.
관계의 한쪽 끝을 코어에 추가하는 방안이 검토될 수도 있다.

## 새 상태 필드 추가

의도 예시:

> "통합 계층으로서 카탈로그를 통해 엔티티 상태를 일반적인 방식으로 전달하고
> 싶다. 우리 모니터링·알림 시스템에는 Backstage용 플러그인이 있는데, 엔티티의
> 상태 필드에 현재 알림 상태가 실제 엔티티 데이터 가까이 들어 있으면 누구나
> 사용할 수 있어 유용할 것이다. `status.items`의 의미는 잘 맞지 않아서, 이
> 용도로 `status` 아래에 자체 사용자 정의 필드를 만들고 싶다."

`status` 오브젝트의 일반적인 의미는 아직 정의하지 않았다. 가능하면
`status.items` 메커니즘을 쓰기를 권장한다(아래 참고). 그렇지 않으면 서드파티
사용자가 여러분의 상태 정보를 사용할 수 없다. 이 주제에 관심이 있다면 Discord로
메인테이너에게 연락하거나, 유스케이스를 설명하는 GitHub 이슈를 만들어 달라.

## 새 상태 항목 유형 추가

의도 예시:

> "엔티티 `status.items` 필드의 의미는 우리 요구에 잘 맞는다. 다만 카탈로그
> 전용 유형 대신 우리만의 상태 유형을 그 배열에 넣고 싶다."

엔티티에 자체 상태 정보를 추가하는 간단하고 위험이 낮은 방법이다. 사용하는
쪽에서는 이 상태를 다른 유형이나 소스의 상태와 함께 쉽게 추적하고 표시할 수 있다.

조직 내부에서만 쓰는 것이 아닌 상태 유형에는 충돌을 피하도록 네임스페이스를
붙이기를 권장한다. 예를 들어 Backstage 코어 프로세스가 내보내는 상태에는
`backstage.io/` 접두사가 붙는다. 여러분의 조직은 `my-org.net/` 접두사를 쓸 수
있고, `pagerduty.com/active-alerts`는 해당 외부 시스템에 알맞은 완전한 상태 항목
유형이 될 수 있다.

사용자 정의 상태를 내보내는 메커니즘은 아직 마련되지 않았다. 관심이 있다면
Discord로 메인테이너에게 연락하거나 유스케이스를 설명하는 GitHub 이슈를 만드는
것을 고려해 보자. [이 이슈](https://github.com/backstage/backstage/issues/2292)에도
더 많은 맥락이 있다.

## 모델에서 여러 환경 참조하기

의도 예시:

> "API의 여러 버전을 서로 다른 환경에 배포했기 때문에 `mytool-dev`와
> `mytool-prod`를 서로 다른 엔티티로 두고 싶다."

같은 대상의 여러 버전을 별도 엔티티로 표현할 수는 있지만, 일반적으로 권장하지
않는다. 개발자는 예를 들어 서비스를 나타내는 `Component` 하나만 찾으면 되고,
그 화면 안에서 스택 전반에 배포된 여러 코드 버전을 볼 수 있어야 한다고 생각한다.
이 논리는 `API` 같은 다른 `kind`에도 비슷하게 적용된다.

그렇긴 하지만 때로는 버전 간 차이가 너무 커서, 사용하는 쪽에서 보면 사실상
완전히 새로운 엔티티나 다름없는 경우도 있다. 예를 들어 API의 _중요한_ 메이저
버전이 서로 다를 때, 특히 두 메이저 버전이 한동안 생태계에 공존할 때 이런 일이
생긴다. 이럴 때는 `my-api-v2`와 `my-api-v3`라는 이름의 엔티티를 각각 두는
것이 타당할 수 있다. API를 검색하는 최종 사용자의 기대에도 맞고, 두 버전의
문서를 따로 두고 싶은 요구 등에도 맞는다. 하지만 이 방법은 아껴서 쓰자.
모델링 부담이 늘어나는 것보다 사용자가 얻는 명확성이 더 클 때만 쓴다.

사용자 정의 플러그인을 작성할 때는 카탈로그에 있는 소프트웨어의 대표 참조
하나 아래에서 환경 등에 따른 여러 변형을 모두 보여 줄 수 있게 설계하기를
권한다. 예를 들어 지속적 배포 플러그인이라면, 사용자는 모든 환경에 배포된
엔티티 버전을 한 화면에서 나란히 볼 수 있을 때 큰 도움을 받을 것이다. 그
자리에서 한 환경에서 다른 환경으로 승격하거나, 롤백하거나, 상대적인 성능
메트릭을 보는 등의 기능을 제공할 수도 있다. 이렇게 도구를 한곳에 일관되게
모으는 데서 Backstage 같은 도구가 가장 큰 가치와 효율을 낸다. 엔티티를 작은
섬으로 쪼개면 이것이 어려워진다.

## 사용자 정의 모델 확장 구현

이 절에서는 카탈로그 모델을 새 엔티티 유형으로 확장하는 단계를 차례로 안내한다.

### 사용자 정의 엔티티 정의 만들기

사용자 정의 엔티티를 도입하는 첫 단계는 엔티티의 모양과 스키마를 정의하는
것이다. 이를 위해 TypeScript 타입과 JSONSchema 스키마를 쓴다.

대부분의 경우 확장의 TypeScript 타입만큼은 프론트엔드와 백엔드 코드 양쪽에서
쓸 수 있어야 하므로, 이 타입을 담는 아이소모픽 패키지를 두는 것이 좋다.
Backstage 메인 리포지터리에서는 아이소모픽 패키지에 `<plugin>-common`이라는
패키지 이름 패턴을 쓰며, 여러분도 이 패턴을 따라도 된다.

`yarn new`를 실행한 뒤 옵션 목록에서 "plugin-common"을 선택하면 아이소모픽
플러그인 패키지를 생성할 수 있다.

현재로서는 `@backstage/cli`로 아이소모픽 플러그인을 생성하는 템플릿이 없다.
지금 시작하는 가장 간단한 방법은 메인 리포지터리에 있는 기존 패키지 중 하나,
예를 들어 `plugins/scaffolder-common`의 내용을 복사한 뒤 폴더 이름과 파일
내용을 원하는 이름으로 바꾸는 것이다. 이 예시에서는 플러그인 이름으로 _foobar_
를 쓰므로 플러그인 이름은 _foobar-common_ 이 된다.

공통 패키지가 준비되면 자체 엔티티 정의를 추가할 수 있다. 정확한 방법은 기존
[scaffolder-common](https://github.com/backstage/backstage/tree/master/plugins/scaffolder-common/src/index.ts)
패키지를 참고하기 바란다. 간단히 말하면 새 엔티티 `kind`에 대한 TypeScript
타입과 JSONSchema를 선언해야 한다.

### 엔티티용 사용자 정의 프로세서 만들기

다음 단계는 새 엔티티 `kind`용 사용자 정의 프로세서를 만드는 것이다. 이
프로세서는 카탈로그 안에서 새 `kind`의 엔티티를 수집하고 검증할 수 있게 하는
데 쓰인다. 정의 패키지와 마찬가지로 기존
[ScaffolderEntitiesProcessor](https://github.com/backstage/backstage/tree/master/plugins/catalog-backend-module-scaffolder-entity-model/src/processor/ScaffolderEntitiesProcessor.ts)
등을 참고할 수 있다. 사용자 정의 엔티티용 카탈로그 프로세서가 어떤 모습일지
보여 주는 상위 수준 예시도 제공한다.

```ts
import { CatalogProcessor, CatalogProcessorEmit, processingResult } from '@backstage/plugin-catalog-node';
import { LocationSpec } from '@backstage/plugin-catalog-common'
import { Entity, entityKindSchemaValidator } from '@backstage/catalog-model';

// JSONSchema 형식의 예시와 기본 정의에 $ref 마커를 쓰는 방법은
// 다음을 참고한다:
// https://github.com/backstage/backstage/tree/master/packages/catalog-model/src/schema/kinds/Component.v1alpha1.schema.json
import { foobarEntityV1alpha1Schema } from '@internal/catalog-model';

export class FoobarEntitiesProcessor implements CatalogProcessor {
  // 정의를 다듬어 가다 보면 kind의 여러 버전을 지원하고 싶어지는 경우가
  // 많으므로, 편의상 각 버전을 이 배열 안에 둔다.
  private readonly validators = [
    // 아이소모픽 패키지에서 내보낸 JSONSchema를 여기서 사용한다
    entityKindSchemaValidator(foobarEntityV1alpha1Schema),
  ];

  // 프로세서 이름을 반환한다
  getProcessorName(): string {
    return 'FoobarEntitiesProcessor'
  }

  // validateEntityKind는 이 엔티티가 유효하므로 다음 처리 단계로
  // 넘겨야 한다는 신호를 카탈로그 처리 엔진에 보내는 역할을 한다.
  async validateEntityKind(entity: Entity): Promise<boolean> {
    for (const validator of this.validators) {
      // 검증기가 예외를 던지면 엔티티는 유효하지 않은 것으로
      // 표시된다.
      if (validator(entity)) {
        return true;
      }
    }

    // false를 반환하면 이것이 무엇인지 모른다는 뜻이며, 검증 책임을
    // 다른 프로세서에 넘긴다.
    return false;
  }

  async postProcessEntity(
    entity: Entity,
    _location: LocationSpec,
    emit: CatalogProcessorEmit,
  ): Promise<Entity> {
    if (
      entity.apiVersion === 'example.com/v1alpha1' &&
      entity.kind === 'Foobar'
    ) {
      const foobarEntity = entity as FoobarEntityV1alpha1;

      // 보통 여기서 엔티티와 연관된 관계를 내보낸다.
      emit(processingResult.relation({ ... }))
    }

    return entity;
  }
}
```

프로세서를 만들었으면 `packages/backend/src/plugins/catalog.ts`의
`CatalogBuilder`로 카탈로그에 연결할 수 있다.

```ts title="packages/backend/src/plugins/catalog.ts"
/* highlight-add-next-line */
import { FoobarEntitiesProcessor } from '@internal/plugin-foobar-backend';

export default async function createPlugin(
  env: PluginEnvironment,
): Promise<Router> {
  const builder = await CatalogBuilder.create(env);
  /* highlight-add-next-line */
  builder.addProcessor(new FoobarEntitiesProcessor());
  const { processingEngine, router } = await builder.build();
  // ..
}
```
