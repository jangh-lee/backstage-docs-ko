---
title: 개요
slug: docs/tooling/cli/modules
description: Backstage CLI 모듈 시스템과 기본 모듈 모음 개요.
---

Backstage CLI는 독립된 **CLI 모듈**의 모음으로 구성되며, 각 모듈은 관련된 명령 묶음을 제공한다.
이 모듈식 구조 덕분에 사용할 명령을 고르고 직접 만든 명령을 추가할 수 있다.

## 기본 모듈

CLI에는 기본으로 [`@backstage/cli-defaults`](https://www.npmjs.com/package/@backstage/cli-defaults)가
포함되어 있으며, 이 패키지는 다음 모듈을 묶어 제공한다.

| 모듈                                                     | 패키지                                                      | 명령                                                                                                                                                                            |
| -------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [인증](./module-auth.md)                                 | `@backstage/cli-module-auth`                                 | `auth login`, `auth logout`, `auth show`, `auth list`, `auth print-token`, `auth select`                                                                                        |
| [액션](./module-actions.md)                           | `@backstage/cli-module-actions`                              | `actions list`, `actions execute`, `actions sources add`, `actions sources list`, `actions sources remove`                                                                      |
| [카탈로그](./module-catalog.md)                           | `@backstage/cli-module-catalog`                              | `catalog list`, `catalog get`, `catalog validate`, `catalog register`, `catalog unregister`                                                                                     |
| [스캐폴더](./module-scaffolder.md)                     | `@backstage/cli-module-scaffolder`                           | `template list`, `template execute`, `template dry-run`                                                                                                                         |
| [검색](./module-search.md)                             | `@backstage/cli-module-search`                               | `search`, `docs search`                                                                                                                                                         |
| [빌드](./module-build.md)                               | `@backstage/cli-module-build`                                | `package build`, `package start`, `package bundle`, `package clean`, `package prepack`, `package postpack`, `repo build`, `repo start`, `repo clean`, `build-workspace`         |
| [설정](./module-config.md)                             | `@backstage/cli-module-config`                               | `config:docs`, `config:print`, `config:check`, `config:schema`                                                                                                                  |
| [GitHub](./module-github.md)                             | `@backstage/cli-module-github`                               | `create-github-app`                                                                                                                                                             |
| [정보](./module-info.md)                                 | `@backstage/cli-module-info`                                 | `info`                                                                                                                                                                          |
| [린트](./module-lint.md)                                 | `@backstage/cli-module-eslint`, `@backstage/cli-module-lint` | `package lint`, `repo lint`, `repo run lint` (실험적 기능)                                                                                                                     |
| [Oxlint](./module-oxlint.md)                             | `@backstage/cli-module-oxlint`                               | `package lint` (선택 적용 엔진)                                                                                                                                                  |
| [유지보수](./module-maintenance.md)                   | `@backstage/cli-module-maintenance`                          | `repo fix`, `repo list-deprecations`                                                                                                                                            |
| [마이그레이션](./module-migrate.md)                           | `@backstage/cli-module-migrate`                              | `versions:bump`, `versions:migrate`, `migrate package-roles`, `migrate package-scripts`, `migrate package-exports`, `migrate package-lint-configs`, `migrate react-router-deps` |
| [새 패키지 생성](./module-new.md)                                   | `@backstage/cli-module-new`                                  | `new`                                                                                                                                                                           |
| [테스트](./module-test.md)                                 | `@backstage/cli-module-test-jest`                            | `repo test`, `repo run test`, `package test`                                                                                                                                    |
| [번역](./module-translations.md)                 | `@backstage/cli-module-translations`                         | `translations export`, `translations import`                                                                                                                                    |
| [Yarn 패키지 매니저](./module-package-manager-yarn.md) | `@backstage/cli-module-package-manager-yarn`                 | `pm verify-patches`                                                                                                                                                             |

각 모듈 이름은 옵션과 예시를 포함한 전체 명령 문서가 있는 전용 페이지로 연결된다. 모든 명령의
빠른 참조 색인은 [명령](./03-commands.md) 페이지를 참고한다.

## 선택 모듈

이 모듈은 `@backstage/cli-defaults`에 포함되지 않는다. 사용하려면 프로젝트 루트에 설치한다.

| 모듈                 | 패키지                     | 명령                                                                   |
| -------------------- | -------------------------- | ---------------------------------------------------------------------- |
| [AI](./module-ai.md) | `@backstage/cli-module-ai` | `ai resolve`, `ai skills sync`, `ai skills status`, `ai hooks install` |

## 모듈 탐색 방식

CLI는 시작할 때 프로젝트 루트 `package.json`의 모든 의존성과 개발 의존성을 검색한다. 각 의존성에
대해 해당 패키지의 `package.json`에 `backstage.role`이 `"cli-module"`로 설정되어 있는지 확인한다.
그렇다면 그 모듈을 로드하고 모듈의 명령을 사용할 수 있게 된다.

프로젝트 의존성에서 CLI 모듈을 하나도 찾지 못하면 CLI는 `@backstage/cli-defaults`를 가져오는
방식으로 대체하며 사용 중단(deprecated) 경고를 출력한다. 이 대체 동작은 이후 릴리스에서 제거된다.
경고를 없애려면 루트 `package.json`에 `@backstage/cli-defaults`를 개발 의존성으로 추가하거나,
`@backstage/cli-module-*` 패키지를 개별로 설치한다.

<a id="customizing-the-default-modules"></a>

## 기본 모듈 사용자 정의

### 모듈 오버라이드

기본 모듈 중 하나 이상을 오버라이드하려면 대체 모듈을 프로젝트 루트의 직접 의존성으로 설치한다.
개별로 설치한 모듈이 `@backstage/cli-defaults`의 모듈과 충돌하면 개별로 설치한 모듈이 우선하고,
충돌하는 기본 모듈은 조용히 건너뛴다.

예를 들어 `@backstage/cli-module-build`와 같은 명령 경로를 등록하는 사내 `@mycompany/cli-module-build`를
발행했다면, 이를 루트 `package.json`에 추가하는 것만으로 기본 빌드 모듈 대신 사용된다.

```json title="package.json"
{
  "devDependencies": {
    "@backstage/cli": "...",
    "@mycompany/cli-module-build": "..."
  }
}
```

### 일부 모듈만 사용하기

필요한 모듈만 쓰려면 `@backstage/cli-defaults`에 의존하는 대신 모듈을 개별로 설치한다. CLI는 같은
의존성 검색 방식으로 이 모듈을 찾는다.

```json title="package.json"
{
  "devDependencies": {
    "@backstage/cli": "...",
    "@backstage/cli-module-build": "...",
    "@backstage/cli-module-eslint": "...",
    "@backstage/cli-module-lint": "...",
    "@backstage/cli-module-test-jest": "..."
  }
}
```

이 예시에서는 빌드, 린트, 테스트 명령을 사용할 수 있다. 린트 명령은 `@backstage/cli-module-eslint`에
있고, `@backstage/cli-module-lint`는 `repo run lint` 타깃만 추가한다는 점에 유의한다.

### 사용자 정의 모듈 추가

기본 모듈과 함께 직접 만든 CLI 모듈을 추가할 수 있다. `package.json`에 `backstage.role`이
`"cli-module"`로 설정된 패키지가 의존성으로 나열되어 있으면 자동으로 탐색된다. 전체 안내는
[사용자 정의 CLI 모듈 만들기](./building-cli-modules.md)를 참고한다.

## 아키텍처

CLI 모듈 시스템은 여러 패키지에 걸쳐 구현되어 있다.

- **`@backstage/cli`** — CLI의 주 진입점이다. 모듈을 탐색하는 `CliInitializer`와 프로젝트 의존성을
  검색하는 `discoverCliModules` 함수가 들어 있다.
- **`@backstage/cli-node`** — CLI 모듈을 만들 때 쓰는 공개 API를 제공한다. `createCliModule`,
  `runCli`, 그리고 `CliModule`, `CliCommand`, `CliCommandContext` 타입이 있다.
- **`@backstage/cli-common`** — 경로 해석과 자식 프로세스 관리를 위한 최소한의 공유 유틸리티이며,
  CLI, 백엔드, `create-app`이 사용한다.
- **`@backstage/cli-defaults`** — 기본 모듈 13개를 모두 배열로 다시 내보내는 집계 패키지다.
