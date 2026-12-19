---
title: 백엔드 플러그인과 모듈 테스트하기
slug: docs/backend-system/building-plugins-and-modules/testing
description: 백엔드 플러그인과 모듈을 테스트하는 방법을 알아본다
sidebar:
  label: 테스트
---

백엔드 플러그인과 모듈을 테스트하는 유틸리티는
`@backstage/backend-test-utils`에 있다. 이 절에서는 그 기능을 설명한다.

## 백엔드 플러그인과 모듈 테스트하기

백엔드 플러그인과 모듈을 쉽게 테스트할 수 있도록
`@backstage/backend-test-utils` 패키지는 `startTestBackend` 함수를 제공한다.
이 함수는 여러 목(mock) 서비스를 갖춘 백엔드 하네스 전체를 띄운다. 테스트 실행에
맞게 동작을 바꿔야 하는 서비스가 있으면 오버라이드를 넘기면 된다. 이 함수는
테스트 대상인 _기능_(백엔드 [플러그인](../architecture/04-plugins.md)과
[모듈](../architecture/06-modules.md)을 함께 이르는 말)도 여러 개 받는다.

이 함수는 HTTP 서버 인스턴스를 반환한다. 이 인스턴스를 `supertest` 등과 함께 쓰면
[HTTP 라우터 서비스 API](../core-services/01-index.md)로 라우트를 등록한 플러그인의
실제 REST 서비스 영역을 쉽게 테스트할 수 있다.

```ts
import { mockServices, startTestBackend } from '@backstage/backend-test-utils';
import request from 'supertest';
import { myPlugin } from './plugin.ts';

describe('myPlugin', () => {
  it('can serve values from config', async () => {
    const fakeConfig = { myPlugin: { value: 7 } };
    const mockLogger = mockServices.logger.mock();

    const { server } = await startTestBackend({
      features: [
        myPlugin(),
        mockServices.rootConfig.factory({ data: fakeConfig }),
        mockLogger.factory,
      ],
    });

    const response = await request(server).get('/api/example/get-value');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ value: 7 });
    expect(mockLogger.info).toHaveBeenCalledWith('Starting myPlugin');
  });
});
```

이 예시는 목 서비스 팩토리에 접근해 옵션을 넘기는 방법을 보여 준다. 이렇게 하면
기본 목 서비스를 오버라이드한다.

반환된 서버에는 동적으로 할당된 수신 포트를 반환하는 `port()` 메서드도 있다.
실행 중인 테스트 서비스와 더 낮은 수준의 네트워크 상호 작용을 할 때 쓸 수 있다.

### 목 서비스

`@backstage/backend-test-utils`의 [`mockServices`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html) 오브젝트는 모든 코어 서비스의 서비스 팩토리 함수와 목을 제공한다. 이것으로 플러그인과 서비스 사이의 상호 작용을 검증할 수 있다.

모든 목 서비스는 대부분의 테스트에 충분한 팩토리 함수를 제공한다. 예시는 다음과 같다.

```ts
const fakeConfig = { myPlugin: { value: 7 } };
const { server } = await startTestBackend({
  features: [
    // 기본 urlReader에 자동으로 접근할 수 있게 한다.
    mockServices.urlReader.factory(),
    // 옵션을 받는 팩토리도 있다. 이 예시에서는 가짜 설정을 넘긴다.
    mockServices.rootConfig.factory({ data: fakeConfig }),
  ],
});
```

상호 작용을 검증하려고 서비스 구현을 목으로 만들어야 할 때가 있다. 그럴 때는 `mock` 함수로 다룰 수 있는 목 오브젝트를 얻는다. 예시는 다음과 같다.

