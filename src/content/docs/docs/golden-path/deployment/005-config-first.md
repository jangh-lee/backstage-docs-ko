---
title: 설정 우선 개발
slug: docs/golden-path/deployment/config-first
description: 환경별 Backstage 설정 관리
sidebar:
  label: 설정 관리
---

대상: 개발자와 관리자

## 요약

Backstage를 오래 운영하기 쉽게 만드는 요소 중 하나는 설정을 애플리케이션
동작을 제어하는 주된 수단으로 삼는 것이다. 변경할 때마다 사용자 정의 코드를
작성하는 대신, 많은 동작을 설정 파일로 켜고 끄거나 조정하거나 확장할 수 있다.

이 페이지를 마치면 Backstage 설정의 계층화가 어떻게 동작하는지, 환경별로
설정을 어떻게 관리하는지 이해하게 된다.

## 설정 계층화의 동작 방식

Backstage는 여러 `app-config*.yaml` 파일에서 설정을 불러와 병합한다. 나중에
불러온 파일의 값이 앞선 파일의 값을 덮어쓴다.
[첫 단계](./001-docker.md)에서 빌드한 Docker 이미지는 다음 명령으로 시작한다.

```shell
node packages/backend --config app-config.yaml --config app-config.production.yaml
```

따라서 `app-config.production.yaml`이 `app-config.yaml`에 설정된 값을
오버라이드한다. 이 패턴을 쓰면 기본 설정은 로컬 개발용으로 유지하고, 프로덕션에서
달라지는 값만 오버라이드할 수 있다.

### 일반적인 설정 분리

| 파일                         | 용도                                                  |
| :--------------------------- | :---------------------------------------------------- |
| `app-config.yaml`            | 모든 환경이 공유하는 기본 설정.                       |
| `app-config.local.yaml`      | 로컬 오버라이드. 소스 관리에 커밋하지 않는다.         |
| `app-config.production.yaml` | 프로덕션 전용 오버라이드.                             |

## 설정 안의 환경 변수

환경 변수를 참조할 때는 `${VAR_NAME}` 구문을 쓴다. 시크릿이나 환경마다 다른
값에 권장하는 방식이다.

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

이렇게 하면 시크릿이 리포지터리에 들어가지 않고, 배포할 때 변수만 바꿔 같은
Docker 이미지를 여러 환경에서 쓸 수 있다.

## 설정할 것과 코드로 작성할 것

경험상 좋은 기준이 있다. 변경이 무언가가 _어디에_ 연결되는지, _어떻게_
인증하는지, _어떤_ 기능을 켜는지에 영향을 준다면 설정에 속한다. 기능이 _무엇을_
하는지를 바꾼다면 코드에 속한다.

설정으로 제어하는 동작의 예는 다음과 같다.

- 데이터베이스 커넥션 정보.
- 인증 프로바이더 선택과 자격 증명.
- 카탈로그 로케이션과 엔티티 프로바이더.
- 통합 토큰(GitHub, GitLab 등).
- TechDocs 스토리지 백엔드(로컬, S3, GCS, Azure).
- 외부 서비스용 프록시 엔드포인트.

환경 간 차이를 설정으로 처리하면 CI/CD 파이프라인이 단순해진다. Docker 이미지를
하나만 빌드해 어디에나 배포하고, 설정 파일과 환경 변수만 달리하면 된다.

## 더 읽을거리

전체 설정 참조는 [설정 문서](../../conf/index.md)를 본다.

## 다음 단계

배포가 실행 중이고 설정도 관리하고 있으니, 이제 모니터링을 설정해 배포를
정상 상태로 유지한다.

- [배포 모니터링](./006-monitoring.md)
