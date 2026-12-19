---
title: 코어 백엔드 서비스 API
slug: docs/backend-system/core-services
description: 코어 백엔드 서비스 API
sidebar:
  label: 개요
---

기본 백엔드는 여러 [코어 서비스](https://github.com/backstage/backstage/blob/master/packages/backend-plugin-api/src/services/definitions/coreServices.ts)를 기본으로 제공한다. 설정, 로깅, URL 리더, 데이터베이스 등에 접근하는 서비스가 여기에 포함된다.

모든 코어 서비스는 `@backstage/backend-plugin-api` 패키지의 `coreServices` 네임스페이스로 쓸 수 있다.

```ts
import { coreServices } from '@backstage/backend-plugin-api';
```

## 서비스 문서 목록

- [Auth 서비스](./auth.md) - 토큰 인증과 자격 증명 관리.
- [Cache 서비스](./cache.md) - 데이터 캐싱용 키-값 저장소.
- [Database 서비스](./database.md) - [knex](https://knexjs.org/)를 이용한 데이터베이스 접근과 관리.
- [Discovery 서비스](./discovery.md) - 플러그인 간 통신을 위한 서비스 디스커버리.
- [Http Auth 서비스](./http-auth.md) - HTTP 요청 인증.
- [Http Router 서비스](./http-router.md) - 플러그인의 HTTP 라우트 등록.
- [Identity 서비스](./identity.md) - 사용 중단된 사용자 인증 서비스. 대신 [Auth 서비스](./auth.md)를 쓴다.
- [Lifecycle 서비스](./lifecycle.md) - 플러그인 시작·종료 라이프사이클 훅 등록.
- [Logger 서비스](./logger.md) - 플러그인 수준 로깅.
- [Metrics 서비스](./metrics.md) - 플러그인 범위 메트릭 계측(알파).
- [Permissions 서비스](./permissions.md) - 사용자 동작 인가를 위한 권한 시스템 통합.
- [Plugin Metadata 서비스](./plugin-metadata.md) - 현재 플러그인의 메타데이터에 접근하는 내장 서비스.
- [Root Config 서비스](./root-config.md) - 정적 설정 접근.
- [Root Health 서비스](./root-health.md) - 백엔드 헬스 체크 엔드포인트.
- [Root Http Router 서비스](./root-http-router.md) - 루트 서비스의 HTTP 라우트 등록.
- [Root Lifecycle 서비스](./root-lifecycle.md) - 백엔드 시작·종료 라이프사이클 훅 등록.
- [Root Logger 서비스](./root-logger.md) - 루트 수준 로깅.
- [Scheduler 서비스](./scheduler.md) - 분산 백그라운드 태스크 스케줄링.
- [Token Manager 서비스](./token-manager.md) - 사용 중단된 서비스 인증 서비스. 대신 [Auth 서비스](./auth.md)를 쓴다.
- [Tracing 서비스](./tracing.md) - 주체(principal) 정보를 자동으로 붙이는 플러그인 범위 트레이스 스팬 발행(알파).
- [Url Reader 서비스](./url-reader.md) - 외부 시스템의 콘텐츠 읽기.
- [User Info 서비스](./user-info.md) - 인증된 사용자 정보 조회.
