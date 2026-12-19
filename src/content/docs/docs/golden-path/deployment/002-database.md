---
title: 프로덕션 데이터베이스 설정
slug: docs/golden-path/deployment/database
description: Backstage 프로덕션 배포에 맞게 PostgreSQL을 설정하는 방법
sidebar:
  label: 데이터베이스
---

대상: 관리자

## 요약

생성된 앱은 로컬 개발 중에 임시 PostgreSQL 데이터베이스를 쓴다.
프로덕션에서는 배포를 거쳐도 데이터가 유지되도록 전용 서버를 설정한다.

이 페이지를 마치면 Backstage 데이터베이스로 PostgreSQL이 설정된다.

## 왜 PostgreSQL인가?

PostgreSQL은 Backstage의 프로덕션 데이터베이스로 권장한다. 동시 커넥션을 잘
처리하고, Backstage 플러그인이 쓰는 쿼리 패턴을 지원하며, 주요 클라우드
제공업체가 모두 관리형 서비스로 제공한다.

PostgreSQL을 운영하는 방법은 다음과 같다.

- **관리형 서비스**: Amazon RDS, Google Cloud SQL, Azure Database for
  PostgreSQL 같은 서비스.
- **자체 호스팅**: 컨테이너나 전용 서버에서 PostgreSQL을 실행.
- **쿠버네티스 안에서**: Backstage와 함께 PostgreSQL을 배포(시작할 때는
  유용하지만, 프로덕션에는 관리형 서비스를 권장).

## PostgreSQL을 쓰도록 Backstage 설정

`app-config.production.yaml`을 열어 데이터베이스 설정을 추가한다.

```yaml title="app-config.production.yaml"
backend:
  database:
    client: pg
    connection:
      host: ${POSTGRES_HOST}
      port: ${POSTGRES_PORT}
      user: ${POSTGRES_USER}
      password: ${POSTGRES_PASSWORD}
```

`${...}` 구문은 환경 변수를 참조하므로 시크릿이 설정 파일에 들어가지 않는다.
이 변수들은 배포 환경에서 설정한다.

:::caution

설정 파일에 데이터베이스 자격 증명을 직접 적지 않는다. 환경 변수나 배포
플랫폼이 제공하는 시크릿 매니저를 쓴다.

:::

### 선택 사항: SSL 커넥션

데이터베이스 제공업체가 SSL을 요구하면(대부분의 관리형 서비스가 그렇다) SSL
설정을 추가한다.

```yaml title="app-config.production.yaml"
backend:
  database:
    client: pg
    connection:
      host: ${POSTGRES_HOST}
      port: ${POSTGRES_PORT}
      user: ${POSTGRES_USER}
      password: ${POSTGRES_PASSWORD}
      ssl:
        require: true
        rejectUnauthorized: true
```

제공업체가 사용자 정의 인증 기관을 쓰면 CA 인증서 파일을 참조할 수 있다.

```yaml
ssl:
  ca:
    $file: /path/to/ca/server.crt
```

## Backstage가 데이터베이스를 사용하는 방식

각 플러그인은 격리된 자체 데이터베이스 스키마를 쓴다. 마이그레이션은 백엔드를
시작할 때 자동으로 실행되므로 수동으로 마이그레이션할 필요가 없다.
데이터베이스는 인스턴스 사이의 상태와 작업 분배를 조율한다. 나중에 수평 확장이
가능한 것은 이 덕분이다.

## 더 읽을거리

PostgreSQL 설치 단계와 클라우드별 설정 가이드는
[데이터베이스 설정 가이드](../../getting-started/config/database.md)를 본다.

## 다음 단계

데이터베이스를 갖췄으니, 다음으로 게스트 로그인을 실제 인증 프로바이더로
바꾼다.

- [인증 설정](./003-authentication.md)
