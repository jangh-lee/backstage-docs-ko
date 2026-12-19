---
title: 개념
description: Backstage에서 Spotify의 docs-like-code 솔루션과 함께 도입된 개념을 설명하는 문서
---

이 페이지는 Backstage에서 Spotify의 docs-like-code 솔루션과 함께 도입된 개념을
설명한다.

## TechDocs 생성 단계

<a id="techdocs-preparer"></a>

### TechDocs 프리페어러

준비는 엔티티 문서를 생성하는 첫 단계다. 소스 코드 호스팅 프로바이더(GitHub,
GitLab 등)에서 소스 마크다운 파일을 가져와 다음 단계를 위해 제너레이터에
넘긴다.

사용할 수 있는 프리페어러는 두 종류다.

1. 공통 Git 프리페어러 - 모든 리포지터리 URL에 `git clone`을 사용한다.
2. URL 리더 - 소스 코드 호스팅 프로바이더의 API로 파일을 내려받는다.
   (더 빠르며 권장한다)

### TechDocs 제너레이터

생성은 마크다운 소스 파일을 준비한 다음의 두 번째 단계다. 이 단계에서는
TechDocs 컨테이너(아래에서 설명한다)를 실행하거나 `mkdocs` CLI를 실행해 정적
HTML 파일과 에셋을 생성한다.

<a id="techdocs-publisher"></a>

### TechDocs 퍼블리셔

게시는 문서를 준비하고 생성한 다음의 세 번째이자 마지막 단계다. TechDocs
퍼블리셔는 생성된 파일을 스토리지에 업로드한다.

현재 `techdocs-backend` 플러그인에는 Google Cloud Storage와 로컬 파일 시스템,
두 가지 퍼블리셔가 들어 있다. Backstage 앱에서 설정할 수 있다.
[여기를 참고한다](./configuration.md).

TechDocs 퍼블리셔는 두 가지 일을 맡는다(`techdocs-backend`와 스토리지 사이의
양방향 통신).

1. 생성된 정적 파일을 스토리지에 게시한다(`techdocs.builder`로 설정)
2. 사용자가 TechDocs 사이트를 방문하면 스토리지에서 파일을 읽는다

[TechDocs 백엔드](https://github.com/backstage/backstage/tree/master/plugins/techdocs-backend)

<a id="techdocs-build-strategy"></a>

## TechDocs 빌드 전략

TechDocs를 빌드할지 말지를 둘러싼 더 복잡한 로직을 수용하기 위해 TechDocs 백엔드는
빌드 전략(Build Strategy)을 선택할 수 있게 한다.
빌드 전략은 요청된 문서를 TechDocs 백엔드가 로컬에서 빌드할지 말지를 결정한다.
빌드 전략을 사용자 정의하면 엔티티별로 TechDocs 빌드를 TechDocs 백엔드가 맡을지,
외부 프로세스가 맡을지, 로컬 빌드와 외부 프로세스를 함께 쓸지를 더 복잡하게
정할 수 있다.

기본 빌드 전략에서는 `techdocs.builder` 설정 옵션이 `'local'`이면 TechDocs 백엔드가
문서를 로컬에서 빌드하고, 그렇지 않으면 빌드를 건너뛴다.
하지만 빌드 전략 인터페이스를 만족하는 로직이라면 무엇이든 구현할 수 있으며,
Backstage 설정과 처리 중인 엔티티를 활용해 결정을 내릴 수 있다.

빌드 전략으로 '하이브리드' 빌드 모델을 구현하는 예는
[하이브리드 빌드 전략 구현 방법](./how-to-guides.md#how-to-implement-a-hybrid-build-strategy) 가이드를 참고한다.

## TechDocs 컨테이너

TechDocs 컨테이너는 [DockerHub](https://hub.docker.com/r/spotify/techdocs)에서
받을 수 있는 Docker 컨테이너다. MkDocs로 Python 방식의 마크다운에서 스타일시트와
스크립트를 포함한 정적 HTML 페이지를 빌드한다.

[TechDocs 컨테이너](https://github.com/backstage/techdocs-container)

## TechDocs Core 플러그인

TechDocs Core 플러그인은 TechDocs에서 쓰는 MkDocs 설정을 표준화하기 위해 여러
MkDocs 플러그인과 Python Markdown 확장을 감싸는 래퍼로 만든
[MkDocs](https://www.mkdocs.org/) 플러그인이다.

[TechDocs Core](https://github.com/backstage/mkdocs-techdocs-core)

## TechDocs CLI

TechDocs CLI는 게시할 문서를 쉽게 작성하고 생성하고 미리 볼 수 있도록 만들었다.
현재는 주로 TechDocs 컨테이너를 감싸는 래퍼 역할을 하며, Docker 컨테이너를 쉽게
쓸 수 있는 인터페이스를 제공한다.

[TechDocs CLI](https://github.com/backstage/backstage/tree/master/packages/techdocs-cli)

<a id="techdocs-reader"></a>

## TechDocs 리더

TechDocs가 생성한 문서는 정적 HTML 사이트다. 그래서 미리 생성된 HTML 사이트를
Backstage UI와 통합하기 위해 TechDocs 리더를 만들었다.

[TechDocs 리더](https://github.com/backstage/backstage/blob/master/plugins/techdocs/src/reader/README.md)

## 트랜스포머

트랜스포머는 TechDocs 리더 안에서 쓰이는 여러 기능 조각이다. 트랜스포머는 렌더링
전후에 HTML 콘텐츠를 변환하는 방법(예: 문서 링크 재작성이나 CSS 수정)을 제공하려고
도입했다.

[트랜스포머 API 문서](https://github.com/backstage/backstage/blob/master/plugins/techdocs/src/reader/README.md)

## TechDocs 애드온

애드온(Backstage v1.2에서 도입)은 클라이언트 측 React 기반 익스텐션으로, 읽는
시점에 TechDocs 경험을 보강하는 데 쓸 수 있다. 조직의 요구에 더 잘 맞도록
TechDocs 리더를 설정하는 수단을 제공한다.

애드온은 정적으로 생성된 콘텐츠 안을 포함해 TechDocs 리더 어디에서든 정보를
동적으로 불러와 표시할 수 있다.

애드온을 `mkdocs` 플러그인과 혼동하지 말아야 한다. `mkdocs` 플러그인은 빌드
시점에 TechDocs 사이트의 콘텐츠를 사용자 정의하는 데 쓸 수 있다. 일부 `mkdocs`
플러그인은 활용할 수 있지만, 모든 플러그인이 TechDocs와 잘 맞지는 않는다(주로
보안상의 이유지만 그것만은 아니다). 애드온은 그 대안이 된다.
