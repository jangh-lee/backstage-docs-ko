---
title: 프로젝트 이해하기
slug: docs/golden-path/create-app/understand-project
description: 생성한 Backstage 프로젝트의 주요 구성 요소 이해하기
---

대상: 개발자와 관리자

생성된 프로젝트는 프론트엔드 애플리케이션, 백엔드 애플리케이션, 설정, 예제
카탈로그 데이터를 담은
[Yarn 모노레포](https://yarnpkg.com/features/workspaces)다. 마지막 단계인
여기서는 각 역할이 어디에 있는지 확인한다.

## 프로젝트 구조 파악

| 경로                            | 역할                                                                   |
| ------------------------------- | ---------------------------------------------------------------------- |
| `app-config.yaml`               | 로컬 애플리케이션, 백엔드, 통합, 인증, 플러그인 설정.                  |
| `app-config.production.yaml`    | 프로덕션 배포용 설정 오버라이드.                                       |
| `backstage.json`                | 프로젝트가 사용하는 Backstage 릴리스 버전.                             |
| `examples/`                     | 로컬 카탈로그 엔티티와 예제 소프트웨어 템플릿.                         |
| `packages/app/`                 | 프론트엔드 애플리케이션과 그 패키지 의존성.                            |
| `packages/app/src/App.tsx`      | 프론트엔드 앱을 만들고 로컬 프론트엔드 기능을 설치한다.                |
| `packages/app/src/modules/nav/` | 생성된 앱의 사이드바 내비게이션을 정의한다.                            |
| `packages/backend/`             | 백엔드 애플리케이션과 그 패키지 의존성.                                |
| `packages/backend/src/index.ts` | 백엔드 플러그인을 추가하고 백엔드를 시작한다.                          |
| `packages/backend/Dockerfile`   | 백엔드와 번들된 프론트엔드를 프로덕션 컨테이너 이미지로 빌드한다.      |
| `package.json`                  | Yarn 워크스페이스와 프로젝트 수준의 명령을 정의한다.                   |

## 설정과 예제 데이터 이해하기

`app-config.yaml`을 연다. 새로 만든 앱은 이
[설정 파일](../../conf/index.md)로 제목, 조직 이름, 로컬 URL, 임시 PostgreSQL
데이터베이스, 게스트 인증,
[카탈로그 로케이션](../../features/software-catalog/configuration.md)을
설정한다.

카탈로그 로케이션은 `examples/`의 파일을 가리킨다. 그래서 포털에 이전 단계에서
둘러본 엔티티와 소프트웨어 템플릿이 들어 있다. 나중에 조직의 데이터를 연결할
때는 이 예제 로케이션을 바꾸거나 다른 로케이션을 더한다.

생성된 `app-config.production.yaml`에는 프로덕션을 염두에 둔 오버라이드가
들어 있다. 이 파일을 완전한 배포 설정으로 여기면 안 된다. 프로덕션에 필요한
데이터베이스, 인증, 시크릿, 모니터링, 인프라 결정은 배포 골든 패스에서
설명한다.

## 프론트엔드 이해하기

`packages/app/src/App.tsx`를 연다. 생성된 앱은 `@backstage/frontend-defaults`의
[`createApp`](../../frontend-system/building-apps/01-index.md#the-app-instance)을
호출하고, Catalog 플러그인과 로컬 내비게이션 모듈을 명시적으로 설치한다.

`app-config.yaml`의 `app.packages: all` 설정은
[패키지 디스커버리](../../frontend-system/building-apps/05-installing-plugins.md#feature-discovery)도
활성화한다. `packages/app`의 의존성으로 추가한 프론트엔드 플러그인은 앱이
자동으로 찾아내는 기능을 제공할 수 있다. 앱을 사용자 정의하기 시작할 때 이
기능을 설정하거나 오버라이드하는 방법은
[프론트엔드 시스템 문서](../../frontend-system/index.md)에서 설명한다.

## 백엔드 이해하기

`packages/backend/src/index.ts`를 연다. 이 파일은
[Backstage 백엔드](../../backend-system/index.md)를 만들고, 템플릿에 포함된
백엔드 플러그인을 추가한 뒤 `backend.start()`를 호출한다.

`backend.add(import(...))` 문 하나가 백엔드 플러그인이나 모듈 하나를
설치한다. 생성된 백엔드는 다음을 지원한다.

- [소프트웨어 카탈로그](../../features/software-catalog/index.md)와
  [소프트웨어 템플릿](../../features/software-templates/index.md).
- [인증](../../auth/index.md)과
  [권한](../../permissions/getting-started.md).
- [검색](../../features/search/getting-started.md)과
  [TechDocs](../../features/techdocs/getting-started.md).
- [쿠버네티스](../../features/kubernetes/index.md)와
  [알림](../../notifications/index.md).

로컬 개발 중에는 프론트엔드가 `http://localhost:7007`에서 이 백엔드를
호출한다. 기본 프로덕션 빌드에서는 백엔드가 컴파일된 프론트엔드도 함께
제공한다.

## 앱 만들기 골든 패스 마무리

이제 기본 앱이 실행 중이고, 설정, 프론트엔드, 백엔드, 예제 데이터가 어디에
있는지 알게 되었다. 다음 목표에 맞는 경로로 이어서 진행한다.

- 조직에 특화된 기능을 추가하려면 [Backstage 플러그인 만들기](../plugins/index.md).
- 앱을 프로덕션에 대비시키려면 [Backstage 배포와 운영](../deployment/index.md).
- 개념 증명과 조직 단위 롤아웃을 계획하려면
  [Backstage 도입](../adoption/001-define-the-problem.md).
- 조직의 시각적 아이덴티티를 적용하려면
  [Backstage UI 사용자 정의](https://ui.backstage.io/?path=/docs/backstage-ui-foundations-styling--docs).
- 커뮤니티나 서드파티 기능을 추가하려면
  [기존 프론트엔드 플러그인 설치](../../frontend-system/building-apps/05-installing-plugins.md).
- 프로젝트가 발전함에 따라
  [Backstage를 최신 상태로 유지](../../getting-started/keeping-backstage-updated.md).
