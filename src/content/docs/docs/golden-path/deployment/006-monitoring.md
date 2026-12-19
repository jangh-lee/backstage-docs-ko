---
title: 배포 모니터링
slug: docs/golden-path/deployment/monitoring
description: Backstage 배포에 OpenTelemetry와 프론트엔드 분석 설정하기
sidebar:
  label: 모니터링
---

대상: 관리자

## 요약

프로덕션 Backstage 배포는 상태를 추적하고, 문제를 진단하고, 사용 패턴을
파악하기 위해 모니터링이 필요하다. Backstage는 백엔드에서 OpenTelemetry를,
프론트엔드에서 Analytics API를 기본으로 지원한다.

이 페이지를 마치면 두 가지를 모두 설정하는 방법을 알게 된다.

## OpenTelemetry로 백엔드 모니터링

Backstage는 [OpenTelemetry](https://opentelemetry.io/)로 메트릭과 트레이스를
보고한다. 설정은 OpenTelemetry 패키지 몇 가지를 설치하고, 계측 파일을 만들고,
백엔드가 시작되기 전에 그 파일을 로드하는 순서로 진행한다.

의존성 설치, 익스포터 설정(메트릭은 Prometheus, 트레이스는 OTLP), 백엔드 연결
방법은 [OpenTelemetry 설정 튜토리얼](../../tutorials/setup-opentelemetry.md)에서
단계별로 안내한다.

### 모니터링할 주요 메트릭

Backstage 플러그인은 시스템 상태를 파악할 수 있는 메트릭을 내보낸다. 흔한
예는 다음과 같다.

- `catalog_entities_count` - 카탈로그의 전체 엔티티 수.
- `catalog.processed.entities.count` - 처리한 엔티티 수.
- `catalog.processing.duration` - 엔티티 처리에 걸린 시간.
- `scaffolder.task.count` - 실행한 스캐폴더 태스크 수.
- `scaffolder.task.duration` - 스캐폴더 태스크에 걸린 시간.

구체적인 메트릭 이름은 설치한 플러그인과 그 버전에 따라 다를 수 있다. 이
예시는 처리 적체나 유난히 느린 스캐폴더 실행 같은 상황에 알림을 설정하는 데
도움이 된다.

### 헬스 체크

Backstage는 쿠버네티스나 다른 오케스트레이터의 liveness·readiness 프로브에 쓸
수 있는 헬스 체크 엔드포인트를 기본으로 제공한다.

- `/.backstage/health/v1/readiness` - 백엔드가 트래픽을 처리할 준비가 되면
  정상을 반환한다.
- `/.backstage/health/v1/liveness` - 백엔드 프로세스가 살아 있으면 정상을
  반환한다.

## 프론트엔드 분석

Backstage는 프론트엔드에서 사용자 행동을 추적하는 Analytics API를 제공한다.
어떤 플러그인이 가장 많이 쓰이는지 파악하고 Backstage 투자의 효과를 측정하는
데 유용하다.

여러 분석 도구를 커뮤니티 플러그인으로 지원한다.

- Google Analytics 4
- New Relic Browser
- Matomo

설정 방법은 [분석 문서](../../frontend-system/building-plugins/08-analytics.md)를
본다.

프론트엔드 오류 보고는 Sentry, CloudWatch RUM, Cloudflare RUM 같은 서비스와
연동해 클라이언트 측 오류를 수집하고 진단하는 방안을 고려한다.

## 로깅

백엔드는 기본으로 표준 출력에 구조화된 JSON 로그를 내보낸다. 이 로그에는
`service`, `plugin`, `level`, `message` 같은 필드가 있어서 로그 집계 도구
(Elasticsearch, Datadog, Splunk 등)로 쉽게 파싱할 수 있다.

## 다음 단계

Backstage 인스턴스를 쓰는 사용자가 늘면 배포를 확장해야 할 수 있다.

- [배포 확장](./007-scaling.md)
