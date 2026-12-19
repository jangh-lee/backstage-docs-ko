---
title: 명령
slug: docs/tooling/cli/commands
description: Backstage CLI에서 사용할 수 있는 모든 명령의 색인.
---

이 페이지는 Backstage CLI가 제공하는 모든 명령을 나열한다. 각 명령은 [CLI 모듈](./05-modules.md)에 속한다. 옵션과 예시를 포함한 자세한 문서는 아래 링크를 따라간다.

## help

이 명령은 도움말 요약이나 각 명령의 상세 도움말 화면을 표시한다. 다음은 `yarn backstage-cli --help` 출력을 정리한 것이다.

```text
new [options]                                  Open up an interactive guide to creating new things in
                                                your app
auth [command]                                 Authentication commands
actions [command]                              Backstage action commands
config:docs [options]                          Browse the configuration reference documentation
config:print [options]                         Print the app configuration for the current package
config:check [options]                         Validate that the given configuration loads and matches
                                                schema
config:schema [options]                        Print configuration schema
repo [command]                                 Commands that run across an entire Backstage project
package [command]                              Lifecycle scripts for individual packages
migrate [command]                              Migration utilities
versions:bump [options]                        Bump Backstage packages to the latest versions
versions:migrate [options]                     Migrate plugins to the @backstage-community namespace
translations [command]                         Translation message management
build-workspace <workspace-dir> [packages...]  Builds a temporary dist workspace from the provided
                                                packages
create-github-app <github-org>                 Create new GitHub App in your organization.
info                                           Show helpful information for debugging and reporting bugs
help [command]                                 display help for command
```

## 모듈별 명령

### [Auth 모듈](./module-auth.md)

| 명령               | 설명                                  |
| ------------------ | ------------------------------------- |
| `auth login`       | CLI를 Backstage 인스턴스에 로그인     |
| `auth logout`      | 로그아웃하고 저장된 자격 증명 삭제    |
| `auth show`        | 인증된 인스턴스의 상세 정보 표시      |
| `auth list`        | 인증된 인스턴스 목록 표시             |
| `auth print-token` | 액세스 토큰을 stdout으로 출력         |
| `auth select`      | 기본 인스턴스 선택                    |

### [Actions 모듈](./module-actions.md)

| 명령                     | 설명                                          |
| ------------------------ | --------------------------------------------- |
| `actions list`           | 설정된 플러그인 소스의 사용 가능한 액션 목록  |
| `actions execute`        | 액션 실행                                     |
| `actions sources add`    | 액션 디스커버리용 플러그인 소스 추가          |
| `actions sources list`   | 설정된 플러그인 소스 목록                     |
| `actions sources remove` | 플러그인 소스 제거                            |

### [Catalog 모듈](./module-catalog.md)

| 명령                 | 설명                                                          |
| -------------------- | ------------------------------------------------------------- |
| `catalog list`       | 필터를 선택적으로 적용해 카탈로그 엔티티 목록 표시            |
| `catalog get`        | 참조로 특정 카탈로그 엔티티 조회                              |
| `catalog validate`   | 엔티티 YAML 파일이나 표준 입력을 카탈로그 스키마로 검증       |
| `catalog register`   | 로케이션 URL로 카탈로그 엔티티 등록                           |
| `catalog unregister` | 로케이션으로 카탈로그 엔티티 등록 해제                        |

### [Scaffolder 모듈](./module-scaffolder.md)

| 명령               | 설명                                              |
| ------------------ | ------------------------------------------------- |
| `template list`    | 사용 가능한 소프트웨어 템플릿 목록                |
| `template execute` | 참조로 소프트웨어 템플릿 실행                     |
| `template dry-run` | 변경 없이 소프트웨어 템플릿 파일 검증             |

### [Search 모듈](./module-search.md)

| 명령          | 설명                           |
| ------------- | ------------------------------ |
| `search`      | 모든 콘텐츠 유형에서 검색      |
| `docs search` | TechDocs 콘텐츠 검색           |

### [Build 모듈](./module-build.md)

