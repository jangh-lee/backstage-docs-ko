---
title: 데이터베이스 서비스
description: 데이터베이스 서비스 문서
sidebar:
  label: 데이터베이스
---

이 서비스를 사용하면 플러그인이 데이터를 저장할 수 있도록 `app-config` YAML 파일에 설정한 데이터베이스에 연결된 `knex` 클라이언트를 받을 수 있다.

`backend.database`에 설정이 없으면 플러그인에 간단한 인메모리 SQLite 3 데이터베이스가 자동으로 주어진다. 이 데이터베이스의 내용은 서비스가 재시작되면 사라진다.

이 서비스도 플러그인 단위로 범위가 정해지므로 플러그인 사이에 테이블 이름이 충돌하지 않는다.

## 서비스 사용하기

다음 예시는 `example` 백엔드 플러그인에서 데이터베이스 서비스에 접근하고, 데이터베이스와 상호작용할 클라이언트를 얻는 방법을 보여 준다. 또한 플러그인의 특정 디렉터리에 있는 마이그레이션을 실행한다.

```ts
import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { resolvePackagePath } from '@backstage/backend-plugin-api';

createBackendPlugin({
  pluginId: 'example',
  register(env) {
    env.registerInit({
      deps: {
        database: coreServices.database,
      },
      async init({ database }) {
        const client = await database.getClient();
        const migrationsDir = resolvePackagePath(
          '@internal/my-plugin',
          'migrations',
        );
        if (!database.migrations?.skip) {
          await client.migrate.latest({
            directory: migrationsDir,
          });
        }
      },
    });
  },
});
```

## 커넥션 풀 설정

`getClient()`를 호출하는 플러그인은 각각 Knex 커넥션 풀을 받는다. 풀은
`backend.database.knexConfig`로 설정할 수 있다. PostgreSQL과 MySQL 풀은
[Knex의 권장 사항](https://knexjs.org/guide/#pool)에 따라 최소 풀 크기의 기본값이
0이며, 데이터베이스 서비스는 유휴 풀을 활성 상태로 유지하려고 주기적인 쿼리를 보내지
않는다. 그래서 Knex는 설정한 유휴 타임아웃이 지나면 유휴 커넥션을 모두 닫고, 필요할
때 다시 연다.

데이터베이스 환경에서 커넥션을 계속 활성 상태로 유지해야 한다면
`backend.database.keepalive: true`를 설정해 플러그인별 주기적 `SELECT 1` 쿼리를
되살린다. 기본값은 `false`다.

예를 들어 플러그인 풀마다 커넥션을 다섯 개로 제한하고 유휴 커넥션을 유지할 시간을
설정할 수 있다.

```yaml
backend:
  database:
    knexConfig:
      pool:
        max: 5
        idleTimeoutMillis: 30000
```

최소한의 커넥션 수를 유지해야 한다면 `pool.min`을 명시적으로 설정할 수 있다. 0이
아닌 최솟값으로 유지되는 커넥션은 유휴 타임아웃이 지나도 닫히지 않는다.

이 설정은 `backend.database.plugin.<pluginId>.knexConfig`로 플러그인마다 재정의할
수 있다.
