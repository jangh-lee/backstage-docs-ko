---
title: 내장 데이터 참조
slug: docs/frontend-system/building-plugins/built-in-data-refs
description: 내장 익스텐션 데이터 참조를 설정하거나 오버라이드하는 방법
---

익스텐션 데이터 참조를 더 잘 이해하려면 먼저 [해당 아키텍처 절](../architecture/20-extensions.md#extension-data)을 읽는다.

## 내장 익스텐션 데이터 참조

데이터 참조는 익스텐션의 입력과 출력을 정의하는 데 도움이 된다. 데이터 참조는 `id`로 고유하게 식별된다. 데이터 참조를 사용하면 익스텐션 입력·출력에 강한 타입이 적용된다.

### `reactElement`

|         id          |     type      |
| :-----------------: | :-----------: |
| `core.reactElement` | `JSX.Element` |

`reactElement` 데이터 참조는 React 엘리먼트의 익스텐션 입력·출력을 정의하는 데 쓸 수 있다. 사용 예는 다음과 같다.

```tsx
import {
  createExtension,
  coreExtensionData,
} from '@backstage/frontend-plugin-api';

const examplePage = createExtension({
  name: 'example',
  output: [coreExtensionData.reactElement],
  factor() {
    return [coreExtensionData.reactElement(<h1>Example</h1>)];
  },
});
```

### `title`

|      id      |   type   |
| :----------: | :------: |
| `core.title` | `string` |

`title` 데이터 참조는 문자열 제목의 익스텐션 입력·출력을 정의하는 데 쓸 수 있다.

### `icon`

|     id      |     type      |
| :---------: | :-----------: |
| `core.icon` | `IconElement` |

`icon` 데이터 참조는 아이콘 엘리먼트의 익스텐션 입력·출력을 정의하는 데 쓸 수 있다. 타입은 `@backstage/frontend-plugin-api`의 `IconElement`(`JSX.Element | null`)다. 아이콘 크기는 정확히 24x24픽셀이어야 한다.

### `routePath`

|         id          |   type   |
| :-----------------: | :------: |
| `core.routing.path` | `string` |

`routePath` 데이터 참조는 문자열 경로의 익스텐션 입력·출력을 정의하는 데 쓸 수 있다.

### `routeRef`

|         id         |    type    |
| :----------------: | :--------: |
| `core.routing.ref` | `RouteRef` |

`routeRef` 데이터 참조는 라우트 참조의 익스텐션 입력·출력을 정의하는 데 쓸 수 있다.

### 기타 데이터 참조

플러그인을 만들다 보면 프론트엔드 시스템의 다른 데이터 참조도 마주칠 수 있다. 대부분 시스템 코어 내부의 유스케이스를 위해 만들어졌지만, 플러그인에서도 사용할 수 있다.
