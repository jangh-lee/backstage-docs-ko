---
title: 마이그레이션 모듈
description: 버전 관리와 패키지 마이그레이션을 위한 CLI 명령.
---

마이그레이션 모듈(`@backstage/cli-module-migrate`)은 Backstage 패키지 버전을 올리고, 이동한 패키지를 마이그레이션하며, 패키지 마이그레이션 유틸리티를 실행한다.

## versions\:bump

모든 `@backstage` 패키지를 최신 버전으로 올린다. 패키지 레지스트리에서 업데이트를 확인하고 필요하면 `package.json` 파일을 갱신한다. 이 명령을 설정하고 사용하는 방법은 [Backstage를 최신으로 유지하기](../../getting-started/keeping-backstage-updated.md)를 참고한다.

```text
Usage: backstage-cli versions:bump [options]

Options:
  -h, --help        display help for command
  --pattern <glob>  Override glob for matching packages to upgrade
  --release <version|next|main> Bump to a specific Backstage release line or version (default: "main")
```

## versions\:migrate

`@backstage-community` 네임스페이스로 이동한 플러그인을 마이그레이션한다. 이 명령은 프로젝트의 모든 패키지에서 `package.json`에 `backstage.moved` 필드가 있는 의존성을 찾아 `package.json` 파일의 의존성 이름을 바꾸고, 선택적으로 소스 파일의 import 경로도 다시 쓴다.

변경한 뒤에는 `yarn install`을 실행해 락 파일을 갱신한다.

```text
Usage: backstage-cli versions:migrate [options]

Options:
  --pattern <glob>       Override glob for matching packages to upgrade
  --skip-code-changes    Skip code changes and only update package.json files
  -h, --help             display help for command
```

## migrate package-roles

`backstage.role` 필드가 없는 패키지에 이 필드를 추가한다. 이 필드는 각 패키지의 용도를 나타내며, 다른 CLI 명령이 올바른 빌드와 린트 동작을 정할 때 사용한다.

```text
Usage: backstage-cli migrate package-roles

Add package role field to packages that don't have it
```

## migrate package-scripts

각 패키지의 역할에 맞게 패키지 스크립트를 설정한다. 모든 패키지가 역할에 맞는 `build`, `test`, `lint`, `prepack`, `postpack` 스크립트를 갖도록 한다.

```text
Usage: backstage-cli migrate package-scripts

Set package scripts according to each package role
```

## migrate package-exports

패키지 서브패스 export 정의를 동기화한다. `package.json`의 `exports` 필드를 각 패키지 역할에 기대하는 구조로 맞춘다.

```text
Usage: backstage-cli migrate package-exports

Synchronize package subpath export definitions
```

## migrate package-lint-configs

모든 패키지가 CLI가 제공하는 ESLint 설정 팩토리를 사용하도록 마이그레이션한다. 사용자 정의 ESLint 설정을 `@backstage/cli-module-eslint/config/factory`로 바꾼다.

```text
Usage: backstage-cli migrate package-lint-configs

Migrates all packages to use @backstage/cli-module-eslint/config/factory
```

## migrate react-router-deps

모든 패키지의 `react-router` 의존성을 피어 의존성으로 마이그레이션한다. 더 새로운 React Router 버전을 지원하기 위한 마이그레이션의 일부다.

```text
Usage: backstage-cli migrate react-router-deps

Migrates the react-router dependencies for all packages to be peer dependencies
```
