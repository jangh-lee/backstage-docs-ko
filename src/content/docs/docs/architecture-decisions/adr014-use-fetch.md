---
title: "ADR014: HTTP fetch 라이브러리의 올바른 사용"
slug: docs/architecture-decisions/adrs-adr014
description: 데이터 fetch에 fetchApiRef, 네이티브 fetch, cross-fetch를 올바르게 사용하는 방법에 관한 아키텍처 결정 기록(ADR)
---

## 배경

지금까지는 [ADR013](./adr013-use-node-fetch.md)에 따라 Node.js 환경에서
`node-fetch` 사용을 권장해 왔다. 그 뒤 Backstage의 최소 요구 사항이 Node.js 20
이상으로 올라갔다. Node.js 플랫폼은 이 버전들에서 `undici` 기반의 안정적이고
믿을 만한 네이티브 `fetch`를 갖추었다. 또한 서드파티 라이브러리를 쓸 때 새
버전의 Node.js에서만 나타나는
[몇 가지 문제](https://github.com/backstage/backstage/issues/24590)가 있다.

## 결정

Node.js에서 실행되는 모든 코드(백엔드와 CLI 포함)는 HTTP 데이터 fetch에
네이티브 `fetch`를 사용해야 한다. `fetch` 구현을 주입하거나 참조하는 코드에서는
TypeScript 타입으로 `typeof fetch`를 사용해야 한다. 예시:

```ts
import { ResponseError } from '@backstage/errors';

// 이것은 암묵적으로 global.fetch다
const response = await fetch('https://example.com/api/v1/users.json');
if (!response.ok) {
  throw await ResponseError.fromResponse(response);
}
const users = await response.json();
```

프론트엔드 플러그인과 패키지는
[`fetchApiRef`](https://backstage.io/api/stable/variables/_backstage_core-plugin-api.index.fetchApiRef.html)를
사용하는 것이 좋다.

```ts
import { useApi } from '@backstage/core-plugin-api';

// 어떤 React 컴포넌트 안에서...
const { fetch } = useApi(fetchApiRef);

const response = await fetch('https://example.com/api/v1/users.json');
if (!response.ok) {
  throw await ResponseError.fromResponse(response);
}
const users = await response.json();
```

아이소모픽(isomorphic) 패키지는 목(mock)과 타입 정의를 위해 `cross-fetch` 패키지에
의존해야 한다. 아이소모픽 패키지의 클래스와 함수는 가능하면 `typeof fetch` 타입의
인자를 받아서, 호출하는 쪽이 원하는 `fetch` 구현을 넘길 수 있게 하는 것이 좋다.
그러면 호출하는 쪽이 플랫폼과 관계없이 호출에 인증이나 기타 정보를 덧붙이고
메트릭 등을 추적할 수 있다. 예시:

```ts
import crossFetch from 'cross-fetch';

export class MyClient {
  private readonly fetch: typeof crossFetch;

  constructor(options: { fetch?: typeof crossFetch }) {
    this.fetch = options.fetch || crossFetch;
  }

  async users() {
    return await this.fetch('https://example.com/api/v1/users.json');
  }
}
```

## 결과

Node.js 플랫폼에서 `node-fetch` 같은 서드파티 `fetch` 대체 패키지에서 점차
벗어난다.

`msw` 1.x 버전이 사용하는 `@mswjs/interceptors` 라이브러리는 [네이티브 fetch를 제대로 지원하지 않으며](https://github.com/mswjs/msw/issues/1563#issuecomment-1694249010) 앞으로도 지원하지 않을 가능성이 높다. 네이티브 fetch로 바꾸면 `msw` 기반 테스트가 트래픽을 가로채지도 차단하지도 못해 실패하기 시작할 수 있다. 일부 테스트는 새 버전의 인터셉터를 쓰는 `msw` 2.x 이상을 사용하도록 다시 작성해야 할 수 있다.
