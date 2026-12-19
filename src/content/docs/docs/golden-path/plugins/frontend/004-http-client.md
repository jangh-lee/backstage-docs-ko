---
title: HTTP 클라이언트
slug: docs/golden-path/plugins/frontend/http-client
description: 프론트엔드 플러그인에서 백엔드 데이터를 가져오는 HTTP 클라이언트를 만드는 방법
---

스캐폴딩된 `TodoPage`는 이미 백엔드에서 데이터를 가져온다. 이것이 어떻게
동작하는지, 그리고 어떻게 확장할 수 있는지 살펴보자.

## 스캐폴딩된 코드의 동작 방식

`plugins/todo/src/components/TodoPage/TodoPage.tsx`를 열고 `useTodos` 훅을 본다.

```tsx
function useTodos() {
  const { fetch } = useApi(fetchApiRef);

  return useAsync(async (): Promise<TodoItem[]> => {
    const response = await fetch(`plugin://todo/todos`);

    if (!response.ok) {
      throw new Error(
        `Failed to fetch todos: ${response.status} ${response.statusText}`,
      );
    }

    const data = await response.json();
    return data.items;
  });
}
```

여기서는 Backstage의 `fetchApi`를 사용한다. `fetchApi`는 브라우저 `fetch`를
감싸고 다음 두 가지를 자동으로 처리한다.

1. 인증 자격 증명을 주입한다. `Authorization` 헤더를 직접 붙일 필요가 없다.
2. `plugin://<pluginId>` URL 스킴을 인스턴스의 실제 플러그인 URL로 변환한다.

`@react-hookz/web`의 `useAsync` 훅은 마운트될 때 비동기 함수를 실행하고
`[{ status, result, error }, { execute }]`를 반환한다. 컴포넌트는 이 값으로 로딩
스피너를 보여 주거나, 백엔드 요청이 실패하면 예제 할 일 항목을, 성공하면 가져온
할 일 목록을 보여 준다.

## 직접 해 보기

프론트엔드와 백엔드가 모두 실행 중인지 확인한다(리포지터리 루트에서
`yarn start`를 실행하면 둘 다 시작된다). `http://localhost:3000/todo`로 이동하면
백엔드에서 가져온 할 일이 보여야 한다.

:::tip
[백엔드 골든 패스](../backend/002-poking-around.md)에서 설명한 대로 `curl`로 할
일을 만든 다음, 프론트엔드 페이지를 새로 고치면 새 항목이 나타난다.
:::

## 클라이언트 클래스 분리하기

<!-- TODO: Update this to be a Utility API + discuss mocking in tests. -->

엔드포인트가 여러 개인 플러그인은 전용 클라이언트 클래스를 분리하면 컴포넌트가
렌더링에만 집중할 수 있다. `plugins/todo/src/api/TodoClient.ts`를 만든다.

```ts
import { FetchApi } from '@backstage/frontend-plugin-api';
import type { TodoItem } from '../components/TodoList';

export class TodoClient {
  readonly #fetchApi: FetchApi;

  constructor(options: { fetchApi: FetchApi }) {
    this.#fetchApi = options.fetchApi;
  }

  async listTodos(): Promise<TodoItem[]> {
    const response = await this.#fetchApi.fetch(`plugin://todo/todos`);

    if (!response.ok) {
      throw new Error(
        `Failed to fetch todos: ${response.status} ${response.statusText}`,
      );
    }

    const data = await response.json();
    return data.items;
  }

  async createTodo(title: string): Promise<TodoItem> {
    const response = await this.#fetchApi.fetch(`plugin://todo/todos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    });

    if (!response.ok) {
      throw new Error(
        `Failed to create todo: ${response.status} ${response.statusText}`,
      );
    }

    return response.json();
  }
}
```

스캐폴딩된 예제에서는 선택 사항이지만, 플러그인이 커질수록 가치가 커진다.

## OpenAPI로 생성한 클라이언트

OpenAPI 스키마로 클라이언트를 생성해 프론트엔드와 백엔드를 동기화된 상태로
유지할 수도 있다. 백엔드 플러그인이 OpenAPI 명세를 노출한다면(자세한 내용은
[백엔드 골든 패스](../backend/001-first-steps.md) 참고), API가 바뀔 때마다 자동으로
갱신되는 타입 안전 클라이언트를 생성할 수 있다. 이 방식은 시간이 지나면서
프론트엔드와 백엔드가 서로 어긋날 위험을 줄인다.
