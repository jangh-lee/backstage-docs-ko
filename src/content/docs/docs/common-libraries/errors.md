---
title: 오류 처리
description: "@backstage/errors로 오류를 만들고, 식별하고, 처리하기"
---

`@backstage/errors` 패키지는 프론트엔드와 백엔드 코드가 함께 쓰는 오류 유형과
유틸리티를 제공한다. 비즈니스 로직의 실패를 표현하고, 공유 생성자에 의존하지 않고
오류를 식별하는 데 쓴다.

개별 API 시그니처는
[패키지 API 참조](https://backstage.io/api/stable/modules/_backstage_errors.html)를 본다.

## 오류 유형 고르기

작업이 실패한 이유를 나타내는 공통 오류 유형을 고른다.

| 오류 유형 | 쓰는 경우 |
| --- | --- |
| `InputError` | 입력 형식이 잘못되어 처리할 수 없다. |
| `AuthenticationError` | 필요한 인증 정보가 올바르게 제공되지 않았다. |
| `NotAllowedError` | 인증된 호출자에게 해당 작업을 수행할 권한이 없다. |
| `NotFoundError` | 요청한 리소스가 없다. |
| `ConflictError` | 작업이 리소스의 현재 상태와 충돌한다. |
| `NotModifiedError` | 이전 요청 이후 리소스가 바뀌지 않았다. |
| `NotImplementedError` | 요청한 기능을 지원하지 않는다. |
| `ServiceUnavailableError` | 서비스가 작업을 처리할 준비가 되지 않았다. |

이 오류는 애플리케이션 실패를 나타낸다. 요청 계층의 HTTP 오류에는 사용 중인
HTTP 프레임워크의 오류 관례를 따른다.

## 오류 식별하기

정적 `.is(value)` 가드로 알 수 없는 값의 타입을 좁힌다.

```ts
import { AuthenticationError, NotAllowedError } from '@backstage/errors';

function describeError(error: unknown): string {
  if (AuthenticationError.is(error)) {
    return `Authentication failed: ${error.message}`;
  }
  if (NotAllowedError.is(error)) {
    return `Access denied: ${error.message}`;
  }
  return 'The operation failed';
}
```

가드는 명시적인 문자열 `name`과 기본 오류 형태를 검사한다. 기본 오류 형태란 비어
있지 않은 문자열 name과 문자열 message가 있는, 배열이 아닌 객체다. 공통 오류
유형에서는 정의된 `cause`도 오류 형태여야 한다. 그래서 패키지 사본이 여러 개이거나
오류를 직렬화한 뒤처럼 생성자가 같지 않을 수 있는 상황에서도 동작한다.

검사는 일부러 가볍게 만들었다. 이름이 일치하면 의도한 오류 유형이라고 가정하며,
임의의 데이터를 완전히 검증하지는 않는다.

특정 이름이 없는 일반 오류 형태는 `isError(value)`로 확인한다. 값이 오류 형태가
아니면 예외를 던지려면 `assertError(value)`를, 알 수 없는 값을 오류 형태 객체로
바꾸려면 `toError(value)`를 쓴다.

## ForwardedError로 컨텍스트 더하기

원래 오류의 이름을 유지하면서 컨텍스트를 더하려면 `ForwardedError`를 쓴다.

```ts
import { AuthenticationError, ForwardedError } from '@backstage/errors';

const cause = new AuthenticationError('Credentials have expired');
const error = new ForwardedError('Failed to load the resource', cause);

AuthenticationError.is(error); // true
error.cause === cause; // true
```

메시지에는 더한 컨텍스트와 원인이 모두 들어간다. 원인이 오류 형태가 아니면
전달된 오류는 `Error`라는 이름을 쓴다.

`ForwardedError`는 고정된 오류 이름이 없으므로 `.is` 가드가 없다. 대신 이 오류가
전달하는 오류 유형을 식별한다.

## 실패한 응답 처리하기

실패한 fetch 응답을 오류로 바꾸려면 `ResponseError.fromResponse`를 쓴다.
오류를 만들면 응답 본문을 소비하므로 응답 상태를 먼저 확인한다.

```ts
import { ResponseError } from '@backstage/errors';

const response = await fetch('/api/example/resources');
if (!response.ok) {
  throw await ResponseError.fromResponse(response);
}
```

반환된 오류에는 소비된 `response`, 파싱한 `body`, 원격 오류인 `cause`,
`statusCode`, `statusText`가 담긴다. 파서는 Backstage `ErrorResponseBody`
형식을 기대하며, 이 형식을 읽을 수 없으면 대체 본문을 만든다.

이 래퍼를 식별하려면 `ResponseError.is(error)`를 쓴다. 원격 실패를 식별하려면
`error.cause`에 공통 오류 가드를 쓴다.

```ts
import { NotFoundError, ResponseError } from '@backstage/errors';

function isMissingResource(error: unknown): boolean {
  return ResponseError.is(error) && NotFoundError.is(error.cause);
}
```

`ResponseError.is`는 이름과 기본 오류 형태를 검사하고, 원인이 오류 형태인지
요구하며, 원시 상태 필드의 타입을 검사한다. `response`와 `body`가 배열이 아닌
객체인지는 검사하지만 그 안의 내용까지 검증하지는 않는다.

## 사용자 정의 오류 정의하기

`CustomErrorBase`를 확장하면 message, stack, 선택적 cause 처리를 얻는다. 오류에
명시적인 이름을 주고, 내보낸 `isErrorWithName` 헬퍼로 가드를 구현한다. 오류 유형에
필요한 추가 필드도 검사한다.

```ts
import { CustomErrorBase, isErrorWithName } from '@backstage/errors';

class ResourceError extends CustomErrorBase {
  name = 'ResourceError' as const;

  constructor(readonly resourceId: string, cause?: unknown) {
    super(`Failed to load resource '${resourceId}'`, cause);
  }

  static is(value: unknown): value is ResourceError {
    return (
      isErrorWithName(value, 'ResourceError') &&
      typeof value.resourceId === 'string'
    );
  }
}
```

`isErrorWithName`은 공통 오류 가드와 같은 기본 형태와 선택적 cause를 검사한다.
추가 필드는 검사하지 않는다. 상속받은 가드는 그 가드를 선언한 타입으로 좁히므로,
하위 클래스에 추가 검사가 필요하면 가드를 더한다. `CustomErrorBase` 자체에는
`.is` 가드가 없다.

## 오류 직렬화하기

JSON과 호환되는 오류 표현을 만들려면 `serializeError(error)`를, 이를 다시 오류로
바꾸려면 `deserializeError(data)`를 쓴다. 오류 이름이 유지되므로 결과의 생성자가
원래 오류의 생성자와 달라도 이름 기반 가드로 식별할 수 있다.

스택 트레이스는 기본적으로 빠진다. 받는 쪽에 필요하면 `serializeError`를 호출할 때
`includeStack: true`를 설정한다. 받는 쪽과 공유할 오류 정보는 직접 고른다. 스택을
빼더라도 메시지나 다른 필드에 있는 민감한 정보가 지워지지는 않는다.
