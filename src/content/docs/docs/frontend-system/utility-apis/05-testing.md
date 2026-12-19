---
title: 유틸리티 API로 테스트하기
slug: docs/frontend-system/utility-apis/testing
description: 유틸리티 API 목 만들기와 테스트
sidebar:
  label: 테스트
---

`@backstage/frontend-test-utils`의 `mockApis` 네임스페이스는 코어 유틸리티 API의
테스트용 구현을 제공한다. `coreApis.internal` 아래에 모인 것을 포함해 `coreApis`의
모든 API에는 대응하는 `mockApis.<name>.mock()` 헬퍼가 있다. 상태나 그 밖의 동작이
필요한 테스트를 위해 기능하는 페이크 인스턴스를 제공하는 API도 있다.

## Jest 목 만들기

`.mock()`을 호출하면 메서드가 평범한 `jest.fn()` 함수인 API가 만들어진다.
기본적으로 구현이 없고 `undefined`를 반환한다. 테스트에서 쓰는 메서드는
부분 구현을 넘겨서 설정한다.

```ts
import { mockApis } from '@backstage/frontend-test-utils';

const discovery = mockApis.discovery.mock({
  getBaseUrl: async pluginId => `http://example.com/api/${pluginId}`,
});

await discovery.getBaseUrl('catalog'); // 'http://example.com/api/catalog'
expect(discovery.getBaseUrl).toHaveBeenCalledWith('catalog');
```

부분 구현으로 넘긴 메서드를 포함해 모든 메서드는 계속 Jest 목이다.
평소처럼 Jest 메서드로 동작을 바꾸고 단언할 수 있다.

```ts
discovery.getBaseUrl.mockResolvedValue('http://other.example.com/catalog');
await expect(discovery.getBaseUrl('catalog')).resolves.toBe(
  'http://other.example.com/catalog',
);
expect(discovery.getBaseUrl).toHaveBeenCalledTimes(2);
```

`.mock()`을 호출할 때마다 독립된 인스턴스가 만들어진다. 테스트에서 응답을
제어하거나, 실패를 흉내 내거나, 호출을 검사해야 할 때 목을 쓴다.

<a id="provide-apis-to-components-and-extensions"></a>

## 컴포넌트와 익스텐션에 API 제공하기

목을 `renderInTestApp`, `renderTestApp`, `TestApiProvider`에 바로 넘긴다.
헬퍼가 각 인스턴스를 해당 API 참조와 연결하므로 참조를 따로 제공할 필요가 없다.

```tsx
import { renderInTestApp, mockApis } from '@backstage/frontend-test-utils';

const discovery = mockApis.discovery.mock({
  getBaseUrl: async () => 'http://example.com/api/catalog',
});

await renderInTestApp(<MyComponent />, { apis: [discovery] });
```

익스텐션에도 같은 `apis` 옵션을 쓴다.

```tsx
import { renderTestApp, mockApis } from '@backstage/frontend-test-utils';

renderTestApp({
  extensions: [myExtension],
  apis: [mockApis.permission()],
});
```

컴포넌트를 단독으로 렌더링할 때는 `TestApiProvider`로 감싼다.

```tsx
import { render } from '@testing-library/react';
import { TestApiProvider, mockApis } from '@backstage/frontend-test-utils';

