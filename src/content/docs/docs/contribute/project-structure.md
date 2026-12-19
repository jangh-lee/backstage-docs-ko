---
title: Backstage 프로젝트 구조
description: Backstage 프로젝트 리포지터리의 파일과 폴더 소개
---

Backstage는 복잡한 프로젝트이고, GitHub 리포지터리에는 다양한 파일과 폴더가
있다. 이 문서는 각 파일과 폴더의 용도를 설명한다.

## 일반 용도의 파일과 폴더

프로젝트 루트에는 프로젝트 자체에 속하지는 않는 파일과 폴더가 있다. 코드를
살펴보는 사람에게 익숙할 수도, 그렇지 않을 수도 있다.

- [`.changeset/`](https://github.com/backstage/backstage/tree/master/.changeset) -
  지난 릴리스 이후 프로젝트에 어떤 변경이 있었는지 정리한 파일이 들어 있다. 이
  파일은 직접 추가하지만 [changesets](https://github.com/atlassian/changesets)가
  관리하며, 새 릴리스 때마다 삭제된다. 사실상 CHANGELOG를 이루는 구성 요소다.

- [`.github/`](https://github.com/backstage/backstage/tree/master/.github) -
  표준 GitHub 폴더다. 워크플로 정의와 템플릿 등이 들어 있다. 마크다운 맞춤법
  검사기에 쓰는 [vale](https://github.com/backstage/backstage/tree/master/.github/vale)
  하위 폴더도 눈여겨볼 만하다.

- [`.yarn/`](https://github.com/backstage/backstage/tree/master/.yarn) -
  Backstage는 자체 `yarn` 구현을 함께 제공한다. 덕분에 `yarn.lock` 파일을 더 잘
  제어할 수 있고, yarn 버전 차이로 생기는 문제를 피할 수 있기를 기대한다.

- [`contrib/`](https://github.com/backstage/backstage/tree/master/contrib) -
  커뮤니티가 기여한 예제나 리소스 모음이다. 이곳에 기여해 주면 정말 고맙고,
  최신 상태로 유지되기를 권장한다.

- [`docs/`](https://github.com/backstage/backstage/tree/master/docs) - 모든 문서
  마크다운 파일을 두는 곳이다. 이 파일은 <https://backstage.io/docs>에 게시된다.
  섹션을 추가하거나 삭제하면
  [`sidebars.ts`](https://github.com/backstage/backstage/blob/master/microsite/sidebars.ts)
  파일도 고쳐야 할 수 있다는 점을 기억한다.

- [`.editorconfig`](https://github.com/backstage/backstage/tree/master/.editorconfig) -
  흔히 쓰는 코드 에디터 대부분이 사용하는 설정 파일이다. 자세한 내용은
  [EditorConfig.org](https://editorconfig.org/)에서 볼 수 있다.

- [`.imgbotconfig`](https://github.com/backstage/backstage/tree/master/.imgbotconfig) -
  이미지 크기를 줄여 주는 [봇](https://imgbot.net/)의 설정이다.

## 모노레포 패키지

`packages/`와 `plugins/` 안의 모든 폴더는
[`package.json`](https://github.com/backstage/backstage/blob/master/package.json)에
정의한 모노레포 설정에 속한다.

```json
  "workspaces": [
    "packages/*",
    "plugins/*"
  ],
```

하나씩 살펴보자.

### `packages/`

프로젝트에서 쓰는 모든 패키지다. [플러그인](#plugins)은 별도 폴더로 분리되어
있으며, 아래에서 다룬다.

- [`app/`](https://github.com/backstage/backstage/tree/master/packages/app) -
  여러 패키지와 플러그인을 모아 동작하는 Backstage 앱을 만든, 앱이 어떤 모습일 수
  있는지에 대한 Backstage 팀의 예시다. 게시되는 패키지가 아니며, 앱이 어떤 모습일
  수 있는지 데모를 보여 주고 로컬 개발을 가능하게 하는 것이 주목적이다.

- [`backend/`](https://github.com/backstage/backstage/tree/master/packages/backend) -
  독립 실행형 Backstage 프로젝트에는 모두 `app` 패키지 _와_ `backend` 패키지가
  있다. `backend`는 플러그인으로 프론트엔드(`app`)가 쓸 수 있는 동작하는 백엔드를
  구성한다.

- [`backend-app-api/`](https://github.com/backstage/backstage/tree/master/packages/backend-app-api) -
  Backstage 백엔드를 만드는 핵심 연결 코드가 들어 있다.

- [`backend-plugin-api/`](https://github.com/backstage/backstage/tree/master/packages/backend-plugin-api) -
  플러그인, 모듈 같은 Backstage 백엔드 기능을 만드는 데 쓰는 핵심 API가 들어 있다.

- [`catalog-client`](https://github.com/backstage/backstage/tree/master/packages/catalog-client) -
  소프트웨어 카탈로그와 상호작용하는 아이소모픽(isomorphic) 클라이언트다. 백엔드
  플러그인은 이 패키지를 직접 쓸 수 있다. 프론트엔드 플러그인은
  `@backstage/plugin-catalog`를 `useApi`, `catalogApiRef`와 함께 써서 이
  클라이언트를 사용할 수 있다.

- [`catalog-model/`](https://github.com/backstage/backstage/tree/master/packages/catalog-model) -
  카탈로그를 다루는 라이브러리라고 생각하면 된다.
  [엔티티](https://backstage.io/docs/features/software-catalog/descriptor-format)의
  정의와 함께 검증 및 관련 로직이 들어 있다. 이 패키지는 프론트엔드와 백엔드
  모두에서 쓸 수 있다.

- [`cli/`](https://github.com/backstage/backstage/tree/master/packages/cli) -
  프로젝트에서 가장 큰 패키지 중 하나로, `cli`는 빌드, 서빙, diff, 플러그인 생성
  등에 쓴다. 프로젝트 초기에는 `eslint` 같은 도구를 `package.json`에서 직접
  호출했다. 하지만 도구를 바꿀 때 좋은 개발 경험을 유지하기가 까다로워서, 이를
  자체 CLI로 감싸기로 했다. 그러면 `package.json`에서 모든 것이 같은 모양이 된다.
  [react-scripts](https://github.com/facebook/create-react-app/tree/master/packages/react-scripts)와
  비슷하다.

- [`cli-common/`](https://github.com/backstage/backstage/tree/master/packages/cli-common) -
  주로 경로 해석을 처리한다.
  [CLI](https://github.com/backstage/backstage/tree/master/packages/cli)의 버그를
  줄이려고 별도 패키지로 분리했다. CLI를 실행할 때 다운로드 시간을 줄이도록
  의존성을 최소화하려는 것도 별도 패키지로 둔 이유다.

- [`config/`](https://github.com/backstage/backstage/tree/master/packages/config) -
  설정 데이터를 읽는 방식이다. 이 패키지는 여러 설정 오브젝트를 받아 하나로
  병합할 수 있다.
  [app-config.yaml](https://github.com/backstage/backstage/blob/master/app-config.yaml)이
  설정 오브젝트의 예다.

- [`config-loader/`](https://github.com/backstage/backstage/tree/master/packages/config-loader) -
  설정 오브젝트를 읽는 데 쓴다. 병합은 하지 않고 파일을 읽어 config에 넘기기만
  한다. 이 부분은 백엔드만 쓰기 때문에 `config`와 `config-loader`를 서로 다른 두
  패키지로 나누었다.

- [`core-app-api/`](https://github.com/backstage/backstage/tree/master/packages/core-app-api) -
  Backstage 앱을 엮는 데 쓰는 핵심 API가 들어 있다.

- [`core-components/`](https://github.com/backstage/backstage/tree/master/packages/core-components) -
  시각적 React 컴포넌트가 들어 있으며, 그중 일부는
  [플러그인 예제](https://backstage.io/storybook/?path=/story/plugins-examples--plugin-with-data)에서
  볼 수 있다.

- [`core-plugin-api/`](https://github.com/backstage/backstage/tree/master/packages/core-plugin-api) -
  Backstage 플러그인을 만드는 데 쓰는 핵심 API가 들어 있다.

- [`create-app/`](https://github.com/backstage/backstage/tree/master/packages/create-app) -
  새 Backstage 앱의 뼈대를 만드는 전용 CLI다.
  [템플릿](https://github.com/backstage/backstage/tree/master/packages/create-app/templates/default-app)을
  써서 만든다.

- [`dev-utils/`](https://github.com/backstage/backstage/tree/master/packages/dev-utils) -
  플러그인을 따로 서빙할 수 있도록 격리된 개발 환경을 설정하는 것을 돕는다.
  기존(레거시) 프론트엔드 시스템을 쓰는 플러그인용이다.

- [`frontend-dev-utils/`](https://github.com/backstage/backstage/tree/master/packages/frontend-dev-utils) -
  새 프론트엔드 시스템으로 프론트엔드 플러그인을 개발할 때 쓰는 유틸리티다. 플러그인의 `dev/` 진입점에서 최소한의 개발용 앱을 설정하는 `createDevApp` 헬퍼를 제공한다.

- [`e2e-test/`](https://github.com/backstage/backstage/tree/master/packages/e2e-test) -
  모든 패키지를 빌드하고 게시한 다음 새 앱을 만들어 실행하면 어떻게 되는지 시험해
  볼 수 있는 또 다른 CLI다. CI가 e2e 테스트에 쓴다.

- [`integration/`](https://github.com/backstage/backstage/tree/master/packages/integration) -
  GitHub, GitLab 등 통합의 공통 기능이다.

- [`.storybook/`](https://github.com/backstage/backstage/tree/master/.storybook) -
  재사용 가능한 React 컴포넌트를 시각화하는 Storybook 설정이 들어 있다. 스토리는
  모노레포 전체의 패키지와 플러그인에서 수집하며,
  [Backstage Storybook](https://backstage.io/storybook)에 게시된다.

- [`techdocs-node/`](https://github.com/backstage/backstage/tree/master/plugins/techdocs-node) -
  TechDocs의 공통 node.js 기능으로,
  [techdocs-backend](https://github.com/backstage/backstage/tree/master/plugins/techdocs-backend)
  플러그인과 [techdocs-cli](https://github.com/backstage/backstage/tree/master/packages/techdocs-cli)가
  함께 쓴다.

- [`test-utils/`](https://github.com/backstage/backstage/tree/master/packages/test-utils) -
  Backstage 앱이나 그 플러그인을 테스트하는 범용 테스트 도구가 들어 있다.

- [`theme/`](https://github.com/backstage/backstage/tree/master/packages/theme) -
  Backstage 테마를 담고 있다.

### `plugins/`

Backstage 앱 기능의 대부분은 플러그인에서 나온다. 핵심 기능도 플러그인일 수
있다. [카탈로그](https://github.com/backstage/backstage/tree/master/plugins/catalog)가
그 예다.

플러그인은 **프론트엔드**, **백엔드**, **GraphQL** 세 가지 유형으로 나눌 수 있다.
이 유형은 이름에 대시 접미사를 붙여 구분한다. `-backend`는 백엔드 플러그인이라는
뜻이고, 나머지도 마찬가지다.

플러그인을 나누는 이유 하나는 의존성이다. 또 다른 이유는 관심사를 명확히
분리하기 위해서다.

[플러그인 디렉터리](https://backstage.io/plugins)를 보거나
[`plugins/`](https://github.com/backstage/backstage/tree/master/plugins) 폴더를
둘러본다.

## 모노레포 밖의 패키지

편의를 위해 모노레포 설정에 속하지 않는 패키지도 프로젝트에 포함한다.

- [`microsite/`](https://github.com/backstage/backstage/blob/master/microsite) -
  backstage.io의 소스 코드가 들어 있다. [Docusaurus](https://docusaurus.io/)로
  빌드한다. 의존성 문제로 이 폴더는 모노레포에 속하지 않는다. 로컬에서 실행하는
  방법은 [microsite README](https://github.com/backstage/backstage/blob/master/microsite/README.md)를
  본다.

## `app`이 특별히 쓰는 루트 파일

이 파일은 주로 역사적인 이유로 프로젝트 루트에 있다. 일부는 나중에 루트 밖으로
옮겨질 수 있다.

- [`.npmrc`](https://github.com/backstage/backstage/tree/master/.npmrc) - 회사마다
  자체 npm 레지스트리를 두는 경우가 흔한데, 이 파일은 이 폴더가 항상 공개
  레지스트리를 쓰도록 한다.

- [`.yarnrc.yml`](https://github.com/backstage/backstage/tree/master/.yarnrc.yml) -
  "우리" Yarn 버전을 강제한다.

- [`app-config.yaml`](https://github.com/backstage/backstage/tree/master/app-config.yaml) -
  프론트엔드와 백엔드를 아우르는 앱 설정이다.

- [`catalog-info.yaml`](https://github.com/backstage/backstage/tree/master/catalog-info.yaml) -
  Backstage 엔티티 형식으로 작성한 Backstage 설명이다.
