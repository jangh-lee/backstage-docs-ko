---
title: Backstage를 SQLite에서 PostgreSQL로 전환하기
description: PostgreSQL로 Backstage를 프로덕션에 배포할 준비를 하는 방법
---

Backstage 앱이 SQLite를 사용한다면, 이 가이드를 따라 프로덕션이나 데이터를 유지하는
로컬 개발용 PostgreSQL 서버를 설정한다.

Backstage는 [Knex](https://knexjs.org/) 라이브러리를 사용하므로 데이터베이스 백엔드를
비교적 쉽게 바꿀 수 있다.

## PostgreSQL 설치

먼저 `backend` 패키지에 PostgreSQL을 추가한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add pg
```

## PostgreSQL 설정 추가

다음으로 루트 폴더의 `app-config.yaml`을 수정해 백엔드용 PostgreSQL 설정을
추가한다.

```yaml title="app-config.yaml"
backend:
  database:
    # highlight-remove-start
    client: better-sqlite3
    connection: ':memory:'
    # highlight-remove-end
    # highlight-add-start
    # 설정 옵션: https://node-postgres.com/apis/client
    client: pg
    connection:
      host: ${POSTGRES_HOST}
      port: ${POSTGRES_PORT}
      user: ${POSTGRES_USER}
      password: ${POSTGRES_PASSWORD}
      # https://node-postgres.com/features/ssl
      # sslmode 설정 옵션은 `PGSSLMODE` 환경 변수로 정할 수 있다
      # https://www.postgresql.org/docs/current/libpq-ssl.html 의 Table 33.1. SSL Mode Descriptions를 본다(예: require)
      # ssl:
      #   ca: # if you have a CA file and want to verify it you can uncomment this section
      #     $file: <file-path>/ca/server.crt
    # highlight-add-end
```

로컬 개발용 `app-config.local.yaml`이 있다면 그 파일에도 비슷하게 수정해야 한다. Backstage를 실행하기 전에 `POSTGRES_` 환경 변수를 설정하거나, `${...}` 값을 지우고 개발용 실제 값을 직접 넣어도 된다.

이제 Backstage 앱을 PostgreSQL을 기반 데이터베이스로 삼아 시작할 준비가 끝났다.

### 기본 PostgreSQL 데이터베이스 풀 설정 덮어쓰기

기본 커넥션 풀 설정을 덮어쓰려면 아래 설정을 사용한다.

```yaml title="app-config.local.yaml"
backend:
  database:
    # highlight-remove-start
    client: better-sqlite3
    connection: ':memory:'
    # highlight-remove-end
    # highlight-add-start
    # 설정 옵션: https://node-postgres.com/apis/client
    client: pg
    connection:
      host: ${POSTGRES_HOST}
      port: ${POSTGRES_PORT}
      user: ${POSTGRES_USER}
      password: ${POSTGRES_PASSWORD}
      # https://node-postgres.com/features/ssl
      # sslmode 설정 옵션은 `PGSSLMODE` 환경 변수로 정할 수 있다
      # https://www.postgresql.org/docs/current/libpq-ssl.html 의 Table 33.1. SSL Mode Descriptions를 본다(예: require)
      # ssl:
      #   ca: # if you have a CA file and want to verify it you can uncomment this section
      #     $file: <file-path>/ca/server.crt
    # PostgreSQL 풀 설정 기본값은 Tarn 문서를 본다 - https://github.com/Vincit/tarn.js
    knexConfig:
      pool:
        min: 3
        max: 12
        acquireTimeoutMillis: 60000
        idleTimeoutMillis: 60000
      # highlight-add-end
```

### 단일 데이터베이스 사용

기본적으로 각 플러그인은 자체 논리 데이터베이스를 받는다. 설치한 플러그인 사이에서 테이블 이름이 충돌하지 않게 하고, 앞으로 다른 유스케이스에서도 각 플러그인의 관심사를 분리하기 위해서다. 데이터베이스를 하나만 쓸 수 있는 제약이 있다면, 설정에서 `client: pg`와 함께 특별한 옵션 `pluginDivisionMode`를 써서 데이터베이스를 따로 만드는 대신 별도의 [PostgreSQL 스키마](https://www.postgresql.org/docs/current/ddl-schemas.html)를 만들 수 있다.

다음 설정으로 활성화한다.

```yaml
backend:
  database:
    client: pg
    pluginDivisionMode: schema # 기본값은 database다. schema로 바꾸면 플러그인마다 (지정한 데이터베이스나 기본 데이터베이스 안에) 자기 스키마를 받는다
```

데이터베이스에 이미 있는 스키마와 충돌을 피해야 한다면 모든 플러그인 스키마 이름에 접두사를 붙일 수 있다.

```yaml
backend:
  database:
    client: pg
    pluginDivisionMode: schema
    schemaPrefix: 'backstage_' # 기본값은 빈 문자열
```

이렇게 하면 `backstage_catalog`, `backstage_auth` 같은 이름의 스키마가 만들어진다. 접두사를 합친 스키마 이름은 63바이트를 넘으면 안 된다.

:::caution[기존 배포]

기존 배포에서 `schemaPrefix`를 활성화하면 접두사가 붙은 새 스키마가 만들어지며, 접두사가 없는 기존 스키마의 데이터는 마이그레이션되지 않는다. 이 설정은 새 배포용이거나 데이터베이스의 기존 스키마와 충돌을 피하기 위한 것이다. 기존 Backstage 인스턴스에서 활성화하면 데이터는 접두사 없는 원래 스키마에 그대로 남고, Backstage는 접두사가 붙은 새 스키마를 사용한다.

:::
