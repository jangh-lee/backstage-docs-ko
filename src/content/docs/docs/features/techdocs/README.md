---
title: TechDocs 문서
slug: docs/features/techdocs
description: TechDocs는 Spotify가 직접 만들어 Backstage에 내장한 docs-like-code 솔루션이다
sidebar:
  label: 개요
---

## TechDocs란?

<!-- Intro, backstory, etc.: -->

TechDocs는 Spotify가 직접 만들어 Backstage에 내장한 docs-like-code 솔루션이다. 엔지니어는 코드와 함께 있는 Markdown 파일로 문서를 작성하고, 약간의 설정만으로 Backstage 안에서 보기 좋은 문서 사이트를 얻는다.

현재 TechDocs는 Spotify 개발자 경험 제품군의 핵심 제품 중 하나로, 문서 사이트가 5000개 이상이고 하루 평균 조회 수가 약 10000건이다. TechDocs에 대한 자세한 내용은
[발표 블로그 글](https://backstage.io/blog/2020/09/08/announcing-tech-docs)에서 볼 수 있다.
🎉

## 기능

- 소프트웨어 환경이 어떻게 구성되어 있든 TechDocs를 배포할 수 있다.
- Backstage 카탈로그의 서비스 페이지에서 해당 서비스의 기술 문서를 찾을 수 있다.
- Markdown만 작성해 어떤 목적이든 문서 전용 사이트를 만들 수 있다.
- [TechDocs 애드온 프레임워크](addons.md)를 활용해 기본 docs-like-code 경험 위에 기능을 더할 수 있다.
- 방대한
  [MkDocs 플러그인](https://www.mkdocs.org/user-guide/plugins/) 생태계를 살펴보고 활용해 풍부한 읽기 경험을 만들 수 있다.
- 문서를 검색하고 찾을 수 있다.

## 프로젝트 로드맵

### 현재

현재 계획 없음.

### 다음

현재 계획 없음.

### 언젠가/아마도

- 문서 품질을 높이려면 TechDocs에서 무엇을 할 수 있을까? 예를 들어 신뢰 점수가 딸린 신뢰 카드(Trust Card), 문서 유지보수 알림 자동 발송 같은 여러 아이디어가 있다.
- TechDocs 애드온 마켓플레이스에 기여하고 거기서 배포하기
- 애드온: MDX(Markdown 콘텐츠 안에서 JSX를 쓸 수 있게 한다)
- 정적 사이트 생성기에 구애받지 않게 할 수 있을까?
- [Scaffolder V2](https://github.com/backstage/backstage/issues/2771)와의
  통합 개선(예: 소프트웨어 템플릿으로 문서 템플릿을 쉽게 고르고 적용하기)
- TechDocs의 여러 측면(예: URL, 홈페이지, 테마)을 설정할 수 있게 하기

### 완료

완료된 로드맵 항목은 아래 [완료](#done)를 참고한다.

<a id="supported"></a>

## 지원 현황

아래 절은 TechDocs가 현재 지원하는 소스 코드 호스팅 프로바이더와 파일 스토리지 프로바이더를 보여 준다.

아래 프로바이더가 어디에 쓰이는지 전체 그림은 [TechDocs 아키텍처](architecture.md)를 참고한다.

### 소스 코드 호스팅 프로바이더

| 소스 코드 호스팅 프로바이더 | 지원 상태 |
| ---------------------------- | -------------- |
| GitHub                       | 지원 ✅         |
| GitHub Enterprise            | 지원 ✅         |
| Bitbucket                    | 지원 ✅         |
| Azure DevOps                 | 지원 ✅         |
| Gerrit                       | 지원 ✅         |
| GitLab                       | 지원 ✅         |
| GitLab Enterprise            | 지원 ✅         |
| Gitea                        | 지원 ✅         |
| AWS CodeCommit               | 지원 ✅         |
| Harness Code                 | 지원 ✅         |

### 파일 스토리지 프로바이더

| 파일 스토리지 프로바이더             | 지원 상태 |
| --------------------------------- | -------------- |
| Backstage 앱의 로컬 파일 시스템 | 지원 ✅         |
| Google Cloud Storage (GCS)        | 지원 ✅         |
| Amazon Web Services (AWS) S3      | 지원 ✅         |
| Azure Blob Storage                | 지원 ✅         |
| OpenStack Swift                   | 커뮤니티 ✅   |

다른 프로바이더 지원을 요청하려면 [연락한다](#get-involved).

## 기술 스택

| 스택                                           | 위치                                                      |
| ----------------------------------------------- | ------------------------------------------------------------- |
| 프론트엔드 플러그인                                 | [@backstage/plugin-techdocs][techdocs/frontend]               |
| 프론트엔드 플러그인 라이브러리                         | [@backstage/plugin-techdocs-react][techdocs/frontend-library] |
| 백엔드 플러그인                                  | [@backstage/plugin-techdocs-backend][techdocs/backend]        |
| CLI(로컬 개발과 문서 생성용) | [@techdocs/cli][techdocs/cli]                                 |
| Docker 컨테이너(문서 생성용)          | [techdocs-container][techdocs/container]                      |

[techdocs/frontend]: https://github.com/backstage/backstage/blob/master/plugins/techdocs
[techdocs/frontend-library]: https://github.com/backstage/backstage/blob/master/plugins/techdocs-react
[techdocs/backend]: https://github.com/backstage/backstage/blob/master/plugins/techdocs-backend
[techdocs/container]: https://github.com/backstage/techdocs-container
[techdocs/cli]: https://github.com/backstage/backstage/blob/master/packages/techdocs-cli

<a id="get-involved"></a>

## 참여하기

[Discord 채팅방](https://github.com/backstage/backstage#community)의
**#techdocs** 채널로 연락한다.

<a id="done"></a>

## 완료

**알파 릴리스**

[마일스톤](https://github.com/backstage/backstage/milestone/16)

- 처음부터 끝까지 사용할 수 있고 기여도 할 수 있는 TechDocs 알파 버전.

**베타 릴리스**

[마일스톤](https://github.com/backstage/backstage/milestone/29)

- TechDocs 권장 설정이 대부분의 환경(CI 시스템, 클라우드 스토리지 솔루션,
  소스 관리 시스템)을 지원한다.
- [알파에서 베타로 업그레이드하는 방법](https://github.com/backstage/backstage/blob/80a0da917b785a2f2132e5308ad4a525592d356f/docs/features/techdocs/how-to-guides.md#how-to-migrate-from-techdocs-alpha-to-beta)

**v1.0**

TechDocs가 v1.0으로 올라섰다! 이 변경이 패키지에 어떤 영향을 주는지는 [버전 정책](https://backstage.io/docs/overview/versioning-policy)을 확인한다.

TechDocs 패키지:

- @backstage/plugin-techdocs
- @backstage/plugin-techdocs-backend
- @backstage/plugin-techdocs-node
- @techdocs/cli

**TechDocs 애드온 프레임워크**

Backstage 1.2 릴리스에서 읽는 시점에 TechDocs 경험을 확장하는 [TechDocs 애드온 프레임워크](https://backstage.io/blog/2022/05/13/techdocs-addon-framework)를 도입했다.

프레임워크와 함께 **ReportIssue** 애드온도 오픈 소스로 공개했다. 이 애드온은 문서 품질을 높이는 피드백 루프를 만들고 조직에 문서 문화를 키우는 데 도움을 준다.
