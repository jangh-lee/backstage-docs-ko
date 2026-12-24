---
title: 테스트
slug: docs/golden-path/plugins/backend/testing
description: Backstage 백엔드 플러그인의 단위 테스트를 작성하는 방법
sidebar:
  label: 플러그인 단위 테스트
---

## 테스트는 중요하다

지금까지 이 기능을 수동으로 많이 테스트했다. 이제 그 가정을 코드로 옮겨, 변경할 때마다 실행해 제대로 동작하는지 확인하자.

스캐폴딩된 플러그인은 테스트 러너로 **Jest**를, HTTP 요청을 보내는 데 <strong>`supertest`</strong>를, 그리고 `@backstage/backend-test-utils`의 헬퍼 몇 가지를 쓴다. 안쪽에서 바깥쪽으로 확장해 간다. 먼저 사용자가 실제로 호출하는 라우터를 테스트하고, 다음으로 연결 방식과 마이그레이션, 설정까지 다루도록 플러그인 전체를 테스트한다. 마지막으로 OpenAPI를 도입해 보내는 응답이 공개한 스펙과 일치하는지 검증한다.

아래 코드 조각은 모두 리포지터리 루트에서 다음 명령으로 실행한다.

```sh
yarn test plugins/todo-backend
```

## 라우터 수준 테스트

스캐폴딩된 플러그인에는 `src/router.test.ts`가 이미 들어 있다. 이 테스트는 실제 Express 앱 위에 라우터를 띄우고 `supertest`로 HTTP 요청을 보낸다.

```ts title="src/router.test.ts"
import { mockErrorHandler, mockServices } from '@backstage/backend-test-utils';
import express from 'express';
import request from 'supertest';
import { createRouter } from './router';

describe('createRouter', () => {
  let app: express.Express;

  beforeAll(async () => {
    const router = await createRouter({
      httpAuth: mockServices.httpAuth(),
      todoList: {
        listTodos: jest.fn().mockResolvedValue({ items: [] }),
        getTodo: jest.fn(),
        createTodo: jest.fn(),
        syncTodosFromSource: jest.fn(),
        // 이 라우트들은 호출하지 않지만 서비스 타입에서 필수다.
        listOwnedSources: jest.fn(),
        createTodos: jest.fn(),
      },
    });
    // 오류 미들웨어는 `InputError`를 400으로, `NotFoundError`를 404로 매핑한다.
    // 이 미들웨어가 없으면 Express는 이 오류들을 500 응답으로 바꾼다.
    app = express().use(router).use(mockErrorHandler());
  });

  it('returns the list of todos', async () => {
    const response = await request(app).get('/todos');

    expect(response.status).toEqual(200);
    expect(response.body).toEqual({ items: [] });
  });
});
```

여기서 익혀 둘 만한 패턴이 몇 가지 있다.

1. **`mockServices`는 모든 코어 서비스의 가짜 구현을 제공한다.** `mockServices.httpAuth()`는 자격 증명이 없으면 기본으로 목 사용자 주체를 쓴다. 따라서 `httpAuth.credentials(req, { allow: ['user'] })`를 호출하는 핸들러는 `Authorization` 헤더를 설정하지 않아도 통과한다. 다른 주체 유형으로 제한하는 핸들러(예: `allow: ['service']`)는 여전히 오류를 던진다. 인증되지 않은 요청을 명시적으로 보내려면 `@backstage/backend-test-utils`의 `mockCredentials.none.header()`를 쓰고, 단언할 수 있는 Jest 목(mock)이 필요하면 `mockServices.httpAuth.mock()`을 쓴다.
2. **라우터는 의존성을 평범한 객체로 받는다.** `createRouter`는 전역 상태를 호출하지 않고 인터페이스를 받으므로, 테스트 안에서 만든 객체를 `todoList`로 넘겨 상태 코드, 쿼리 파싱, 오류 매핑 같은 라우팅 관심사에만 집중할 수 있다. 실제 데이터베이스, 카탈로그, SCM 로직은 따로 테스트한다.
3. **단언을 여러 개 담은 꼼꼼한 테스트를 적게 쓰는 편이 낫다.** 정상 경로, 404, 검증 오류를 작은 테스트 여러 개로 쪼개지 말고 같은 `describe`에 묶는다. 테스트마다 필요한 준비가 줄고 실패했을 때 얻는 정보도 많아진다.

앞선 단계에서 추가한 라우터 전용 동작을 테스트하기에 좋은 곳이다. `POST /todos`가 빈 본문을 400으로 거부하는지, 서비스가 `NotFoundError`를 던질 때 `GET /todos/:id`가 404를 반환하는지, `POST /todos/sync`가 사용자 자격 증명을 요구하는지 확인한다.

## 플러그인 수준 테스트

라우터 테스트는 피드백이 빠르지만, `plugin.ts`에 있는 `init` 함수, 마이그레이션 실행기, 서비스 팩토리 연결 같은 부분은 검증하지 못한다. 이런 부분에는 `startTestBackend`를 쓴다.

