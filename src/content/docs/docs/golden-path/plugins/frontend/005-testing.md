---
title: 테스트
slug: docs/golden-path/plugins/frontend/testing
description: Backstage 프론트엔드 플러그인 컴포넌트의 테스트를 작성하는 방법
---

스캐폴딩된 플러그인에는 테스트가 이미 들어 있다. 테스트가 어떻게 동작하는지,
어떻게 확장하는지 살펴보자.

## 단위 테스트

Backstage 프론트엔드 플러그인은 테스트 러너로 **Jest**를, 컴포넌트 렌더링에
**React Testing Library**를, HTTP 요청 가로채기에 **MSW**(Mock Service Worker)를
사용한다.

### TodoList 테스트

`plugins/todo/src/components/TodoList/TodoList.test.tsx`를 연다. `TodoList`
컴포넌트는 표현 컴포넌트이므로 테스트가 간단하다. 데이터를 넘기고 렌더링되는지
확인하면 된다.

```tsx
await renderInTestApp(<TodoList todos={todos} />);

expect(screen.getByText('First task')).toBeInTheDocument();
```

`@backstage/frontend-test-utils`의 `renderInTestApp`은 컴포넌트 주위에 최소한의
Backstage 앱 컨텍스트를 만들고, 컴포넌트가 의존할 수 있는 표준 API를 모두
제공한다.

### TodoPage 테스트

`plugins/todo/src/components/TodoPage/TodoPage.test.tsx`를 연다. `TodoPage`
컴포넌트는 백엔드에서 데이터를 가져오므로, 테스트는 MSW로 HTTP 요청을 가로채
테스트 데이터를 반환한다.

```tsx
const server = setupServer();
registerMswTestHooks(server);

it('renders todos from the backend', async () => {
  server.use(
    http.get('*/api/todo/todos', () =>
      HttpResponse.json({
        items: [{ id: '1', title: 'Mocked task' /* ... */ }],
      }),
    ),
  );

  await renderInTestApp(<TodoPage />);

  expect(await screen.findByText('Mocked task')).toBeInTheDocument();
});
```

몇 가지 짚어 둘 점이 있다.

- <strong>`registerMswTestHooks`</strong>는 테스트마다 MSW 서버를 설정하고 정리한다. 그래서
  핸들러가 테스트 사이에 새어 나가지 않는다.
- <strong>`screen.findByText`</strong>는 요소가 나타날 때까지 기다리는 프로미스를 반환한다.
  명시적인 `waitFor` 호출 없이도 데이터 가져오기의 비동기 특성을 처리한다.
- URL 패턴 `*/api/todo/todos`는 호스트와 상관없이 일치한다. 따라서 테스트가
  디스커버리 API가 변환한 기본 URL에 의존하지 않는다.

테스트는 오류 상황도 다룬다. 백엔드가 500 상태를 반환하면 컴포넌트는 오류
패널을 표시하는 대신 예제 할 일 항목을 렌더링한다.

### 테스트 실행하기

리포지터리 루트에서 실행한다.

```sh
yarn test plugins/todo
```

### 테스트 더 작성하기

플러그인에 기능을 추가할 때도 같은 패턴을 따른다.

- 표현 컴포넌트는 props를 넘기고 렌더링 결과를 검증한다.
- 데이터를 가져오는 컴포넌트는 MSW로 HTTP 응답을 목(mock) 처리한다.
- 비동기 검증에는 `waitFor`보다 `screen.findByText`를 선호한다.
- 성공 경로와 오류 경로를 모두 테스트한다.

## 통합 테스트

엔드 투 엔드 검증에는 **Playwright**로 실제 브라우저에서 실행 중인 Backstage
인스턴스를 대상으로 플러그인을 테스트할 수 있다. 통합 테스트는 라우팅 문제, CSS
회귀, 전체 API 왕복 문제처럼 단위 테스트가 잡지 못하는 문제를 잡아낸다.

할 일 페이지의 기본 Playwright 테스트는 다음과 같다.

```ts
import { test, expect } from '@playwright/test';

test('todo page shows the todo list', async ({ page }) => {
  await page.goto('/todo');
  await expect(page.getByText('Welcome to todo!')).toBeVisible();
  await expect(page.getByRole('table')).toBeVisible();
});
```

통합 테스트는 핵심 사용자 흐름에서 가장 가치가 크다. 대부분의 컴포넌트 수준
검증에는 앞에서 설명한 단위 테스트 방식이 설정은 적고 피드백은 더 빠르다.
