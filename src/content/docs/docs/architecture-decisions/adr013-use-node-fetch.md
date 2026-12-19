---
title: "ADR013: [대체됨] HTTP fetch 라이브러리의 올바른 사용"
slug: docs/architecture-decisions/adrs-adr013
description: 데이터 fetch에 fetchApiRef, node-fetch, cross-fetch를 올바르게 사용하는 방법에 관한 아키텍처 결정 기록(ADR)
---

:::note[대체됨]

이 ADR은 [ADR014](./adr014-use-fetch.md)로 대체되었으며 더 이상 적용되지 않는다.

:::

## 배경

데이터 fetch에 여러 HTTP 패키지를 쓰면 복잡도가 높아지고, 그 패키지들을 최신
상태로 유지하는 지원 부담도 커진다.

## 결정

백엔드(node) 패키지는 HTTP 데이터 fetch에 `node-fetch` 패키지를 사용해야 한다.
예시:

```ts
import fetch from 'node-fetch';
import { ResponseError } from '@backstage/errors';

const response = await fetch('https://example.com/api/v1/users.json');
if (!response.ok) {
  throw await ResponseError.fromResponse(response);
}
const users = await response.json();
```

프론트엔드 플러그인과 패키지는
[`fetchApiRef`](https://backstage.io/api/stable/variables/_backstage_core-plugin-api.index.fetchApiRef.html)를
사용하는 것이 좋다. 이것은 내부적으로 `cross-fetch`를 사용한다. 예시:

```ts
import { useApi } from '@backstage/core-plugin-api';

// 어떤 함수형 React 컴포넌트 안에서...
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

`axios`, `got` 같은 서드파티 패키지에서 점차 벗어난다. `node-fetch`로 전환을
마치면 이 결정을 강제하는 린트 규칙을 추가한다.
