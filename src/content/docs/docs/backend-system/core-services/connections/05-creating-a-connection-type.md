---
title: 커넥션 유형 만들기와 수정하기
slug: docs/backend-system/core-services/connections/creating-a-connection-type
description: Backstage 프레임워크에 표준 커넥션 유형을 추가하고 발전시킨다
---

[커넥션 유형](./01-concepts.md#connection-type)은 Backstage 설정과, 한 종류의 외부
시스템을 소비하는 모든 플러그인 사이의 표준 계약이다. 유형은 커넥션 필드,
[인증 방식](./01-concepts.md#authentication-method),
[조회 쿼리](./01-concepts.md#lookup-queries), 검증, 인증 선택 동작을 정의한다.

:::caution[프레임워크 기여 경로]
도입 조직이 정의한 커넥션 유형을 등록하는 기능은 공개 API로 노출되지 않는다.
`createConnectionType`과 레지스트리는 Backstage 프레임워크 내부에 있다. 이 안내는
Backstage 리포지터리에 표준 내장 유형을 기여하는 방법을 설명한다. 외부 플러그인이나
앱 패키지에서 내부 소스 모듈을 가져오지 않는다.
:::

## 새 유형이 필요한지 판단하기

여러 플러그인이 외부 시스템의 같은 정의를 공유할 수 있을 때 유형을 만든다. 쓸모 있는
유형에는 안정적인 커넥션 식별자, 분명한 정적 엔드포인트 필드 집합, 소비자가 일관되게
처리할 수 있는 인증 방식이 있다.

다음 목적으로는 유형을 추가하지 않는다.

- API 클라이언트를 만들거나 캐시하기
- 정적 애플리케이션 자격 증명을 단기 자격 증명으로 교환하기
- 로그인한 사용자 인증을 나타내기
- 외부 시스템 접근과 관계없는 플러그인별 설정 저장하기
- 소비자 하나가 다른 클라이언트 라이브러리를 쓴다는 이유로 기존 유형 복제하기

인증 메커니즘만 달라지면 기존 유형에 인증 방식을 추가한다. 엔드포인트 형태, 조회
모델, 소비자 계약이 근본적으로 다르면 유형을 따로 추가한다.

## 계약 정의하기

코드를 쓰기 전에 다음을 정한다.

| 결정 사항                                         | 질문                                                                                          |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| 유형 키                                           | 소문자 키가 고유하고 설정에서 알아보기 쉬운가?                                                |
| 제목                                              | 도구가 어떤 사람이 읽기 쉬운 이름을 표시해야 하는가?                                          |
| [카디널리티](./01-concepts.md#cardinality)        | 도입 조직이 인스턴스 하나만 설정할 수 있는가, 따로 지정할 수 있는 인스턴스 여러 개를 설정할 수 있는가? |
| [조회 전략](./01-concepts.md#lookup-strategies)   | 리소스 URL의 호스트로 커넥션을 식별할 수 있는가, 아니면 기존의 호스트 외 전략이 필요한가?      |
| 커넥션 필드                                       | 모든 인증 방식이 공유하는 엔드포인트와 정적 설정은 무엇인가?                                  |
| 인증 방식                                         | 소비자가 명시적으로 지원할 수 있는 정적 자격 증명 형태는 무엇인가?                            |
| 선택                                              | 자격을 갖춘 항목이 여러 개면 쿼리에 어느 것을 반환해야 하는가?                                |
| 검증                                              | 여러 필드나 인증 항목에 걸친 규칙은 무엇인가?                                                 |

내장 구현은 `host`와 `aws` [조회 전략](./01-concepts.md#lookup-strategies)을
지원한다. 새 전략은 더 넓은 프레임워크 변경이다. 공통 설정 파이프라인과 Node.js 조회
구현이 모두 그 쿼리와 식별자를 이해해야 하기 때문이다.

## 커넥션 유형 정의 추가하기

`packages/connections/src/schema`에 파일을 만든다. 새 TypeScript 파일에는
리포지터리의 Apache 2.0 헤더를 넣어야 한다.

이 예제는 토큰 방식과 인증 없는 방식을 쓰는 호스트 기반 유형을 정의한다.

```ts title="packages/connections/src/schema/acme.ts"
import { z } from 'zod/v4';
import { createConnectionType } from '../system/createConnectionType';
import { withBaseUrl } from '../system/withBaseUrl';

/** @public */
export const AcmeConnectionType = createConnectionType({
  type: 'acme',
  title: 'Acme',
  ...withBaseUrl(z.object({})),
  authMethods: [
    {
      method: 'none',
      title: 'None',
      configSchema: z.object({}),
    },
    {
      method: 'token',
      title: 'Token',
      configSchema: z.object({
        token: z.string(),
      }),
    },
  ],
  matchAuth(authMethods) {
    return (
      authMethods.find(auth => auth.method === 'token') ??
      authMethods.find(auth => auth.method === 'none')
    );
  },
});
```

`cardinality`의 기본값은 `multiton`이다. 각 정의는 `getLookupIdentity(config)`를
제공하며, 이 함수는 일치 확인, 중복 검증, 기본 제목에 쓸 키와 값을 반환한다.

```ts
getLookupIdentity: config => ({
  key: 'host',
  value: new URL(config.baseUrl).host,
}),
```

URL 헬퍼는 반환 데이터에 `host`를 추가하지 않고 이 콜백을 제공한다. 프레임워크는
`host` 식별자를 쿼리의 `url`에서 파싱한 호스트와 비교한다. URL 기반 유형은
`baseUrl`에서 호스트 식별자를 얻는다. AWS는 `undefined`를 반환해 싱글톤 커넥션을
고른 뒤 계정 자격 증명을 선택한다.

각 유형은 인증 방식을 하나 이상 선언해야 한다. `none`은 소비자가 인증 없이 시스템을
쓸 수 있을 때만 추가한다. 빈 방식 스키마라도 설정과 소비자 코드에서 인증 없는 접근을
명시적으로 드러낸다.

HTTP(S) 기본 루트에는 `connectionBaseUrlSchema`를 선택해 쓴다. 이 스키마는 끝에
슬래시가 있든 없든 받아들이고 끝에 슬래시를 붙여 반환하므로,
`new URL('items', baseUrl)`이 `/context/` 같은 컨텍스트 접두사를 유지한다. 소비자
경로는 앞에 슬래시가 없는 상대 경로여야 한다. 자격 증명, 쿼리, 프래그먼트는
거부된다. 프로바이더별 HTTPS 검사나 호스트 검사는 추가 refinement로 유지한다.

위처럼 `withBaseUrl`을 정의에 펼쳐 넣고, 추가 커넥션 필드가 있으면 Zod 객체
스키마로 넘긴다. 이 헬퍼는 `connectionBaseUrlSchema`를 쓰는 필수 `baseUrl`을
추가하고, 조회 콜백으로 `getHostLookupIdentity`를 제공한다. API URL 필드는 추가하지
않는다.

API URL도 필요한 정의라면, `withConnectionBaseUrl`은 `connectionBaseUrlSchema`로
`baseUrl`과 선택적 `apiBaseUrl`을 선언한 스키마를 받는다. 선택적 `apiBaseUrl`의
기본값은 정규화된 인스턴스 URL이다. 명시적으로 API를 재정의할 때는 내부 엔드포인트
같은 다른 호스트를 쓸 수 있다. 프로바이더 검사는 지정한 URL과 기본값 모두에
적용된다. API 변환(transform)은 기본값을 자동으로 도출한 API 대상으로 바꾸면 안 된다.

조회는 여전히 호스트만 맞춰 본다. 같은 호스트의 다른 경로에 배포된 인스턴스는 구별할
수 없으므로 중복으로 거부된다. 인스턴스 URL이나 경로로 조회하는 설계는 별도의 후속
작업이다.

### 예약된 필드 피하기

프레임워크는 다음 커넥션 수준 필드를 관리한다.

- `type`
- `title`
- `auth`
- `match`

이 필드를 `configSchema`에 추가하지 않는다.

프레임워크는 각 인증 항목의 `method`, `title`, `match`를 관리한다. 이 필드를 인증
방식의 `configSchema`에 추가하지 않는다. 개발 중에 타입 제약이 예약 필드 충돌을
알려 준다.

### 스키마를 이식 가능하게 유지하기

커넥션 유형은 내부적으로 Zod를 써서 파싱하고 JSON Schema를 생성한다. 소비자는
`PortableSchema`를 받으며, 이 객체는 같은 스키마 라이브러리에 의존하지 않아도 되도록
`parse`와 `schema`를 노출한다.

로컬 필드 검증과 변환에는 스키마를 쓴다. 파싱된 커넥션 전체나 인증 항목 여러 개가
필요한 규칙에는 유형 수준의 `validate` 콜백을 쓴다.

예를 들어 유형은 중복된 계정 식별자를 거부할 수 있다.

```ts
validate({ auth }) {
  const accountIds = auth.flatMap(entry =>
    entry.accountId ? [entry.accountId] : [],
  );
  if (new Set(accountIds).size !== accountIds.length) {
    throw new InputError('Account IDs must be unique');
  }
},
```

어떤 규칙을 어겼는지 알 수 있는 메시지로 `InputError`를 던진다. 설정 파이프라인이
커넥션 유형과 소스 정보를 덧붙인다.

## 인증 선택 정의하기

`matchAuth`가 없으면 서비스는 호출한 플러그인에 보이는 첫 번째
[인증 항목](./01-concepts.md#authentication-entry)을 반환한다.
[플러그인 범위 지정](./01-concepts.md#plugin-scoping)으로 그 플러그인에 명시적으로
일치한 항목은 제한 없는 항목보다 앞에 놓인다.

선택이 쿼리나 방식 우선순위에 따라 달라지면 `matchAuth`를 구현한다. 이 함수는 호출한
플러그인에 보이는 항목과 조회 전략에서 추론한 쿼리만 받는다. 항목 하나나
`undefined`를 반환한다.

```ts
matchAuth(authMethods, query) {
  const organization = new URL(query.url).pathname.split('/').filter(Boolean)[0];

  return (
    authMethods.find(
      auth => auth.method === 'app' && auth.orgs?.includes(organization),
    ) ?? authMethods.find(auth => auth.method === 'token')
  );
},
```

선택은 결정적으로 유지하고 우선순위를 문서화한다. 서비스는 선택이 끝난 뒤 선택된
방식이 소비자의 `authMethods` 목록에 있는지 확인한다. 소비자가 지원하는 방식을 찾으려고
`matchAuth`를 다시 호출하지는 않는다.

## 유형 등록하기

`packages/connections/src/definitions/types.ts`의 `connectionTypes` 레지스트리에
정의를 추가한다.

```ts
import { AcmeConnectionType } from '../schema/acme';

export const connectionTypes = createConnectionTypes({
  // 기존 정의는 생략한다.
  acme: AcmeConnectionType,
});
```

레지스트리 키는 정의의 `type`과 같아야 한다. 등록하면 키가 `ConnectionTypeKey`에
추가되고, `ConnectionsService.find`와 `Connection`에서 쿼리, 인증, 결과 타입 추론을
쓸 수 있다.

`AcmeConnection`이나 `AcmeTokenAuthentication` 같은 별도 공개 타입을 추가하지
않는다. 소비자는 레지스트리에서 그 형태를 도출할 수 있다.

```ts
import type { Connection } from '@backstage/connections';

type AcmeTokenConnection = Connection<'acme', 'token'>;
```

## 유형 테스트하기

집중된 테스트 묶음으로 계약 전체를 다룬다.

- 유효한 커넥션 필드와 잘못된 커넥션 필드
- 모든 인증 방식 스키마
- 해당하는 경우 예약 필드와 알 수 없는 방식의 동작
- 일치하는 항목이 없을 때를 포함한 `matchAuth` 우선순위
- 커넥션 전체 검증 규칙
- 기본 서비스를 통한 조회
- 조회 쿼리와 반환된 인증 값의 타입 추론
- 범용 도구가 특정 형태에 의존한다면 JSON Schema 출력
- 유형이 기존 통합을 대체한다면 레거시 통합 변환

단언 하나짜리 테스트를 많이 두기보다 관련된 단언 여러 개를 담은 테스트 몇 개를 두는
편이 좋다.

## 기존 유형 발전시키기

커넥션 유형 변경은 설정 계약과 플러그인 계약을 모두 바꾸는 일로 다룬다.

### 선택적 커넥션 필드 추가하기

선택적 기본 필드는 대개 추가만 하는 변경이다. 필드의 의미와, 필드가 빠졌을 때
소비자가 대체 값을 제공해야 하는지를 문서화한다.

### 인증 방식 추가하기

방식은 유형 유니언에 추가되는 변경이지만, 소비자는 `authMethods`에 나열하고 반환된
변형을 처리해야 이를 쓸 수 있다. 우선순위를 바꾸기 전에 `matchAuth`를 검토한다.
기존 쿼리에 새 방식이 선택되면 이전 소비자는 새 방식을 지원할 때까지
`NotAllowedError`를 받는다.

### 검증이나 필수 필드 변경하기

필드를 필수로 만들거나, 방식을 제거하거나, 전에 받아들이던 설정을 거부하는 것은
호환성을 깨는 설정 변경이다. 리포지터리의 API 검토 규칙과 체인지셋(changeset) 규칙을
따르고, 명확한 마이그레이션 방법을 제공한다.

### 별도 유형 추가하기

엔드포인트 모델이나 조회 동작이 기존 계약과 호환되지 않으면 새 유형 키를 쓴다. 그러면
기존 소비자와 새 소비자가 각자 마이그레이션할 수 있다.

## 기여 검증하기

커넥션 유형과 기본 서비스를 대상으로 테스트를 실행한 뒤, 리포지터리 루트에서 필수
리포지터리 검사를 실행한다.

```shell
CI=1 yarn test packages/connections/src/schema/acme.test.ts
yarn tsc
yarn lint --fix
yarn build:api-reports
```

이 문서를 추가하거나 갱신하고, 유형의 영향을 받는 모든 배포 패키지에 체인지셋을
포함한다. 생성된 API 보고서를 검토해 레지스트리가 의도한 공개 표면만 노출하는지
확인한다.