render(
  <TestApiProvider apis={[mockApis.identity({ displayName: 'Test User' })]}>
    <MyComponent />
  </TestApiProvider>,
);
```

어떤 API 구현이든 `[apiRef, implementation]` 튜플로 제공할 수도 있다.
목, 페이크, 튜플을 같은 `apis` 배열에 섞어 쓸 수 있다.

```tsx
await renderInTestApp(<MyComponent />, {
  apis: [discovery, [myCustomApiRef, myCustomApiInstance]],
});
```

튜플 구현은 테스트에서 쓰는 멤버만 제공하면 된다. `ApiRef<Promise<MyApi>>` 같은
프로미스 값 API에는 동기 부분 구현을 넘겨서 API 접근이 일시 중단되지 않게 할 수 있다.

```tsx
renderInTestApp(<MyComponent />, {
  apis: [[myAsyncApiRef, { greet: jest.fn(() => 'Hello!') }]],
});
expect(screen.getByText('Hello!')).toBeInTheDocument();
```

이 편의 기능은 테스트 목 튜플에만 해당한다. API 참조와 프로덕션 팩토리는
선언한 타입을 유지한다. 테스트 헬퍼는 목을 바꾸지 않고 그대로 전달하므로
홀더 직접 조회도 평범한 객체를 반환한다. 일시 중단, 거부, 또는 `.then()` 같은
프로미스 메서드를 쓰는 소비자를 테스트할 때는 프로미스를 넘긴다.

```tsx
renderInTestApp(<MyComponent />, {
  apis: [[myAsyncApiRef, Promise.resolve({ greet: jest.fn(() => 'Hello!') })]],
});
expect(await screen.findByText('Hello!')).toBeInTheDocument();
```

`createApiMock`은 프로미스로 감싼 구현을 풀지 않는다. 이행된 구현의 메서드를
`jest.fn()`으로 목 처리하고, 그 목이나 목의 프로미스를 튜플로 넘긴다.
재사용할 수 있는 완전한 목이 필요하면
`attachMockApiFactory(myAsyncApiRef, Promise.resolve(mock))`를 쓴다.

### 테스트 앱 기본값

`renderInTestApp`과 `renderTestApp`은 알림(alert), 오류, OAuth 요청, 스토리지,
토스트 알림의 메모리 내 페이크를 제공한다. 예를 들어 스토리지는 테스트 앱마다
따로 유지되고, 토스트를 게시하면 알림을 표시하지 않고 메시지만 기록한다.
`apis`에 명시한 항목이 이 기본값을 대체한다. 테스트 앱은 오류 페이크를
`collect: true`로 설정해, 경고를 표시하거나 전역 오류 핸들러를 설치하지 않고
오류를 기록한다.

기능이 제공하는 API 익스텐션도 이 기본값을 오버라이드할 수 있다. 설치된
익스텐션과 앱 연결에 의존하는 API는 테스트 앱의 구현을 쓰므로 라우트, 테마
프로바이더, 번역, 플러그인 사용자 정의를 계속 쓸 수 있다.

## 기능하는 페이크 인스턴스 사용하기

`.mock()` 없이 API 헬퍼를 바로 호출하면 기능하는 페이크가 만들어진다.
페이크는 알림 수집이나 메모리 내 상태 갱신 같은 쓸모 있는 동작을 구현한다.
테스트하는 컴포넌트에 입력을 제공하거나 그 효과를 검사할 때 쓴다.
메서드가 평범한 함수이므로 Jest 호출 단언은 적용되지 않는다.

예를 들어 `AppHeader`가 설정한 애플리케이션 제목을 표시하는지 테스트해 보자.
설정 페이크를 넘기고 컴포넌트가 렌더링한 결과에 대해 단언한다.

```tsx
import { screen } from '@testing-library/react';
import { mockApis, renderInTestApp } from '@backstage/frontend-test-utils';
import { AppHeader } from './AppHeader';

