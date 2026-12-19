---
title: 플러그인 데이터베이스 설정
description: Backstage 데이터베이스를 설정하는 방법을 안내하는 가이드.
---

이 가이드는 Backstage가 기본으로 지원하는 여러 프로덕션 영속성 유스케이스를 다룬다. 데이터베이스 매니저를 쓰면 기본 클라이언트와 커넥션 설정에 더해 플러그인별로 클라이언트와 데이터베이스 커넥션 정보를 설정할 수 있다. 예를 들어 특정 플러그인에는 SQLite 3 인메모리 데이터베이스를 쓰고 나머지에는 PostgreSQL을 쓰는 식이다.

기본적으로 Backstage는 플러그인마다 `backstage_plugin_<pluginId>` 패턴(예: `backstage_plugin_auth`)의 이름으로 데이터베이스를 자동 생성한다. 공유 데이터베이스 인스턴스나 클러스터에서 여러 배포를 실행하는 경우에는 데이터베이스 이름 접두사를 다르게 설정할 수 있다.

인프라를 코드나 데이터(Terraform, AWS CloudFormation 등)로 정의하는 환경에서는 데이터베이스 자격 증명에 새 데이터베이스를 만들 권한이 없거나 데이터베이스 이름을 직접 정할 수 없을 수 있다. 이런 경우에는 [플러그인별](#connection-configuration-per-plugin)로 데이터베이스 커넥션 설정을 지정할 수 있다.

Backstage는 `@backstage/backend-common`이 제공하는 `DatabaseManager`로 이 모든 유스케이스를 지원한다. 이제 Backstage 데이터베이스를 사용하고 설정하는 방법을 살펴본다.

## 사전 요구 사항

### 의존성

`backend` 패키지에 알맞은 데이터베이스 드라이버가 설치되어 있는지 확인한다. PostgreSQL과 SQLite를 모두 쓸 계획이라면 둘 다 설치해도 된다.

PostgreSQL이 필요하면 pg를 설치한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add pg
```

SQLite 3를 클라이언트로 지정할 계획이면 SQLite 3를 설치한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add better-sqlite3
```

운영 측면에서는 실제로 사용하는 클라이언트의 드라이버만 설치하면 된다.

## 설정

기본 데이터베이스 클라이언트와 커넥션 정보는 `app-config.yaml`(또는 이에 해당하는) 파일에 설정한다. 기본 클라이언트와 설정은 기본값으로 쓰이며, 클라이언트 유형이 같거나 지정하지 않은 플러그인에는 이 기본값을 확장해 적용한다. 특정 플러그인에 기본 클라이언트와 다른 클라이언트 유형을 지정하면, 기본 설정을 확장하지 않고 그 플러그인에 지정한 설정을 그대로 사용한다.

플러그인의 클라이언트 유형과 설정은 **`backend.database.plugin.<pluginId>`** 아래에 정의해야 한다. 예를 들어 `catalog`는 카탈로그 플러그인의 `pluginId`이며, 그 블록 아래에 정의한 설정은 해당 플러그인에만 적용된다. 아래에서 더 자세한 설정 예시를 살펴본다.

### 최소 인메모리 설정

아래 예시는 모든 플러그인에 `better-sqlite3` 인메모리 데이터베이스를 사용한다. 테스트나 영속성이 필요 없는 다른 유스케이스에 이 설정을 쓸 수 있다.

```yaml
backend:
  database:
    client: better-sqlite3
    connection: ':memory:'
```

### PostgreSQL

아래 예시는 모든 플러그인에 데이터베이스 클라이언트로 PostgreSQL(`pg`)을 사용한다. `auth` 플러그인은 자동 생성되는 이름(`backstage_plugin_auth`) 대신 사용자가 정한 데이터베이스 이름을 쓴다.

```yaml
backend:
  database:
    client: pg
    connection:
      host: some.example-pg-instance.tld
      user: postgres
      password: password
      port: 5432
    plugin:
      auth:
        connection:
          database: pg_auth_set_by_user
```

### 사용자 정의 데이터베이스 이름 접두사

아래 설정은 `backstage_plugin_` 대신 `example_prefix_`를 데이터베이스 이름 접두사로 쓴다. `auth`와 `catalog` 같은 플러그인은 각각 `example_prefix_auth`, `example_prefix_catalog`라는 이름의 데이터베이스를 쓴다.

```yaml
backend:
  database:
    client: pg
    connection:
      host: some.example-pg-instance.tld
      user: postgres
      password: password
      port: 5432
    prefix: 'example_prefix_'
```

<a id="connection-configuration-per-plugin"></a>

### 플러그인별 커넥션 설정

`auth`와 `catalog`는 각각 다른 자격 증명과 데이터베이스 이름으로 커넥션을 설정한다. 이런 설정은 무작위로 생성된 자격 증명이나 데이터베이스 이름을 제공할 수 있는, 인프라를 코드나 데이터로 관리하는 환경에서 유용하다.

```yaml
backend:
  database:
    client: pg
    connection: 'postgresql://some.example-pg-instance.tld:5432'
    plugin:
      auth:
        connection: 'postgresql://fort:knox@some.example-pg-instance.tld:5432/unwitting_fox_jumps'
      catalog:
        connection: 'postgresql://bank:reserve@some.example-pg-instance.tld:5432/shuffle_ransack_playback'
```

<a id="postgresql-and-sqlite-3"></a>

### PostgreSQL과 SQLite 3

아래 예시는 `better-sqlite3`를 쓰는 `auth` 플러그인을 제외한 모든 플러그인에 데이터베이스 클라이언트로 PostgreSQL(`pg`)을 사용한다. `auth` 플러그인의 클라이언트 유형이 기본 클라이언트 유형과 다르므로, `auth`의 커넥션 설정은 PostgreSQL 기본 설정을 확장하지 않고 그대로 사용한다.

```yaml
backend:
  database:
    client: pg
    connection: 'postgresql://foo:bar@some.example-pg-instance.tld:5432'
    plugin:
      auth:
        client: better-sqlite3
        connection: ':memory:'
```

### MySQL

`backend` 패키지에 MySQL 드라이버를 설치한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add mysql2
```

아래 예시는 모든 플러그인에 데이터베이스 클라이언트로 MySQL(`mysql2`)을 사용한다. MySQL 8 이상에 TLS 없이 연결하고 데이터베이스 사용자가 `caching_sha2_password`로 인증한다면, `mysql2` 3.26 이상에서는 클라이언트가 서버의 공개 키를 가져올 수 있도록 `allowPublicKeyRetrieval`을 설정해야 한다. 가능하면 TLS를 쓰는 편이 좋다. TLS가 없으면 악의적인 서버나 프록시가 자신의 키를 제공할 수 있기 때문이다.

```yaml
backend:
  database:
    client: mysql2
    connection:
      host: some.example-mysql-instance.tld
      user: backstage
      password: password
      port: 3306
      allowPublicKeyRetrieval: true
```

## 데이터베이스 확인

`DatabaseManager`는 데이터베이스가 없으면 생성을 시도한다. 기본 설정의 자격 증명에 데이터베이스를 만들 권한이 없어서 플러그인별로 자격 증명을 설정했다면, 서비스를 시작하기 전에 데이터베이스가 존재하는지 확인해야 한다. 서비스는 데이터베이스를 만들 수 없으며 사용만 할 수 있다.

<a id="privileges"></a>

### 권한

Backstage는 데이터베이스가 있는지 확인하려고 시도하므로, 해당 사용자에게 데이터베이스를 나열하거나 보는 권한을 부여해야 할 수 있다. PostgreSQL에서는 다음과 같이 부여한다.

```sql
GRANT SELECT ON pg_database TO some_user;
```

MySQL은 다음과 같다.

```sql
GRANT SHOW DATABASES ON *.* TO some_user;
```

이 가이드의 방식을 활용하면 다양한 데이터베이스 배포 상황에 대처할 수 있을 것이다. 행운을 빈다!

## 더 읽을거리

데이터베이스 설정을 더 알아보려면 다음 링크를 참고한다.

- [Knex 수동 롤백](./manual-knex-rollback.md)
- 사용하는 데이터베이스 래퍼인 [Knex 더 알아보기](http://knexjs.org/)
- 데이터베이스 쿼리에 유용한 도구인 [`pgAdmin` 4 설치](https://www.pgadmin.org/)