| 명령               | 설명                                                |
| ------------------ | --------------------------------------------------- |
| `repo start`       | 로컬 개발용으로 패키지 시작                         |
| `repo build`       | 프로젝트의 패키지 빌드                              |
| `repo clean`       | 프로젝트 전체의 캐시와 출력 디렉터리 삭제           |
| `package start`    | 로컬 개발용으로 패키지 하나 시작                    |
| `package build`    | 프로덕션 배포나 게시용으로 패키지 빌드              |
| `package bundle`   | 동적 로딩용으로 플러그인 번들링(실험적)             |
| `package clean`    | 캐시 디렉터리 삭제                                  |
| `package prepack`  | 게시 전 패키징용으로 패키지 준비                    |
| `package postpack` | prepack이 만든 변경 복원                            |
| `build-workspace`  | 지정한 패키지로 임시 dist 워크스페이스 빌드         |

### [Config 모듈](./module-config.md)

| 명령            | 설명                                    |
| --------------- | --------------------------------------- |
| `config:docs`   | 설정 참조 문서 탐색                     |
| `config:print`  | 앱 설정 출력                            |
| `config:check`  | 설정이 로드되고 스키마와 맞는지 검증    |
| `config:schema` | 설정 스키마 출력                        |

### [AI 모듈](./module-ai.md)

| 명령               | 설명                                                                        |
| ------------------ | --------------------------------------------------------------------------- |
| `ai resolve`       | 이 리포지터리에 적용되는 카탈로그 AI 스킬과 그 이유 표시                    |
| `ai skills sync`   | skills.sh로 이 리포지터리에 적용되는 카탈로그 AI 스킬 설치                  |
| `ai skills status` | 이 리포지터리에 적용되는 카탈로그 AI 스킬 중 설치된 것 표시                 |
| `ai hooks install` | 카탈로그 AI 스킬을 동기화 상태로 유지하는 에이전트 세션 시작 훅 설치        |

### [GitHub 모듈](./module-github.md)

| 명령                | 설명                                 |
| ------------------- | ------------------------------------ |
| `create-github-app` | 조직에 새 GitHub App 생성            |

### [Info 모듈](./module-info.md)

| 명령   | 설명                                       |
| ------ | ------------------------------------------ |
| `info` | 디버깅과 버그 신고에 도움이 되는 정보 표시 |

### [Lint 모듈](./module-lint.md)

| 명령            | 설명                                                      |
| --------------- | --------------------------------------------------------- |
| `package lint`  | 패키지 린트                                               |
| `repo lint`     | 프로젝트의 모든 패키지 린트                               |
| `repo run lint` | (실험적) Backstage CLI로 린트하는 각 패키지를 린트        |

### [Maintenance 모듈](./module-maintenance.md)

| 명령                     | 설명                             |
| ------------------------ | -------------------------------- |
| `repo fix`               | 프로젝트의 패키지를 자동으로 수정 |
| `repo list-deprecations` | 사용 중단(deprecated) 항목 목록  |

### [Migrate 모듈](./module-migrate.md)

| 명령                           | 설명                                                    |
| ------------------------------ | ------------------------------------------------------- |
| `versions:bump`                | Backstage 패키지를 최신 버전으로 올림                   |
| `versions:migrate`             | 플러그인을 @backstage-community 네임스페이스로 마이그레이션 |
| `migrate package-roles`        | 패키지에 패키지 역할 필드 추가                          |
| `migrate package-scripts`      | 각 패키지 역할에 맞게 패키지 스크립트 설정              |
| `migrate package-exports`      | 패키지 서브패스 export 정의 동기화                      |
| `migrate package-lint-configs` | @backstage/cli-module-eslint/config/factory로 마이그레이션 |
| `migrate react-router-deps`    | react-router 의존성을 피어 의존성으로 마이그레이션      |

### [New 모듈](./module-new.md)

| 명령  | 설명                                         |
| ----- | -------------------------------------------- |
| `new` | 앱에 새 항목을 만드는 대화형 가이드 열기     |

### [Test 모듈](./module-test.md)

| 명령            | 설명                                        |
| --------------- | ------------------------------------------- |
| `repo test`     | 프로젝트 전체에서 테스트 실행               |
| `repo run test` | 각 패키지의 테스트를 따로 실행(실험적)      |
| `package test`  | 패키지 하나의 테스트 실행                   |

### [Translations 모듈](./module-translations.md)

| 명령                  | 설명                                  |
| --------------------- | ------------------------------------- |
| `translations export` | 번역 메시지를 JSON 파일로 내보내기    |
| `translations import` | 번역 리소스 연결 코드 생성            |

### [Yarn 패키지 매니저 모듈](./module-package-manager-yarn.md)

| 명령                | 설명                                    |
| ------------------- | --------------------------------------- |
| `pm verify-patches` | Yarn 패치 참조와 상태 검증              |
