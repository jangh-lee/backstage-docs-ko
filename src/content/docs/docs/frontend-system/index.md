---
title: 프론트엔드 시스템
description: 프론트엔드 시스템
sidebar:
  label: 소개
---

## 상태

새 프론트엔드 시스템 프레임워크는 다음 패키지의 1.0 버전부터 안정(stable) 상태다.

- `@backstage/frontend-plugin-api`
- `@backstage/frontend-app-api`
- `@backstage/frontend-test-utils`
- `@backstage/frontend-dev-utils`

이 패키지의 공개 API는 [패키지 버전 정책](../overview/versioning-policy.md#package-versioning-policy)을 따른다.
`/alpha` 진입점에서 내보내는 것을 포함해 `@alpha`나 `@beta`로 표시된 API는
기존 안정성 수준을 유지한다. `@backstage/frontend-defaults`는 계속
0.x 버전이다. 호환성 패키지와 동적 기능 로딩 패키지를 비롯한 그 밖의 패키지는
각자의 버전과 안정성 수준을 유지한다.

프론트엔드 앱과 플러그인을 새 프론트엔드 시스템으로 마이그레이션하기를 권장한다.
[앱 마이그레이션 가이드](./building-apps/08-migrating.md)와
[플러그인 마이그레이션 가이드](./building-plugins/05-migrating.md)를 참고한다.

예제 앱 설정은 [`app` 패키지](https://github.com/backstage/backstage/tree/master/packages/app)에서 볼 수 있다.
