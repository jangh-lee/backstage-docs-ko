---
title: 데이터베이스
description: Backstage 인스턴스에 PostgreSQL을 설정하는 방법.
---

대상: 관리자

## 요약

이 가이드는 Backstage 데이터를 담을 PostgreSQL 데이터베이스를 설정하는 과정을 안내한다. [Backstage 앱 만들기](../index.md) 가이드를 따라 Backstage 앱을 이미 스캐폴딩했다고 가정한다.

이 튜토리얼을 마치면 Backstage 설치본에 연결된, 동작하는 PostgreSQL 데이터베이스가 생긴다.

## 로컬 개발용 임시 PostgreSQL

`yarn start`는 root가 아닌 사용자로 실행한다(Windows에서는 관리자 권한이 아닌 터미널을 쓴다).
생성된 앱이 PostgreSQL을 대신 시작한다. 백엔드를 다시 불러와도 데이터는 유지되지만,
`yarn start` 세션을 새로 시작할 때마다 빈 데이터베이스로 시작한다.

내장 서버를 쓰려면 사용 중인 운영체제와 CPU에 맞는 네이티브 바이너리, 그 바이너리가 쓰는 시스템 라이브러리가 필요하다.
또한 설치 과정에서 선택적 의존성과 바이너리 패키지의 `postinstall` 스크립트를 허용해야 한다.
세션 사이에 데이터를 유지하려면, 앱을 배포하려면, 또는 바이너리를 실행할 수 없는 시스템에서 개발하려면
아래 단계에 따라 PostgreSQL 서버를 설정한다.

## 사전 요구 사항

이 가이드는 Linux 기반 운영체제 작업을 기본적으로 이해하고 터미널, 특히 `apt-get`, `psql`, `yarn` 명령을 써 본 경험이 있다고 가정한다.

