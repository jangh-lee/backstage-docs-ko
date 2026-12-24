---
title: 둘러보기
slug: docs/golden-path/plugins/frontend/poking-around
description: 기본 프론트엔드 플러그인 구조와 컴포넌트 살펴보기
---

`yarn new --select frontend-plugin --option pluginId=todo --option owner=`가 생성한 코드를 차례로 살펴보자.

## 플러그인 정의

`plugins/todo/src/plugin.tsx`를 연다. 이 파일이 플러그인의 진입점이다.

```tsx
import {
  createFrontendPlugin,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';

import { rootRouteRef } from './routes';

export const page = PageBlueprint.make({
  params: {
    path: '/todo',
    routeRef: rootRouteRef,
    loader: () => import('./components/TodoPage').then(m => <m.TodoPage />),
  },
});

export const todoPlugin = createFrontendPlugin({
  pluginId: 'todo',
  extensions: [page],
  routes: {
    root: rootRouteRef,
  },
});
```

- `createFrontendPlugin`은 플러그인을 Backstage에 등록한다.
- `PageBlueprint.make`는 페이지 익스텐션을 정의한다. 페이지 익스텐션은
  `TodoPage` 컴포넌트를 지연 로딩하는 앱 안의 라우트다.
- `rootRouteRef`는 다른 플러그인이 이 플러그인 페이지로 링크할 때 쓸 수 있는
  라우트 참조다.

## TodoPage 컴포넌트

`plugins/todo/src/components/TodoPage/TodoPage.tsx`를 연다. 이 컴포넌트는
백엔드에서 데이터를 가져와 렌더링한다.

```tsx
const { value: todos, loading, error } = useTodos();
```

`useTodos` 훅은 Backstage의 <strong>`fetchApiRef`</strong>로 `plugin://todo/todos`를 요청한다.

- <strong>`fetchApiRef`</strong>는 브라우저 `fetch`를 감싸서 인증 자격 증명을 자동으로
  주입하고, `plugin://` URL 스킴을 알맞은 백엔드 플러그인 엔드포인트(예:
  `http://localhost:7007/api/todo/todos`)로 변환한다.

백엔드가 실행 중이 아니면 페이지는 예제 데이터로 대체한다. 그래서 플러그인은
설치 직후에도 제대로 렌더링된다.

## TodoList 컴포넌트

`plugins/todo/src/components/TodoList/TodoList.tsx`를 연다. 이 컴포넌트는 할 일
목록을 props로 받아 `@backstage/ui`의 `Table`로 렌더링하는 표현 컴포넌트다.

`TodoItem` 타입은 백엔드 플러그인이 반환하는 형태와 같다.

```ts
export type TodoItem = {
  title: string;
  id: string;
  createdBy: string;
  createdAt: string;
};
```

## 페이지 구조 이해하기

스캐폴딩된 플러그인은 `@backstage/ui`와 `@backstage/core-components`의
컴포넌트를 사용해 모든 Backstage 플러그인에서 페이지의 모양과 느낌을 일관되게
맞춘다.

- 페이지 상단 바는 보통 페이지 컴포넌트 안의 사용자 정의 `Header`가 아니라
  바깥의 `PageLayout`(기본 앱에서는 주로 `PluginHeader`)이 제공한다.
- `Container`는 페이지의 주요 콘텐츠 영역이다(`@backstage/ui`).
- `Table`은 열 설정에 따라 데이터 테이블을 렌더링한다(`@backstage/ui`).
- `Progress`는 로딩 표시를 보여 준다(`@backstage/core-components`).

플러그인을 Backstage의 나머지 부분과 시각적으로 일관되게 유지하는 것이 중요하다.
사용자는 어떤 플러그인을 쓰든 익숙하게 느껴야 한다.