```ts
import { mockServices, startTestBackend } from '@backstage/backend-test-utils';
import { myPlugin } from './plugin.ts';

describe('myPlugin', () => {
  it('should call use UrlReader', async () => {
    const mockReader = mockServices.urlReader.mock();

    await startTestBackend({
      features: [myPlugin(), mockReader],
    });

    expect(mockReader.readUrl).toHaveBeenCalledWith('https://backstage.io');
  });

  it('should call use UrlReader again', async () => {
    const partialImpl = jest.fn();
    await startTestBackend({
      features: [
        myPlugin(),
        // mock 함수에 부분 구현을 넘길 수도 있다.
        mockServices.urlReader.mock({ readUrl: partialImpl }),
      ],
    });
    expect(partialImpl).toHaveBeenCalledWith('https://backstage.io');
  });
});
```

사용할 수 있는 서비스는 다음과 같다.

- [`auth`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#auth)
- [`cache`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#cache)
- [`database`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#database)
- [`discovery`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#discovery)
- [`events`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#events)
- [`httpAuth`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#httpAuth)
- [`httpRouter`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#httpRouter)
- [`lifecycle`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#lifecycle)
- [`logger`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#logger)
- [`permissions`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#permissions)
- [`rootConfig`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#rootConfig)
- [`rootHealth`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#rootHealth)
- [`rootHttpRouter`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#rootHttpRouter)
- [`rootLifecycle`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#rootLifecycle/)
- [`rootLogger`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#rootLogger/)
- [`scheduler`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#scheduler/)
- [`urlReader`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#urlReader/)
- [`userInfo`](https://backstage.io/api/stable/modules/_backstage_backend-test-utils.index.mockServices.html#userInfo/)

## 원격 서비스와의 상호 작용 테스트하기

백엔드 플러그인이나 서비스가 HTTP 호출로 외부 서비스와 상호 작용한다면
`msw` 패키지로 실제로 나가는 요청을 가로채 목 응답을 돌려주기를 권장한다.
이렇게 하면 로컬 클라이언트가 아니라 원격 서비스를 스텁으로 대체하므로 더 철저하고
견고한 테스트가 된다. 동작 방식은 [msw 문서](https://mswjs.io/)에서 자세히 볼 수 있다.

`@backstage/backend-test-utils` 패키지는 `registerMswTestHooks` 함수를 내보낸다.
이 함수는 `msw` 인스턴스를 준비하고 정리하는 데 필요한 `jest` 라이프사이클 훅이
제대로 호출되게 하고, 목 규칙에 맞지 않는 요청을 모두 거부하는 옵션을 켠다.
그래서 테스트 중에 실수로 운영 환경으로 트래픽이 새어 나갈 수 없다.

예시:

```ts
import { registerMswTestHooks } from '@backstage/backend-test-utils';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

describe('read from remote', () => {
  const worker = setupServer();
  registerMswTestHooks(worker);

  it('should auth and read successfully', async () => {
    expect.assertions(1);

    worker.use(
      http.get('https://remote-server.com/api/v3/foo', ({ request }) => {
        expect(request.headers.get('authorization')).toBe('Bearer fake');
        return HttpResponse.json({ value: 7 }, { status: 200 });
      }),
    );

    // 평소처럼 실제 클라이언트로 플러그인이나 서비스를 실행한다
  });
});
```

## 데이터베이스와의 상호 작용 테스트하기

`@backstage/backend-test-utils` 패키지에는 플러그인과 데이터베이스의 상호 작용을
테스트하는 기능이 있다. `testcontainers` 기반 Docker 이미지로 실제 데이터베이스
엔진을 띄워 접속하는 기능도 포함한다.

이런 테스트의 기본 구성은 다음과 같다.

```ts
// MyDatabaseClass.test.ts
import { TestDatabaseId, TestDatabases } from '@backstage/backend-test-utils';
import { MyDatabaseClass, type FooTableRow } from './MyDatabaseClass';

describe('MyDatabaseClass', () => {
  // 실제로 지원하려는 상수 집합으로 바꾼다. 이 create 호출은 describe 블록
  // 안에서 해야 한다. 파일마다 TestDatabases 인스턴스를 하나만 만든다.
  // 테스트 대상인 "물리" 데이터베이스를 띄우는 비용이, 개별 테스트가 쓰는
  // 그 안의 "논리" 데이터베이스를 만드는 비용보다 훨씬 크기 때문이다.
  const databases = TestDatabases.create({
    ids: ['POSTGRES_18', 'POSTGRES_14', 'SQLITE_3', 'MYSQL_8'],
  });

  // 준비 코드를 편하게 묶는 방법의 예시일 뿐이다
  async function createSubject(databaseId: TestDatabaseId) {
    const knex = await databases.init(databaseId);
    const subject = new MyDatabaseClass({ database: knex });
    await subject.runMigrations();
    return { knex, subject };
  }

  describe('foo', () => {
    // 지원하는 모든 데이터베이스에서 똑같은 테스트를 쉽게 실행한다
    it.each(databases.eachSupportedId())(
      'should run foo on %p',
      async databaseId => {
        const { knex, subject } = await createSubject(databaseId);
        // 원시 knex로 하위 데이터를 직접 다룰 수 있다
        await knex<FooTableRow>('foo').insert({ value: 2 });
        // 테스트 대상 시스템은 평소처럼 실행한다
        await expect(subject.foos()).resolves.toEqual([{ value: 2 }]);
      },
    );
  });
});
```

테스트 데이터베이스 인스턴스를 백엔드 플러그인이나 서비스에 넘기려면
`coreServices.database`의 목 인스턴스 형태로 테스트 데이터베이스에 제공하면 된다.

```ts
const { knex, subject } = await createSubject(databaseId);
const { server } = await startTestBackend({
  features: [myPlugin(), mockServices.database.factory({ knex })],
});
```

Docker 없이 PostgreSQL 테스트를 실행하려면 플러그인 패키지나 워크스페이스 루트에
`embedded-postgres`를 개발 의존성으로 추가한다.

`POSTGRES_18` 같은 PostgreSQL ID마다 `TestDatabases`는 먼저 설정된 커넥션 문자열을
쓴다. 없으면 PostgreSQL 메이저 버전이 같은 임베디드 패키지가 설치되어 있는지 찾는다.
맞는 것이 없으면 Docker가 켜져 있을 때는 Docker를 쓰고, 꺼져 있을 때는 그 ID를
건너뛴다. `ids`나 `TestDatabases.setDefaults`로 그 ID를 요청했는데 설치된 임베디드
패키지의 메이저 버전이 다르면 건너뛴 사실을 경고로 기록한다. 새 ID를 추가하고 맞는
패키지를 설치하지 않았을 때 이런 일이 생길 수 있다.
맞는 패키지를 골랐는데 불러오거나 시작하지 못하면 테스트는 실패한다.
네이티브 바이너리가 없다면 패키지가 사용 중인 플랫폼을 지원하는지, 선택적 의존성이
설치되어 있는지 확인한다.

PostgreSQL은 root로 실행할 수 없다. CI 컨테이너처럼 테스트를 root로 실행하면
임베디드 서버는 기존 `postgres` 사용자나 `nobody` 사용자로 실행된다. 그 사용자가
Node.js, 체크아웃한 소스, 그 안의 `node_modules`를 읽을 수 있어야 하므로 이것들은
`/root` 밖에 둔다. 두 사용자가 모두 없으면 테스트는 오류로 실패한다.

패키지는 테스트 파일 기준으로 찾는다. 버전을 한곳에서 관리하려면 워크스페이스 루트에,
버전을 오버라이드하려면 플러그인에 `embedded-postgres`를 설치한다.

여러 PostgreSQL 버전을 나란히 테스트하려면 추가 버전을 `embedded-postgres-<major>`라는
npm 별칭으로 설치한다. 예를 들면 다음과 같다.

```json
{
  "devDependencies": {
    "embedded-postgres": "18.3.0-beta.17",
    "embedded-postgres-16": "npm:embedded-postgres@16.13.0-beta.17"
  }
}
```

테스트 파일에서 버전을 고르거나, 패키지의 Jest 설정 파일에서 기본값을 정한다.

```ts
TestDatabases.setDefaults({
  ids: ['POSTGRES_18', 'POSTGRES_16'],
});
```

`create`에 명시한 `ids` 목록은 `setDefaults`보다 우선한다. 설정된 ID가 없으면
SQLite를 포함해 사용할 수 있는 모든 데이터베이스로 테스트를 실행한다. CI에서는
Docker가 기본으로 켜져 있다. 같은 PostgreSQL 메이저 버전에서는 맞는
`embedded-postgres-<major>` 별칭이 `embedded-postgres`보다 우선한다.

Docker 기반 데이터베이스 엔진을 쓰고 싶지 않거나 쓸 수 없다면(예: CI 환경이
데이터베이스를 네이티브로 제공하는 경우), `TestDatabases`는 환경 변수로 사용자 정의
커넥션 문자열을 지원한다. 이 환경 변수가 있으면 그것을 반영한다.

- `BACKSTAGE_TEST_DATABASE_POSTGRES17_CONNECTION_STRING`
- `BACKSTAGE_TEST_DATABASE_POSTGRES13_CONNECTION_STRING`
- `BACKSTAGE_TEST_DATABASE_MYSQL8_CONNECTION_STRING`

`TestDatabases`는 테스트가 요청할 때 데이터베이스를 만들고, 테스트 파일이 끝나면
삭제한다. PostgreSQL에서는 `DROP DATABASE`마다 즉시 체크포인트를 기다린다. 체크포인트는
서버에서 바뀐 데이터를 모두 디스크에 쓰고 동기화될 때까지 기다린다. 병렬 테스트 워커가
많으면 이 체크포인트가 하나에 수십 초씩 걸려 `afterAll` 훅이 시간 초과될 수 있다.
Docker 기반 엔진은 데이터를 메모리에 두어 이 문제를 피한다. 테스트용 PostgreSQL 서버를
직접 제공한다면 어차피 데이터를 버리므로 그 서버의 내구성(durability) 설정을 끈다.

이 설정은 버려도 되는 테스트 데이터만 담은 전용 PostgreSQL 서버(예: CI 서비스
컨테이너)에서만 한다. `ALTER SYSTEM`은 서버의 모든 데이터베이스에 설정을 적용하고,
`fsync`를 끈 상태에서 운영 체제가 멈추거나 전원이 나가면 모든 데이터베이스가 복구할
수 없게 손상될 수 있다. 공유 개발 서버나 운영 서버에는 절대 이 설정을 쓰지 않는다.

```sql
ALTER SYSTEM SET fsync = off;
ALTER SYSTEM SET synchronous_commit = off;
ALTER SYSTEM SET full_page_writes = off;
SELECT pg_reload_conf();
```

대신 데이터 디렉터리를 `tmpfs`에 둘 수도 있다. 하지만 그러면 테스트 데이터베이스가
메모리를 쓰므로, 테스트 워커를 많이 함께 돌리는 CI 머신에서는 메모리가 부족할 수 있다.

## 서비스 팩토리 테스트하기

서비스 팩토리를 쉽게 테스트할 수 있도록 `@backstage/backend-test-utils` 패키지는
`ServiceFactoryTester` 헬퍼를 제공한다. 이 헬퍼로 통제된 컨텍스트에서 서비스를
인스턴스화할 수 있다.

다음 예시는 `rootConfig` 서비스의 목 구현을 함께 넘기면서 서비스 팩토리를 테스트하는
방법을 보여 준다.

```ts
import {
  mockServices,
  ServiceFactoryTester,
} from '@backstage/backend-test-utils';
import { myServiceFactory } from './myServiceFactory.ts';

describe('myServiceFactory', () => {
  it('should provide value', async () => {
    const fakeConfig = { myConfiguredValue: 7 };

    const tester = ServiceFactoryTester.from(myServiceFactory, {
      dependencies: [mockServices.rootConfig.factory({ data: fakeConfig })],
    });

    const myService = await tester.get('test-plugin');

    expect(myService.getValue()).toBe(7);
  });
});
```

서비스 팩토리 테스터는 대부분의 코어 서비스에 대한 목 구현도 기본으로 제공한다.
