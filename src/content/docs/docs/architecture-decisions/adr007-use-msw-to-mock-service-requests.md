---
title: "ADR007: MSW로 HTTP 요청을 목(mock) 처리한다"
slug: docs/architecture-decisions/adrs-adr007
description: MSW로 HTTP 요청을 목(mock) 처리하는 것에 관한 아키텍처 결정 기록(ADR) 로그
---

## 맥락

네트워크 요청을 목(mock) 처리하는 일은 어떤 종류의 테스트에서든 꽤 골치 아플
수 있다. 단위 테스트부터 e2e 테스트까지 저마다 요청을 목 처리하는 구현을 따로
두고 있다. 외부 커뮤니티에서는 express 스타일로 라우트를 선언해 네트워크 요청을
목 처리하는 이 라이브러리를 쓰는 흐름이 생겼다. react-testing-library도
브라우저든 node든 fetch를 직접 목 처리하는 대신 이 라이브러리를 쓰라고 권한다.

<https://github.com/mswjs/msw>

## 결정

앞으로 발생하는 모든 `fetch`나 `XMLHTTPRequest`는 `msw`로 목 처리하기로
결정했다.

예시는 다음과 같다.

```ts
import { http, HttpResponse } from 'msw';
import { setupWorker } from 'msw/browser';

const worker = setupWorker(
  http.get('*/user/:userId', () => {
    return HttpResponse.json({
      firstName: 'John',
      lastName: 'Maverick',
    });
  }),
);

// Mock Service Worker를 시작한다
worker.start();
```

좀 더 실제에 가까운 시나리오로,
[CatalogClient.test.ts](https://github.com/backstage/backstage/blob/f3245c4f8f0b6b2625c4a6d5d50161b612fb4757/plugins/catalog/src/api/CatalogClient.test.ts)에서
가져온 예는 다음과 같다.

```ts
beforeEach(() => {
  server.use(
    http.get(`${mockApiOrigin}${mockBasePath}/entities`, () => {
      return HttpResponse.json(defaultResponse);
    }),
  );
});

it('should entities from correct endpoint', async () => {
  const entities = await client.getEntities();
  expect(entities).toEqual(defaultResponse);
});
```

## 결과

- 작성할 코드가 조금 늘어난다
- 코드베이스를 점차 `msw`로 바꿔 나간다
