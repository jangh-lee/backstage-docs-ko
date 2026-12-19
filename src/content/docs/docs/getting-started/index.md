---
title: 독립 실행형 설치
description: 독립 실행형 Backstage를 만들고 실행하는 방법.
---

대상: 개발자와 관리자

:::note
필수는 아니지만 이 가이드를 시작하기 전에 [Yarn](https://www.pluralsight.com/guides/yarn-a-package-manager-for-node-js)과 [npm](https://docs.npmjs.com/about-npm)의 기본을 이해해 두기를 권장한다.
:::

## 개요

이 가이드는 직접 사용자 정의할 수 있는 Backstage 앱을 만드는 방법을 안내한다. Backstage를 평가하거나, 개발하거나, 시연하는 첫 단계다.

이 가이드를 마치면 임시 PostgreSQL 데이터베이스와 데모 콘텐츠로 로컬에서 실행되는 독립 실행형 Backstage 설치가 완성된다. 분명히 해 두자면 이는 프로덕션에 쓸 수 있는 설치가 아니다. 특정 데이터 소스와 통합을 설정하기 전까지는 조직에 관한 정보도 들어 있지 않다.

:::note[기여자]

Backstage 프로젝트에 새 기능이나 버그 수정을 기여할 계획이라면 이 가이드 대신 [기여자](https://github.com/backstage/backstage/blob/master/CONTRIBUTING.md#get-started) 가이드를 따라 리포지터리 기반으로 설치하기를 권장한다.

:::

이 안내는 `npx`를 사용한다. `npx`는 Node.js에 기본으로 들어 있는 도구로, `npm`이나 다른 레지스트리의 명령을 바로 실행할 수 있다.

이 명령은 Backstage 앱이 든 새 디렉터리를 만든다. 마법사가 앱 이름을 묻는다. 이 이름으로 현재 작업 디렉터리 아래에 하위 디렉터리가 만들어진다.

그 디렉터리 안에는 앱을 실행하는 데 필요한 모든 파일과 폴더 구조가 생성된다.

### 일반적인 폴더 구조

다음은 앱을 만들 때 생성되는 파일과 폴더를 간략히 나타낸 구조다.

```text
app
├── app-config.yaml
├── catalog-info.yaml
├── package.json
└── packages
    ├── app
    └── backend
```

- **app-config.yaml**: 앱의 메인 설정 파일. 자세한 내용은 [설정](https://backstage.io/docs/conf/)을 참고한다.
- **catalog-info.yaml**: 카탈로그 엔티티 디스크립터. 시작하려면 [카탈로그 엔티티의 디스크립터 형식](https://backstage.io/docs/features/software-catalog/descriptor-format)을 참고한다.
- **package.json**: 프로젝트의 루트 package.json. _참고: 이곳에는 npm 의존성을 추가하지 않는다. 의존성은 루트가 아니라 해당 워크스페이스에 설치하는 것이 맞다._
- **packages/**: Yarn 워크스페이스. 이 안의 항목은 각각 Yarn이 관리하는 별개의 패키지다.
- **packages/app/**: 완전하게 동작하는 Backstage 프론트엔드 앱. Backstage를 익히는 출발점으로 삼기 좋다.
- **packages/backend/**: [인증](https://backstage.io/docs/auth/), [소프트웨어 카탈로그](https://backstage.io/docs/features/software-catalog/), [소프트웨어 템플릿](https://backstage.io/docs/features/software-templates/), [TechDocs](https://backstage.io/docs/features/techdocs/) 같은 기능을 지원하는 백엔드를 포함한다.

<a id="prerequisites"></a>

## 사전 요구 사항

이 가이드는 Linux 기반 운영 체제에서 작업하는 기본 지식과 터미널 사용 경험, 특히 `npm`, `yarn` 명령을 다룬 경험이 있다고 가정한다.

- 데모 데이터로 독립 실행형 Backstage 애플리케이션을 실행하려면 최소 20GB의 디스크 공간이 필요하다. 참고: 설치에 모듈과 플러그인을 더하면 필요한 디스크 공간도 그만큼 늘어난다.
- 최소 6GB의 메모리.
- Linux, macOS, [Windows Subsystem for Linux](https://docs.microsoft.com/en-us/windows/wsl/) 같은 Unix 기반 운영 체제. Linux 버전은 필요한 Node.js 버전을 지원해야 한다.
- 명령줄에서 쓸 수 있는 GNU 계열 빌드 환경. 예를 들어 Debian/Ubuntu에서는 `make`와 `build-essential` 패키지를 설치해 둔다. macOS에서는 `xcode-select --install`을 실행해 XCode 명령줄 빌드 도구를 설치한다.
- 의존성을 설치할 수 있는 상위 권한이 있는 계정
- `curl` 또는 `wget` 설치
- 다음 방법 중 하나로 설치한 [지원되는 Node.js 릴리스](../overview/versioning-policy.md#nodejs-releases)
  - `fnm` 사용(권장)
    - [fnm 설치](https://github.com/Schniz/fnm#installation)
    - [fnm을 위한 셸 설정](https://github.com/Schniz/fnm#shell-setup)
    - Node 24 또는 26을 권장하며, `fnm install --use 24` 또는 `fnm install --use 26`으로 설치할 수 있다.
  - `nvm` 사용
    - [nvm 설치](https://github.com/nvm-sh/nvm#install--update-script)
    - [nvm으로 Node 버전 설치 및 변경](https://nodejs.org/en/download/package-manager/#nvm)
    - Node 24 또는 26을 권장하며, `nvm install 24` 또는 `nvm install 26`으로 설치할 수 있다.
  - [바이너리 다운로드](https://nodejs.org/en/download/)
  - [패키지 매니저](https://nodejs.org/en/download/package-manager/)
  - [NodeSource 패키지 사용](https://github.com/nodesource/distributions/blob/master/README.md)
- `yarn` [설치](https://yarnpkg.com/getting-started/install)
  - Backstage는 현재 Yarn 4.4.1을 쓴다. `corepack enable`을 실행한 뒤 `yarn set version 4.4.1`을 실행한다.
- `docker` [설치](https://docs.docker.com/engine/install/)
- `git` [설치](https://github.com/git-guides/install-git)
- 시스템에 네트워크로 직접 접근할 수 없다면 3000번과 7007번 포트를 열어야 한다. 컨테이너, VM, 원격 시스템에 설치하는 경우가 아니라면 이런 일은 드물다.

<a id="creating-and-running-a-backstage-application"></a>

## Backstage 애플리케이션 만들고 실행하기

모든 것을 설치하는 데 몇 분이 걸릴 수 있다. 로딩 표시가 계속 돌아가는 것처럼 보여도 걱정하지 않아도 된다. 백그라운드에서 많은 일이 진행되고 있다.

애플리케이션을 만드는 방법은 다음과 같다.

1. 다음 명령을 입력해 Backstage 애플리케이션을 설치한다.

   ```bash
   npx @backstage/create-app@latest
   ```

2. 이 기기에 Backstage 애플리케이션을 처음 설치한다면 다음 질문이 표시된다. `y`를 입력하고 `Enter`를 선택해 설치를 진행한다.

   ```text
   Need to install the following packages:
   @backstage/create-app@<version>
   ok to proceed? (y)
   ```

3. 애플리케이션 이름을 입력하고 `Enter`를 선택한다. 이 이름이 애플리케이션의 루트 디렉터리가 된다. 이 예시에서는 이름을 `my-backstage-app`으로 정했다.

   ```text
   ? Enter a name for the app [required] my-backstage-app

   Creating the app...

   Checking if the directory is available:

   checking      my-backstage-app ✔

   Creating a temporary app directory:

   Preparing files:
   copying       .dockerignore ✔
   copying       .eslintignore ✔
   templating    .eslintrc.js.hbs ✔
   ...
   Moving to final location:
   moving        my-backstage-app ✔
   fetching      yarn.lock seed ✔

   Installing dependencies:
   executing     yarn install ✔
   executing     yarn tsc ✔

   Successfully created my-backstage-app
   ```

Backstage 앱이 완전히 설치되어 실행할 준비가 끝났다. 설치를 마쳤으니 애플리케이션 디렉터리로 이동해 `yarn start` 명령으로 앱을 시작한다. `yarn start` 명령은 프론트엔드와 백엔드를 같은 창에서 별도 프로세스(`[0]`, `[1]`)로 실행한다.

애플리케이션을 실행하는 방법은 다음과 같다.

1. Backstage 앱의 루트 디렉터리로 이동한다. 설치할 때 정한 애플리케이션 이름과 같다. 이 예시에서는 `my-backstage-app`이다.

   ```bash
   cd my-backstage-app
   ```

2. root가 아닌 사용자로 Backstage를 시작한다. 임시 PostgreSQL 데이터베이스에는 시스템과 호환되는 네이티브 바이너리가 필요하다. 환경에서 root가 필요하거나 이 바이너리를 실행할 수 없다면 앱을 시작하기 전에 [외부 PostgreSQL 서버를 설정](./config/database.md)한다.

   ```bash
   yarn start
   ```

프론트엔드와 백엔드가 시작되는 동안 다음과 비슷한 출력이 나타난다. 이 출력은 `app-config.yaml`의 설정으로 앱과 백엔드가 시작되고 있음을 보여 준다. 플러그인이 초기화되고 인가와 권한이 설정되는 모습이 보인다. 서비스 카탈로그처럼 서비스 백엔드를 쓰는 플러그인의 REST API 호출도 이어서 나타난다.

```log
Starting app, backend
Loaded config from app-config.yaml
.
.
2025-10-15T12:26:41.564Z backstage info Plugin initialization started: 'app', 'proxy', 'scaffolder', 'techdocs', 'auth', 'catalog', 'permission', 'search', 'kubernetes', 'notifications', 'signals' type="initialization"
Rspack compiled successfully
.
.
2025-10-15T15:17:21.130Z auth info Created new signing key eec1a9e4-4395-4698-9a9f-f1b5cbcf152b component="token-factory"
2025-10-15T15:17:21.139Z auth info Issuing token for user:development/guest, with entities user:development/guest component="token-factory"
2025-10-15T15:17:21.223Z rootHttpRouter info [2025-10-15T15:17:21.223Z] "GET /api/auth/guest/refresh HTTP/1.1" 200 802 "http://localhost:3000/" "Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:143.0) Gecko/20100101 Firefox/143.0" type="incomingRequest" date="2025-10-15T15:17:21.223Z" method="GET" url="/api/auth/guest/refresh" status=200 httpVersion="1.1" userAgent="Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:143.0) Gecko/20100101 Firefox/143.0" contentLength=802 referrer="http://localhost:3000/"
.
.
2025-10-15T15:17:24.051Z rootHttpRouter info [2025-10-15T15:17:24.051Z] "GET /api/catalog/entities?fields=metadata,kind,spec.profile&filter=kind%3Dgroup%2Crelations.hasMember%3Duser%3Adevelopment%2Fguest HTTP/1.1" 304 0 "http://localhost:3000/" "Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:143.0) Gecko/20100101 Firefox/143.0" type="incomingRequest" date="2025-10-15T15:17:24.051Z" method="GET" url="/api/catalog/entities?fields=metadata,kind,spec.profile&filter=kind%3Dgroup%2Crelations.hasMember%3Duser%3Adevelopment%2Fguest" status=304 httpVersion="1.1" userAgent="Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:143.0) Gecko/20100101 Firefox/143.0" referrer="http://localhost:3000/"
.
.
```

Backstage UI가 표시되면 바로 데모를 둘러볼 수 있다.

:::tip[yarn start로 브라우저 창이 열리지 않을 때]

`Rspack compiled successfully` 메시지가 보이면 `http://localhost:3000`으로 직접 이동해 Backstage 앱을 볼 수 있다.

:::

![Backstage 포털 스크린샷](../assets/getting-started/portal.png)

## 다음 단계

사용자 역할에 맞는 다음 단계를 고른다. 조직을 위해 Backstage 인스턴스를 배포하고 관리할 가능성이 높다면 [관리자](#admin) 절을 살펴본다. Backstage를 개발하거나 Backstage용으로 개발할 가능성이 높다면 [개발자](#developer) 절을 살펴본다.

<a id="admin"></a>

### 관리자

- Backstage 설정하기
  - [인증 설정하기](./config/authentication.md)
  - [데이터베이스 설정하기](./config/database.md)
  - [플러그인 추가하기](./configure-app-with-plugins.md)
  - [앱 UI 사용자 정의하기](../conf/user-interface/index.md)
  - [홈페이지 채우기](./homepage.md)
- 프로덕션에 배포하기
  - [Docker로 배포하기](../deployment/docker.md)
  - [쿠버네티스로 배포하기](../deployment/k8s.md)

<a id="developer"></a>

### 개발자

- Backstage 인스턴스 사용하기
  - [Backstage에 로그인하기](./logging-in.md)
  - [카탈로그 보기](./viewing-catalog.md)
  - [내가 소유한 항목 보기](./view-what-you-own.md)
  - [엔티티 관계 보기](./viewing-entity-relationships.md)
  - [카탈로그 필터링](./filter-catalog.md)
  - [컴포넌트 등록하기](./register-a-component.md)
  - [새 컴포넌트 만들기](./create-a-component.md)
  - [컴포넌트 수정하기](./update-a-component.md)
  - [컴포넌트 등록 해제와 삭제](./unregister-delete-component.md)

경험, 의견, 제안을 공유해 주기 바란다. [Discord](https://discord.gg/backstage-687207715902193673)에서 나누거나, [기능](https://github.com/backstage/backstage/issues/new?labels=help+wanted&template=feature_template.md)이나 [플러그인 제안](https://github.com/backstage/community-plugins/issues/new/choose)을 이슈로 등록한다.
