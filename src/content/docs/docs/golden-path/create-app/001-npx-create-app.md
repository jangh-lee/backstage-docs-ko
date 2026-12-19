---
title: 스캐폴딩
slug: docs/golden-path/create-app/npx-create-app
description: create-app으로 새 Backstage 앱을 스캐폴딩하는 방법
---

대상: 개발자와 관리자

:::note
이 가이드를 시작하기 전에 [Yarn](https://www.pluralsight.com/guides/yarn-a-package-manager-for-node-js)과 [npm](https://docs.npmjs.com/about-npm)을 기본적으로 이해하고 있으면 좋지만, 필수는 아니다.
:::

## 요약

이 가이드는 직접 사용자 정의할 수 있는
[Backstage 앱](../../overview/what-is-backstage.md)을 만드는 방법을 안내한다.
Backstage를 평가하거나, 개발하거나, 시연할 때 가장 먼저 거치는 단계다.

가이드를 마치면 임시 PostgreSQL 데이터베이스와 데모 카탈로그 콘텐츠가 있는
독립 실행형 Backstage가 로컬에서 실행된다.

:::caution[조직에 맞춘 사용자 정의]

이 설치는 프로덕션용이 아니며, 조직에 특화된 정보도 담고 있지 않다.
사용자 정의, 플러그인 개발, 배포는 이후의 골든 패스에서 다룬다.

:::

## 사전 준비

이 가이드는 Linux 기반 운영 체제에서 작업하는 방법과 터미널 사용 경험, 특히 `npm`, `yarn` 명령을 어느 정도 안다고 가정한다.

- Linux, macOS, [Windows Subsystem for Linux](https://docs.microsoft.com/en-us/windows/wsl/) 같은 유닉스 계열 운영 체제
- 명령줄에서 쓸 수 있는 GNU 계열 빌드 환경.
  예를 들어 Debian/Ubuntu에서는 `make`와 `build-essential` 패키지를 설치해 둔다.
  macOS에서는 `xcode-select --install`을 실행해 XCode 명령줄 빌드 도구를 설치해 둔다.
- 의존성을 설치할 수 있는 상위 권한 계정
- `curl` 또는 `wget` 설치
- 다음 방법 중 하나로 설치한 [지원되는 Node.js 릴리스](../../overview/versioning-policy.md#nodejs-releases)
  - `nvm` 사용(권장)
    - [nvm 설치](https://github.com/nvm-sh/nvm#install--update-script)
    - [nvm으로 Node 버전 설치 및 변경](https://nodejs.org/en/download/package-manager/#nvm)
    - Node 24 또는 26을 권장하며, `nvm install 24` 또는 `nvm install 26`으로 설치할 수 있다
  - [바이너리 다운로드](https://nodejs.org/en/download/)
  - [패키지 매니저](https://nodejs.org/en/download/package-manager/)
  - [NodeSource 패키지 사용](https://github.com/nodesource/distributions/blob/master/README.md)
- `yarn` [설치](https://yarnpkg.com/getting-started/install)
  - `corepack enable`을 실행한다. 생성된 프로젝트가 지원하는 Yarn 버전을 알아서 선택한다.
- `git` [설치](https://github.com/git-guides/install-git)

## 새 Backstage 앱 스캐폴딩

## 1. Backstage 앱 만들기

새 Backstage 앱을 스캐폴딩하려면 대화형 명령을 실행한다. 명령을 실행하기 전에 터미널을 열고, 새 디렉터리를 만들어도 괜찮은 위치로 현재 작업 디렉터리를 옮긴다.

명령의 마법사가 새 앱의 이름을 묻는다. 입력한 이름이 생성되는 폴더 이름이 된다.

명령을 실행하면 다음과 같은 출력이 나온다.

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

명령이 끝나면 예제 데이터가 들어 있는 Backstage 앱이 완성된다.

동작을 이해했으니 이제 실제로 코드를 스캐폴딩해 보자.

```bash
npx @backstage/create-app@latest
```

모든 설치가 끝나려면 몇 분 걸릴 수 있다. 로딩 표시가 멈추지 않고 계속 돌아도 걱정하지 않아도 된다. 백그라운드에서 많은 작업이 진행 중이다.

## 앱 구조

### 전체 폴더 구조

다음은 앱을 만들 때 생성되는 파일과 폴더를 단순화한 구조다.

```text
app
├── app-config.yaml
├── catalog-info.yaml
├── package.json
└── packages
    ├── app
    └── backend
```

- **app-config.yaml**: 앱의 기본 [설정 파일](../../conf/index.md).
- **catalog-info.yaml**:
  [소프트웨어 카탈로그 엔티티](../../features/software-catalog/descriptor-format.md)의 디스크립터.
- **package.json**: 프로젝트의 루트 `package.json`. _참고: npm 의존성은
  여기에 추가하지 않는다. 루트가 아니라 해당 워크스페이스에 설치하는 것이
  맞다._
- **packages/**: 프론트엔드와 백엔드 패키지를 따로 담는
  [Yarn 워크스페이스](https://yarnpkg.com/features/workspaces).
- **packages/app/**: Backstage를 익히는 출발점으로 쓰기 좋은, 완전히 동작하는
  [Backstage 프론트엔드 앱](../../frontend-system/index.md).
- **packages/backend/**: [인증](../../auth/index.md),
  [소프트웨어 카탈로그](../../features/software-catalog/index.md),
  [소프트웨어 템플릿](../../features/software-templates/index.md),
  [TechDocs](../../features/techdocs/getting-started.md) 같은 기능을 구동하는
  [Backstage 백엔드](../../backend-system/index.md).

## 자주 발생하는 문제

- 앱이 X 포트에서 실행되지 않음: Backstage는 프론트엔드와 백엔드의 기본 포트로 `3000`과 `7007`을 쓴다. 명령이 오류로 종료되지 않았는지 확인한다. 원격 환경이나 컨테이너 환경이라면 위 포트에 접근할 수 있어야 한다.

## 다음 단계

스캐폴딩한 앱이 준비되었으니
[로컬에서 실행](./002-local-development.md)해 보자.