- Linux, MacOS, [Windows Subsystem for Linux](https://docs.microsoft.com/en-us/windows/wsl/) 같은
  Linux 기반 운영체제에 접근할 수 있어야 한다
- 운영체제에 사전 요구 사항을 설치할 수 있는 상승된 권한의 계정이
  있어야 한다
- 데이터베이스가 Backstage 앱과 같은 서버에 있지 않다면 PostgreSQL 포트에
  접근할 수 있어야 한다(기본값은 `5432` 또는 `5433`)

## 1. PostgreSQL 설치와 설정

:::tip[데이터베이스를 이미 설정했는가?]

PostgreSQL을 이미 설치하고 스키마와 사용자를 만들었다면 [2단계](#2-configuring-backstage-pg-client)로 건너뛰어도 된다.

:::

PostgreSQL을 설치하고 Backstage 앱에 쓸 수 있게 설정하자. 먼저 SQL 서버를 실제로 설치해야 한다.

:::caution

아래 명령은 Linux용이다. Linux를 쓰지 않거나 패키지 관리자에 문제가 있다면 [PostgreSQL 설치 방법](https://www.postgresql.org/download/)을 참고해 해결한다.

:::

```shell
sudo apt-get install postgresql
```

데이터베이스가 동작하는지 확인한다.

```shell
sudo -u postgres psql
```

다음과 같은 환영 메시지가 나와야 한다.

```shell
psql (12.9 (Ubuntu 12.9-0ubuntu0.20.04.1))
Type "help" for help.

postgres=#
```

이 튜토리얼에서는 기존 postgres 사용자를 쓴다. 다음 단계는 이 사용자의 비밀번호를 설정하는 것이다. 아래 명령의 `<secret>`을 실제 비밀번호로 바꾼다. 여기서 정한 비밀번호는 나중에 필요하니 적어 둔다.

```shell
postgres=# ALTER USER postgres PASSWORD '<secret>';
```

시작하는 데 필요한 데이터베이스 관리는 여기까지다. `\q`를 입력하고
엔터 키를 누른다. 다시 `exit`를 입력하고 엔터를 누른다. 다음으로 클라이언트를
설치하고 설정해야 한다.

<a id="2-configuring-backstage-pg-client"></a>

## 2. Backstage `pg` 클라이언트 설정

Backstage 앱의 루트에서 `app-config.yaml`을 편집해 PostgreSQL 서버에
연결한다.

```yaml title="app-config.yaml"
backend:
  database:
    # highlight-remove-start
    client: embedded-postgres
    # highlight-remove-end
    # highlight-add-start
    # 설정 옵션: https://node-postgres.com/apis/client
    client: pg
    connection:
      host: ${POSTGRES_HOST}
      port: ${POSTGRES_PORT}
      user: ${POSTGRES_USER}
      password: ${POSTGRES_PASSWORD}
    # highlight-add-end
```

`${...}` 구문은 환경 변수를 뜻한다. 각 변수는 다음과 같다.

1. `POSTGRES_HOST` - PostgreSQL 데이터베이스에 접근할 URL/IP. PostgreSQL을 로컬에 설치했다면 보통 127.0.0.1이다.
2. `POSTGRES_PORT` - PostgreSQL 데이터베이스에 접근할 포트. PostgreSQL을 로컬에 설치했다면 `5432` 또는 `5433`이다.
3. `POSTGRES_USER` - 위 SQL 명령에 나온 사용자인 `postgres`.
4. `POSTGRES_PASSWORD` - 위 SQL 명령에서 설정한 비밀번호.

값을 채우는 방법은 두 가지다.

1. Backstage를 실행할 때 환경 변수를 쓴다. [`dotenv-cli`](https://www.npmjs.com/package/dotenv-cli)나 [`env-cmd`](https://www.npmjs.com/package/env-cmd) 같은 환경 변수 주입 도구를 쓰거나 `EXPORT POSTGRES_...=...`로 변수를 직접 불러온다.
2. `${POSTGRES_...}` 문자열 전체를 앞에서 확인한 값으로 바꾼다. 보안상 덜 안전한 방법이지만 환경 변수를 다뤄 본 경험이 많지 않다면 써 볼 만하다.

:::danger

문자열 전체를 바꾸는 두 번째 방법을 골랐다면 `app-config.yaml`을 소스 관리에 커밋하지 않도록 조심한다. 유출되면 안 되는 비밀번호가 들어 있을 수 있다.

:::

## 클라우드의 비밀번호 없는 PostgreSQL

비밀번호 없는 인증으로 PostgreSQL 서버를 클라우드에 호스팅하려면 Microsoft Entra 인증을 쓰는 Azure Database for PostgreSQL, Cloud IAM을 쓰는 Google Cloud SQL for PostgreSQL, AWS IAM 인증을 쓰는 Amazon RDS for PostgreSQL을 쓸 수 있다.

### Entra 인증을 쓰는 Azure

커넥션 설정에서 `password`를 지우고 `type`을 `azure`로 설정한다.

필요하면 아래 속성으로 `tokenCredential`을 설정한다. 자격 증명 정보를 주지 않으면 기본값으로 Default Azure Credential과 5분의 tokenRenewalOffsetTime을 쓴다.

#### 자격 증명 선택

자격 증명 유형은 입력한 필드를 바탕으로 자동으로 정해진다.

- 다음 세 값을 모두 주면 Client Secret Credential을 쓴다.
  - `tenantId`
  - `clientId`
  - `clientSecret`
- `clientId`만 주면 Managed Identity Credential을 쓴다. 이렇게 하면 사용자 할당 관리 ID를 쓸 수 있다.
- 자격 증명 필드를 하나도 주지 않으면 Default Azure Credential을 쓴다. Default Azure Credential은 [여러 자격 증명 유형](https://learn.microsoft.com/azure/developer/javascript/sdk/authentication/credential-chains#use-defaultazurecredential-for-flexibility)을 지원하며 런타임 환경에 맞춰 하나를 고른다.

#### 토큰 갱신

`tokenRenewalOffsetTime`으로 OAuth 토큰을 얼마나 일찍 갱신할지 정한다.

값은 다음 중 하나일 수 있다.

- '1d', '2 hours', '30 seconds' 같은 사람이 읽기 쉬운 문자열
- { minutes: 3, seconds: 30 } 같은 기간 객체

Azure PostgreSQL은 수명이 짧은 Entra ID 액세스 토큰을 쓴다.
기본적으로 데이터베이스 커넥터는 토큰이 만료되기 5분 전에 갱신한다.

#### 사용자 설정

`user`를 Entra ID 그룹, 서비스 주체, 관리 ID의 표시 이름으로 설정한다. 사용자의 자격 증명으로 인증한다면 사용자 계정 이름(UPN)으로 설정한다.

#### 예시

```yaml title="app-config.yaml"
backend:
  database:
    client: pg
    connection:
      # highlight-add-start
      type: azure
      tokenCredential:
        tokenRenewalOffsetTime: 5 minutes
      # highlight-add-end
      host: ${POSTGRES_HOST}
      port: ${POSTGRES_PORT}
      user: ${POSTGRES_USER}
      # highlight-remove-start
      password: ${POSTGRES_PASSWORD}
      # highlight-remove-end
```

### Cloud IAM을 쓰는 Google

커넥션 설정에서 `password`를 지우고 `type`을 `cloudsql`로 설정한다.

내부적으로는 [자동 IAM 데이터베이스 인증](https://github.com/GoogleCloudPlatform/cloud-sql-nodejs-connector?tab=readme-ov-file#automatic-iam-database-authentication)을 구현한다.

IAM 사용자 계정이라면 `user`를 사용자의 이메일 주소로 설정한다. 서비스 계정이라면 `user`를 서비스 계정 이메일에서 .gserviceaccount.com 도메인 접미사를 뺀 값으로 설정한다.

```yaml title="app-config.yaml"
backend:
  database:
    client: pg
    connection:
      # highlight-add-start
      type: cloudsql
      instance: my-project:region:my-instance
      # highlight-add-end
      host: ${POSTGRES_HOST}
      port: ${POSTGRES_PORT}
      user: ${POSTGRES_USER}
      # highlight-remove-start
      password: ${POSTGRES_PASSWORD}
      # highlight-remove-end
```

### RDS IAM 인증을 쓰는 AWS

커넥션 설정에서 `password`를 지우고 `type`을 `rds`로 설정한다. 커넥터는 고정 비밀번호 대신 수명이 짧은 IAM 인증 토큰을 생성한다([`@aws-sdk/rds-signer`](https://www.npmjs.com/package/@aws-sdk/rds-signer) 패키지 사용). 토큰의 15분 수명이나 서명 자격 증명 중 어느 하나가 만료되기 1분 전에, 새 커넥션에 쓸 캐시된 인증 설정을 갱신한다.

#### 사전 요구 사항

RDS 인스턴스와 IAM이 IAM 데이터베이스 인증에 맞게 이미 설정되어 있다고 가정한다. 해당 인프라는 AWS 문서를 참고한다.

- [IAM 데이터베이스 인증 활성화](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/UsingWithRDS.IAMDBAuth.Enabling.html)
- [IAM 인증을 쓰는 데이터베이스 계정 만들기](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/UsingWithRDS.IAMDBAuth.DBAccounts.html)(DB 사용자에게 `rds_iam` 역할이 필요하다)
- 백엔드가 실행되는 IAM 아이덴티티(예: EKS IRSA 역할, EC2 인스턴스 역할, 로컬 프로필)에 [`rds-db:connect` 부여](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/UsingWithRDS.IAMDBAuth.IAMPolicy.html)
- 백엔드에서 쓸 수 있는 [Amazon RDS 인증서 번들](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/UsingWithRDS.SSL.html#UsingWithRDS.SSL.CertificatesAllRegions)(IAM 인증에는 SSL/TLS가 필요하다). 아래 [설정](#configuration)을 참고한다

<a id="configuration"></a>

#### 설정

`user`를 `rds_iam` 역할이 있는 데이터베이스 사용자로, `region`을 인스턴스의 AWS 리전으로 설정한다. IAM 인증에는 [SSL/TLS 커넥션도 필요하다](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/UsingWithRDS.IAMDBAuth.html).

서버 아이덴티티를 검증하려면 `ssl.ca`를 환경에 맞는 Amazon RDS 인증서 번들로 설정한다. 전역 번들이나 [리전별 번들](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/UsingWithRDS.SSL.html#UsingWithRDS.SSL.CertificatesAllRegions) 중 하나를 쓴다. 인증서 내용을 인라인으로 붙여 넣거나, `.pem` 파일을 컨테이너 이미지에 넣고 `$file`로 참조할 수 있다(번들이 크므로 이 방법을 권장한다). 서버 검증 없이 암호화만 필요하다면(덜 안전하다) 대신 `ssl: { rejectUnauthorized: false }`를 설정한다.

```yaml title="app-config.yaml"
backend:
  database:
    client: pg
    connection:
      # highlight-add-start
      type: rds
      region: us-east-1
      ssl:
        # 컨테이너 이미지에 넣어 둔 RDS 인증서 번들 경로
        ca:
          $file: /path/to/rds-bundle.pem
      # highlight-add-end
      host: ${POSTGRES_HOST}
      port: ${POSTGRES_PORT}
      user: ${POSTGRES_USER}
      # highlight-remove-start
      password: ${POSTGRES_PASSWORD}
      # highlight-remove-end
```

[Backstage 앱을 시작한다](../index.md#creating-and-running-a-backstage-application).

```shell
yarn start
```

Backstage 프론트엔드가 실행된 뒤 달라진 점이 없어 보여야 한다. 좋은 신호다. 위 설정이 모두 올바르다면 데모 데이터 파일의 데이터가 데이터베이스로 바로 들어가고 있다는 뜻이다!

이제 데이터가 Backstage 데이터베이스에 유지된다.

## 대안

Postgres를 로컬에 설치하고 싶지 않을 수도 있다. 다음 절에서 대안을 소개한다.

### Docker

Postgres를 Docker 컨테이너로 실행할 수 있다. 로컬 개발이나 Backstage POC를 빠르게 띄울 때 좋다. 방법은 다음과 같다.

먼저 컨테이너 이미지를 내려받는다. 여기서는 Postgres 18을 쓴다. 어떤 버전을 지원하는지는 [Postgres 버전 정책](../../overview/versioning-policy.md#postgresql-releases)을 확인한다.

```shell
docker pull postgres:18-trixie
```

그런 다음 컨테이너를 시작하기만 하면 된다.

```shell
docker run -d --name postgres --restart=always -p 5432:5432 -e POSTGRES_PASSWORD=<secret> postgres:18-trixie
```

이렇게 하면 Postgres가 백그라운드에서 실행된다. 시스템을 재부팅하면 다시 시작해야 한다는 점을 기억한다.

### Docker Compose

Docker Compose로 Postgres를 실행하는 방법도 있다. 다음과 같다.

```yaml title="docker-compose.local.yaml"
services:
  postgres:
    image: postgres:18-trixie
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: <secret>
      # 시간대를 설정하려면 다음 환경 변수를 쓴다. 예약된 태스크가 언제 실행될지 파악할 때 편하다!
      # TZ: Europe/Stockholm
      # PGTZ: Europe/Stockholm
    ports:
      - 5432:5432
```

그런 다음 `docker compose -f docker-compose.local.yaml up`을 실행하면 Postgres가 시작된다.

## 다음 단계

다음으로 [인증 설정](./authentication.md)을 읽어 보기를 권장한다.

## 더 읽을거리

데이터베이스 설정을 더 알아보려면 다음 링크를 참고한다.

- [플러그인 데이터베이스 설정](../../tutorials/configuring-plugin-databases.md#privileges)
- [Knex 수동 롤백](../../tutorials/manual-knex-rollback.md)
- 우리가 쓰는 데이터베이스 래퍼인 [Knex 자세히 알아보기](http://knexjs.org/)
- 데이터베이스 쿼리에 유용한 도구인 [`pgAdmin` 4 설치](https://www.pgadmin.org/)
