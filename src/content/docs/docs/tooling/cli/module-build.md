---
title: 빌드 모듈
description: Backstage 패키지를 빌드하고 시작하고 패키징하는 CLI 명령.
---

빌드 모듈(`@backstage/cli-module-build`)은 Backstage 패키지를 개별로, 또는 리포지터리 전체에서
빌드하고 시작하고 패키징한다.

빌드 시스템 자체의 자세한 내용은 [빌드 시스템](./02-build-system.md) 문서를 참고한다.

## repo start

프로젝트의 패키지 묶음을 로컬 개발용으로 시작한다. 인수나 옵션으로 패키지를 명시하지 않으면
[패키지 역할](./02-build-system.md#package-roles)에 따라 패키지를 선택한다. 프론트엔드나 백엔드
패키지가 하나씩만 발견되면 그것을 시작한다. 여러 개가 일치하면 `packages/app`과
`packages/backend` 디렉터리를 우선한다. 일치하는 것이 없으면 시작할 플러그인 프론트엔드나
백엔드 패키지가 하나 있다고 보고 그것을 시작한다.

선택된 패키지의 `package.json`에 있는 `start` 스크립트의 `--config` 옵션은 그대로 가져와 사용한다.
다만 이 명령에 `--config` 옵션을 지정하면 그 값을 대신 사용한다.

선택된 백엔드 패키지의 `package.json`에 있는 `start` 스크립트의 `--require`와 `--import` 옵션도
그대로 가져와 사용한다. 다만 이 명령에 같은 옵션을 지정하면 그 값을 대신 사용한다.

```text
Usage: backstage-cli repo start [options] [packageNameOrPath...]

Starts packages in the repo for local development

Arguments:
  packageNameOrPath     Run the specified packages instead of the defaults.

Options:
  --plugin <pluginId>   Start the dev entry-point for any matching plugin package in the repo (default: [])
  --config <path>       Config files to load instead of app-config.yaml (default: [])
  --inspect [host]      Enable debugger in Node.js environments. Applies to backend package only
  --inspect-brk [host]  Enable debugger in Node.js environments, breaking before code starts. Applies to backend package only
  --require <path>      Add --require arguments to the node process. Applies to backend package only (default: [])
  --import <path>       Add --import arguments to the node process. Applies to backend package only (default: [])
  --link <path>         Link an external workspace for module resolution
```

## repo build

프로젝트의 모든 패키지를 빌드한다. 기본적으로 번들 패키지, 즉 역할이 `'frontend'`나 `'backend'`인
패키지는 제외한다.

```text
Usage: backstage-cli repo build [options]

Build packages in the project, excluding bundled app and backend packages.

Options:
  --all          Build all packages, including bundled app and backend packages.
  --since <ref>  Only build packages and their dev dependents that changed since the specified ref
```

## repo clean

프로젝트의 모든 패키지에서 캐시와 출력 디렉터리를 제거한다.

```text
Usage: backstage-cli repo clean [options]

Delete cache and output directories
```

## package start

패키지를 로컬 개발용으로 시작한다. 자세한 내용은 빌드 시스템의
[번들링](./02-build-system.md#bundling) 절에서 프론트엔드와 백엔드 개발 부분을 참고한다.

```text
Usage: backstage-cli package start [options]

Start a package for local development

Options:
  --config <path>     Config files to load instead of app-config.yaml (default: [])
  --role <name>       Run the command with an explicit package role
  --check             Enable type checking and linting if available
  --require <path>    Add --require arguments to the node process (default: [])
  --import <path>     Add --import arguments to the node process (default: [])
  --link <path>       Link an external workspace for module resolution
  --entrypoint <path> Entry directory path (uses index file) or entry file path (without extension). Defaults to "dev"
  --inspect [host]    Enable the Node.js inspector, optionally at a specific host:port
  --inspect-brk [host] Enable the Node.js inspector and break before user code starts
```

## package build

역할에 따라 개별 패키지를 빌드한다. 자세한 내용은 빌드 시스템의
[빌드](./02-build-system.md#building)와 [번들링](./02-build-system.md#bundling) 절을 참고한다.

```text
Usage: backstage-cli package build [options]

Build a package for production deployment or publishing

Options:
  --role <name>              Run the command with an explicit package role
  --minify                   Minify the generated code. Does not apply to app package (app is minified by default).
  --skip-build-dependencies  Skip the automatic building of local dependencies. Applies to backend packages only.
  --stats                    If bundle stats are available, write them to the output directory. Applies to app packages only.
  --config <path>            Config files to load instead of app-config.yaml. Applies to app packages only. (default: [])
  --module-federation        Build a package as a module federation remote. Applies to frontend plugin packages only.
```

## package bundle

:::caution[실험적 기능]
이 명령은 실험적 기능이며, 이후 릴리스에서 사용 중단 기간 없이 호환성을 깨는 변경이 생길 수 있다.
기본 `--help` 출력에는 표시되지 않는다.
:::

동적 로딩용으로 플러그인을 번들한다. 독립적으로 배포할 수 있고 Backstage 앱이 동적으로 로드할 수
있는, 자체 완결형 플러그인 패키지를 만든다. 백엔드와 프론트엔드 플러그인을 모두 지원한다.

일반 빌드와 달리 번들 명령은 다음을 수행한다.

- 완전히 자체 완결형인 플러그인 결과물을 만든다.
- 모듈 페더레이션 에셋을 만들거나(프론트엔드), 로컬 `workspace:^` 의존성을 먼저 빌드하고
  (`yarn pack`으로) 패킹한 뒤 플러그인 의존성을 플러그인 전용 `node_modules`에 포함한다(백엔드).
- 플러그인 관련 패키지에서만 설정 스키마를 생성한다.
- 플러그인이 유효한 동적 로딩 진입점을 내보내는지 검증한다(백엔드만 해당).

### 사용법

```bash
# 현재 패키지를 번들(출력: ./bundle/)
yarn backstage-cli package bundle

# 특정 디렉터리로 번들(출력: ../dynamic-plugins/<mangled-package-name>/)
yarn backstage-cli package bundle --output-destination ../dynamic-plugins

# 번들 하위 디렉터리 이름 변경
yarn backstage-cli package bundle --output-name my-plugin-bundle

# 번들하기 전에 출력 정리
yarn backstage-cli package bundle --clean

# 플러그인과 로컬 의존성 빌드 건너뛰기
yarn backstage-cli package bundle --no-build

# 의존성 설치와 진입점 검증 건너뛰기
yarn backstage-cli package bundle --no-install

# 빌드, 패킹, 설치 단계의 상세 출력 스트리밍
yarn backstage-cli package bundle --verbose

# 일괄 번들에 미리 빌드한 dist 워크스페이스 사용.
# 먼저 다음으로 워크스페이스를 만든다.
#   backstage-cli build-workspace <output-dir> [packages...] --alwaysPack
# 그다음 <output-dir>을 --pre-packed-dir로 전달한다.
yarn backstage-cli package bundle --pre-packed-dir ../dist-workspace
```

### 옵션

```text
Usage: backstage-cli package bundle [options]

Bundle a plugin for dynamic loading

Options:
  --output-destination <dir>  Directory in which the bundle subdirectory is created.
                              Defaults to the current package directory.
  --output-name <name>        Name of the bundle subdirectory. Defaults to "bundle" when
                              output stays in the package directory, or to the mangled
                              package name (e.g. myorg-plugin-foo) when
                              --output-destination is specified.
  --clean                     Clean the output directory before bundling
  --no-build                  Skip building packages (assumes they are already built)
  --no-install                Skip dependency installation and entrypoint validation.
  --verbose                   Stream detailed output from internal steps (build, pack,
                              install) to the console. Without this flag, output is
                              captured to per-step log files and only shown on error.
  --pre-packed-dir <dir>      Path to a pre-built dist workspace (from
                              build-workspace --alwaysPack). Skips local dependency
                              packing and uses pre-packed packages directly. For frontend
                              plugins, this also enables yarn.lock generation for SBOM.
```

### 출력 규약

번들 출력은 독립된 단위로 배포할 수 있는 디렉터리다. 번들을 사용하는 쪽(예:
`@backstage/backend-dynamic-feature-service`, `@backstage/frontend-dynamic-feature-loader`)은
다음을 보장받는다.

**모든 번들:**

- 번들 루트에 동적 로딩용 진입점이 설정된 `package.json`이 있다. `backstage.role`과 `files`
  필드는 원본 패키지의 값을 유지한다.
- 빌드된 플러그인 코드가 든 `dist/` 디렉터리가 있다.
- 적용되는 설정 스키마가 있으면 `dist/.config-schema.json` 파일이 있고, 여기에 플러그인, 로컬
  워크스페이스 의존성, 서드파티 의존성에서 모은 스키마가 담긴다. 관련 없는 Backstage 패키지의
  스키마는 제외한다.
- `package.json`에 `scripts`와 `devDependencies`가 없다.

**백엔드 플러그인**(`backend-plugin`, `backend-plugin-module`):

- 모든 프로덕션 의존성(로컬 워크스페이스 의존성 포함)이 든 `node_modules/` 디렉터리가 있고,
  각 의존성은 원본 락파일의 정확한 버전으로 고정된다.
- `package.json`에서 `bundleDependencies`가 `true`로 설정된다.

**프론트엔드 플러그인**(`frontend-plugin`, `frontend-plugin-module`):

- `main`이 `dist/remoteEntry.js`(모듈 페더레이션 리모트 진입점)를 가리킨다.
- 타입 선언을 사용할 수 있으면 `types`가 `dist/@mf-types/index.d.ts`를 가리킨다.
- 내장된 `node_modules/` 디렉터리가 없다.

### 환경 변수

번들 명령은 `backstage:^` 버전 지정자를 해석할 때 Backstage yarn 플러그인과 같은 환경 변수를
지원한다.

- `BACKSTAGE_MANIFEST_FILE`: 로컬 매니페스트 파일 경로(오프라인 사용 시)
- `BACKSTAGE_VERSIONS_BASE_URL`: 릴리스 매니페스트를 가져올 사용자 정의 기본 URL

### 지원하는 패키지 역할

번들 명령은 다음 역할의 패키지를 지원한다.

- `backend-plugin`
- `backend-plugin-module`
- `frontend-plugin`
- `frontend-plugin-module`

## package clean

캐시 디렉터리를 제거한다.

```text
Usage: backstage-cli package clean [options]

Delete cache directories
```

## package prepack

이 명령은 모든 패키지의 `scripts.prepack`에 추가해야 한다. 패키징 시점과 발행 시점에
`package.json` 안의 필드를 덮어쓸 수 있게 한다. 자세한 내용은 빌드 시스템의
[발행](./02-build-system.md#publishing) 절을 참고한다.

```text
Usage: backstage-cli package prepack [options]

Prepares a package for packaging before publishing
```

## package postpack

이 명령은 모든 패키지의 `scripts.postpack`에 추가해야 한다. `package.json`을 `prepack` 명령을
호출하기 전 상태로 되돌린다.

```text
Usage: backstage-cli package postpack [options]

Restores the changes made by the prepack command
```

## build-workspace

각 패키지의 패키징된 프로덕션 버전으로 워크스페이스의 미러를 만든다. 포함된 각 패키지에서
`yarn pack`을 호출하고, 만들어진 아카이브를 대상 `workspace-dir`에 푸는 것과 같다.

```text
Usage: backstage-cli build-workspace [options] <workspace-dir> [packages...]

Options:
  --alwaysPack  Force workspace output to be a result of running `yarn pack` on
                each package (warning: very slow)
```

`--alwaysPack`을 사용하면 출력 디렉터리를 `backstage-cli package bundle --pre-packed-dir`에
전달해, 같은 모노레포의 여러 플러그인을 일괄 번들하는 속도를 높일 수 있다.