it('displays the configured application title', async () => {
  const config = mockApis.config({ data: { app: { title: 'Test App' } } });
  await renderInTestApp(<AppHeader />, { apis: [config] });

  expect(
    await screen.findByRole('heading', { name: 'Test App' }),
  ).toBeInTheDocument();
});
```

### 사용할 수 있는 페이크 인스턴스

| 헬퍼                                        | 동작                                                                                                         |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `mockApis.alert()`                          | 레거시 Alert API 페이크. 새 테스트에는 `mockApis.toast()`를 쓴다. `getAlerts()`, `clearAlerts()`, `waitForAlert()` 제공 |
| `mockApis.analytics()`                      | 분석 이벤트를 수집한다. `getEvents()` 제공                                                                   |
| `mockApis.appLanguage(options?)`            | `availableLanguages` 중에서 고르며 `defaultLanguage` 또는 영어로 시작한다. 언어가 바뀌면 구독자를 갱신하고, 언어를 넘기지 않으면 선택을 초기화한다 |
| `mockApis.appLifecycle(options?)`           | `finalized: false`를 넘기지 않으면 완료 상태로 시작한다. `setFinalized()`는 상태를 바꾸고 구독자에게 알린다  |
| `mockApis.appTheme(options?)`               | 넘긴 `themes`와 선택적 `activeThemeId`를 노출한다. 테마를 선택하면 브라우저 스토리지 없이 구독자를 갱신한다 |
| `mockApis.config({ data })`                 | 평범한 JSON 객체에서 설정을 읽는다                                                                           |
| `mockApis.discovery({ baseUrl })`           | `${baseUrl}/api/${pluginId}`를 반환한다. 기본 base URL은 `http://example.com`                                |
| `mockApis.error(options?)`                  | 기본적으로 예상치 못한 오류가 나면 던진다. `collect: true`이면 `getErrors()`와 `waitForError()`로 오류를 수집한다 |
| `mockApis.featureFlags(options?)`           | 플래그 상태를 메모리에 유지한다. `getState()`, `setState()`, `clearState()` 제공                             |
| `mockApis.fetch(options?)`                  | 네이티브 `fetch`를 감싼다. 아이덴티티 주입과 플러그인 프로토콜 지원                                          |
| `mockApis.icons({ icons })`                 | 넘긴 아이콘 요소를 키로 조회한다. 기본값은 빈 컬렉션                                                         |
| `mockApis.identity(options?)`               | 설정 가능한 사용자 아이덴티티, 소유권, 자격 증명, 프로필 정보를 제공한다                                     |
| `mockApis.oauthRequest()`                   | 대기 중인 OAuth 요청을 조율하고 요청된 스코프를 합친다. `authRequest$()` 구독자가 요청을 실행하거나 거부한다 |
| `mockApis.permission(options?)`             | 기본값은 `ALLOW`. 고정된 인가 결과나 핸들러를 받는다                                                         |
| `mockApis.pluginHeaderActions({ actions })` | 플러그인 ID로 헤더 액션 배열을 조회한다. 기본값은 빈 컬렉션                                                  |
| `mockApis.storage({ data })`                | 별도 버킷을 포함해 스토리지를 메모리에 유지한다                                                              |
| `mockApis.toast()`                          | `getToasts()`로 활성 토스트 메시지를 수집한다. 개별 메시지 닫기를 처리하며, 시간 제한은 예약하지 않는다      |
| `mockApis.translation()`                    | 번역 참조의 기본 메시지를 반환한다                                                                           |

`permission` 헬퍼는 `coreApis` 밖에서 정의된 권한 플러그인의 API용이다.

## 플러그인별 테스트 헬퍼

플러그인은 자체 헬퍼를 제공할 수 있다. 예를 들어 `@backstage/plugin-catalog-react`는
`/testUtils` 진입점에서 `catalogApiMock`을 제공한다.

```tsx
import { renderTestApp } from '@backstage/frontend-test-utils';
import { catalogApiMock } from '@backstage/plugin-catalog-react/testUtils';

renderTestApp({
  extensions: [myExtension],
  apis: [catalogApiMock({ entities: [entity] })],
});
```

### 직접 헬퍼 만들기

`createApiMock`은 API 참조를 평범한 Jest 스텁 팩토리와 연결한다.
`attachMockApiFactory`는 같은 참조를 기능하는 페이크와 연결한다.

```ts
import {
  attachMockApiFactory,
  createApiMock,
} from '@backstage/frontend-test-utils';
import { myApiRef } from '@internal/plugin-example-react';

export function myApiMock(options?: { greeting?: string }) {
  return attachMockApiFactory(myApiRef, {
    greet: async () => options?.greeting ?? 'Hello!',
  });
}

export namespace myApiMock {
  export const mock = createApiMock(myApiRef, () => ({ greet: jest.fn() }));
}
```

두 방식 모두 테스트 유틸리티의 `apis` 옵션에 바로 넘길 수 있다.
