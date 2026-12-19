---
title: Lint 모듈
description: Backstage 패키지를 린트하는 CLI 명령.
---

Lint 모듈(`@backstage/cli-module-lint`)은 공유 `repo run lint` 타깃을 맡는다. ESLint 모듈(`@backstage/cli-module-eslint`)은 `package lint`와 `repo lint` 명령을 등록하고, Oxlint 모듈(`@backstage/cli-module-oxlint`)은 패키지별로 `package lint`를 대신할 수 있다. 실행 타깃을 명령과 따로 정의하면 엔진마다 타깃 정의를 맞춰 둘 필요가 없다. 나중에 기본 엔진이 바뀌어도 도입 조직은 모듈 연결을 바꾸지 않아도 된다. 린트 설정에 관한 자세한 내용은 빌드 시스템 문서의 [린트](./02-build-system.md#linting) 절을 참고한다.

## package lint

패키지를 린트한다. 기본 `eslint` 동작에 더해 TypeScript 파일을 포함하고, 경고를 오류로 취급하며, 특정 파일을 지정하지 않으면 디렉터리 전체를 린트한다.

```text
Usage: backstage-cli package lint [options]

Lint a package

Options:
  --format <format>        Lint report output format (default: "eslint-formatter-friendly")
  --fix                    Attempt to automatically fix violations
  --max-warnings <number>  Fail if more than this number of warnings. -1 allows warnings. (default: -1)
```

## repo lint

프로젝트의 모든 패키지를 린트한다.

```text
Usage: backstage-cli repo lint [options]

Lint all packages in the project

Options:
  --format <format>           Lint report output format (default: "eslint-formatter-friendly")
  --since <ref>               Only lint packages that changed since the specified ref
  --success-cache             Enable success caching, which skips running lint for unchanged packages that were successful in the previous run
  --success-cache-dir <path>  Set the success cache location, (default: node_modules/.cache/backstage-cli)
  --fix                       Attempt to automatically fix violations
```

## repo run lint

이 명령은 실험적 기능이다. 도움말 출력에는 나오지 않지만 사용할 수 있다.

리포지터리에서 선택한 모든 패키지에 `package lint`를 실행한다. 패키지마다 프로세스를 하나씩 쓴다. `repo run`의 타깃이므로 `--since`와 `--success-cache`를 포함해 다른 타깃과 같은 옵션을 쓸 수 있다. `lint` 스크립트가 `backstage-cli package lint`를 호출하는 패키지만 포함한다. 패키지마다 별도 프로세스에서 린트하고 엔진 고유 형식으로 자체 리포트를 만들기 때문에, 이 타깃에서는 `--output-file`과 `--format` 플래그를 쓸 수 없다. 리포트를 하나로 받으려면 `package lint`를 직접 사용한다.

다른 CLI 모듈이 `package lint`용 다른 엔진을 제공하면, 그 엔진을 활성화한 패키지는 그 엔진으로 린트하고 나머지 패키지는 기본 제공 ESLint로 린트한다. 그래서 리포지터리는 Oxlint를 패키지 단위로 도입할 수 있다.

```sh title="Lint all packages that lint with the Backstage CLI"
yarn backstage-cli repo run lint
```

```sh title="Lint only changed packages"
yarn backstage-cli repo run lint --since origin/master --success-cache
```

`--since`를 쓰면 지정한 패키지와 이를 로컬에서 의존하는 패키지만 린트한다. 루트 매니페스트나 락 파일이 바뀌면 루트 패키지도 포함한다.