```ts title="src/plugin.test.ts"
import {
  mockCredentials,
  startTestBackend,
} from '@backstage/backend-test-utils';
import { catalogServiceMock } from '@backstage/plugin-catalog-node/testUtils';
import request from 'supertest';
import { todoPlugin } from './plugin';

describe('todoPlugin', () => {
  it('runs migrations and serves todos end-to-end', async () => {
    const { server } = await startTestBackend({
      features: [todoPlugin, catalogServiceMock.factory()],
    });

    // 할 일 서비스는 카탈로그 서비스에 의존하는데 `startTestBackend`는
    // 이를 제공하지 않으므로 테스트가 인메모리 카탈로그를 공급한다.
    // 서버가 요청을 받기 시작하기 전에 플러그인의 `init`이
    // 인메모리 SQLite DB에 마이그레이션을 실행했다.
    const listResponse = await request(server).get('/api/todo/todos');
    expect(listResponse.status).toEqual(200);
    expect(listResponse.body).toEqual({ items: [] });

    const createResponse = await request(server)
      .post('/api/todo/todos')
      .set('Authorization', mockCredentials.user.header())
      .send({ title: 'A new todo' });
    expect(createResponse.status).toEqual(201);
    expect(createResponse.body).toMatchObject({ title: 'A new todo' });
  });
});
```

이 방식으로 별도 작업 없이 얻는 것은 다음과 같다.

1. **실제 백엔드.** 플러그인이 프로덕션과 같은 방식으로, 즉 백엔드 시스템을 거쳐 모든 코어 서비스가 연결된 채로 로드된다(인메모리 SQLite 데이터베이스, 인메모리 캐시, 목 HTTP 인증 등).
2. **마이그레이션이 자동으로 실행된다.** 003단계에서 작성한 마이그레이션 코드가 여기서 실제로 실행된다. 마이그레이션이 깨졌다면 첫 요청이 라우터에 닿기도 전에 이 테스트가 실패한다.
3. **라우트가 `/api/<pluginId>` 아래에 마운트된다.** 테스트가 실제 클라이언트와 같은 경로를 호출하므로 `httpRouter.use`에서 `pluginId`를 빠뜨리는 것 같은 실수를 잡아낸다.

플러그인이 다른 플러그인에 의존한다면(예: 앞서 넘긴 목 카탈로그 서비스 대신 실제 카탈로그) `startTestBackend`에 `features`를 더 넘겨 함께 조합할 수 있다. 다만 대부분의 단위 테스트에서는 서비스 수준에서 의존성을 목으로 대체하는 편이 더 빠르고 실패 메시지도 더 좋다.

## OpenAPI 테스트

[OpenAPI 시작하기 가이드](../../../openapi/01-getting-started.md)를 따라 `src/schema/openapi.yaml`에 스펙을 만들어 두었다면, 테스트 요청으로 응답이 스펙의 약속과 실제로 일치하는지도 함께 확인할 수 있다.

방법은 express 앱을 `@backstage/backend-openapi-test-utils`의 `wrapServer`로 감싸는 것이다. 이 함수는 모든 요청과 응답을 스펙에 맞춰 검증하는 작은 인프로세스 프록시를 띄우고, Jest의 `afterAll`로 스스로 종료한다.

```diff title="src/router.test.ts"
- import express from 'express';
+ import express from 'express';
+ import { Server } from 'node:http';
+ import { wrapServer } from '@backstage/backend-openapi-test-utils';

  describe('createRouter', () => {
-   let app: express.Express;
+   let app: Server;

    beforeAll(async () => {
      const router = await createRouter({ /* ... */ });
-     app = express().use(router).use(mockErrorHandler());
+     app = await wrapServer(
+       express().use(router).use(mockErrorHandler()),
+     );
    });
```

### Jest 테스트와 통합

별도의 테스트 명령이나 Jest 설정은 필요 없다. `wrapServer`를 적용하면 기존 라우터 테스트가 이미 하고 있는 모든 `request(app)` 호출이 프록시를 거치고, 실행 중인 앱이 `/openapi.json`으로 제공하는 OpenAPI 스키마(이 스키마 자체는 `src/schema/openapi.yaml`에서 생성될 수 있다)에 맞춰 검사된다. 라우트가 스펙에 있어야 하고, 상태 코드가 선언돼 있어야 하며, 응답 본문이 `required` 속성을 포함해 선언된 스키마를 만족해야 한다. 일치하지 않으면 잘못된 응답을 만든 테스트 케이스가 평범한 Jest 실패로 나타난다.

검증이 실제로 이뤄지므로 **부분적인 픽스처는 조용히 통과하지 않고 테스트에 실패한다.** `{} as TodoItem`을 반환하는 핸들러는 `id`, `title`, `createdBy`, `createdAt`을 요구하는 스펙에 대한 검증에서 실패한다. 해결 방법은 픽스처를 완전히 채우는 것이다.

```ts
const todo: TodoItem = {
  id: '11111111-1111-1111-1111-111111111111',
  title: 'A new todo',
  createdBy: 'user:default/guest',
  createdAt: '2026-01-01T00:00:00.000Z',
};
```

검사가 실패하는 원인은 다음 세 가지 중 하나다.

1. **핸들러가 잘못됐다.** 코드가 스펙이 허용하지 않는 값을 반환한다. 핸들러를 고친다.
2. **테스트 픽스처가 잘못됐다.** 목이 일부 속성만 가진 객체를 반환해 필수 속성 검사에 실패한다. 픽스처를 완전히 채우거나, 그 필드가 정말 선택 사항이라면 스펙에서 선택 사항으로 표시한다.
3. **스펙이 잘못됐다.** 실제로 배포하려는 응답에 맞게 `src/schema/openapi.yaml`을 수정하고 테스트를 다시 실행한다.
