---
title: 테스트 데이터로 OpenAPI 스펙 검증
description: 테스트 트래픽으로 OpenAPI 스펙을 검증하는 방법
---

## 테스트 케이스를 이용한 OpenAPI 검증

OpenAPI 스펙 검증은 `@backstage/backend-openapi-test-utils`의 `wrapServer`로 테스트 서버를 감싸서 수행한다. 이 프록시는 테스트 중 모든 요청과 응답을 가로채 OpenAPI 스펙에 맞는지 검증한다.

이 패키지는 테스트 전용이므로 개발 의존성으로 추가한다.

```bash
yarn --cwd plugins/<your-plugin>-backend add --dev @backstage/backend-openapi-test-utils
```

검증 오류가 발견되면 다음 중 하나로 해결할 수 있다.

1. 스펙을 직접 고친다. 보통 요청 본문이나 응답 본문이 바뀐 경우에 해당한다.
2. 테스트 케이스가 모든 값을 채운 반환값을 사용하도록 고친다.

전체 예시는 다음과 같다.

```ts
import { wrapServer } from '@backstage/backend-openapi-test-utils';
import express from 'express';
import type { Server } from 'node:http';
import request from 'supertest';
import { createRouter } from './router';

describe('createRouter', () => {
  let app: Server;

  beforeAll(async () => {
    const router = await createRouter();
    app = await wrapServer(express().use(router));
  });

  // 나쁜 예: 빈 객체는 스펙의 필수 속성을 충족하지 못하므로
  // OpenAPI 검증 프록시가 테스트를 실패시킨다.
  it('should not use an empty mock', async () => {
    const entity: Entity = {} as any;
    app.get('/test', () => {
      return entity;
    });
    const response = await request(app).get('/test');
    expect(response.body).toEqual(entity);
  });

  // 좋은 예: 필수 속성이 모두 있으므로 응답이 스펙과 일치하고
  // 검증을 통과한다.
  it('should return a valid entity', async () => {
    const entity: Entity = {
      apiVersion: 'a1',
      kind: 'k1',
      metadata: { name: 'n1' },
    };
    app.get('/test', () => {
      return entity;
    });
    const response = await request(app).get('/test');
    expect(response.body).toEqual(entity);
  });
});
```
