---
title: 테스트 모듈
description: Jest로 테스트를 실행하는 CLI 명령.
---

테스트 모듈(`@backstage/cli-module-test-jest`)은 개별 패키지와 리포지터리 전체에서 테스트를 실행하는 명령을 제공한다. 테스트는 CLI에 포함된 기본 설정으로 Jest를 사용해 실행한다.

설정 오버라이드와 에디터 지원에 관한 자세한 내용은 빌드 시스템 문서의 [Jest 설정](./02-build-system.md#jest-configuration) 절을 참고한다.

## repo test

프로젝트의 패키지를 테스트한다. 이 명령을 프로젝트 루트 `package.json`의 `test` 스크립트로 쓰기를 권장한다.

```json title="package.json in the root of your project"
{
  "scripts": {
    "test": "backstage-cli repo test"
  }
}
```

인자 없이 실행하면 기본적으로 변경된 테스트를 감시 모드로 실행한다. 단, `CI` 환경 플래그가 설정되어 있으면 감시하지 않고 모든 테스트를 실행한다.

```sh title="Run changed tests from repo root"
yarn test
```

인자를 주면 Jest로 전달해 실행할 테스트를 거르는 데 사용한다. 테스트의 전체 경로를 주면 해당 테스트만 포함한다. 예를 들면 다음과 같다.

```sh title="Run specific tests from repo root"
yarn test packages/app/src/App.test.tsx
```

CI에서 마지막으로 성공한 실행 이후 바뀌지 않은 테스트를 다시 실행하지 않으려면 `--success-cache` 플래그를 쓸 수 있다. 이 캐시는 기본적으로 `node_modules/.cache/backstage-cli`에 저장되며, `--success-cache-dir <path>`로 다른 디렉터리를 고를 수 있다.

```text
Usage: backstage-cli repo test [options]

Run tests, forwarding args to Jest, defaulting to watch mode

Options:
  --since <ref>               Only test packages that changed since the specified ref
  --success-cache             Enable success caching, which skips running tests for unchanged packages that were successful in the previous run
  --success-cache-dir <path>  Set the success cache location, (default: node_modules/.cache/backstage-cli)
  --jest-help                 Show help for Jest CLI options, which are passed through
  -h, --help                  display help for command
```

## repo run test

이 명령은 실험적 기능이다. 도움말 출력에는 나오지 않지만 사용할 수 있다.

리포지터리에 있는 각 패키지의 테스트를 실행한다. 이 명령은 패키지마다 별도 프로세스에서 `package test`를 실행하며 `repo run`의 타깃이다. `test` 스크립트에 `backstage-cli package test`가 있는 패키지만 포함하고, 그 스크립트의 추가 인자와 환경 변수 지정은 그대로 전달한다.

기본적으로 CPU 코어 수의 절반만큼 패키지를 동시에 실행한다. `--concurrency`나 `BACKSTAGE_CLI_CONCURRENCY` 환경 변수로 바꿀 수 있다. 머신에 과부하가 걸리지 않도록, 각 패키지는 Jest 워커용 CPU 코어를 CPU 수를 동시에 실행하는 패키지 수로 나눈 만큼 받는다. 패키지의 `test` 스크립트에 `--maxWorkers` 옵션이 있으면 그 값이 우선한다. 터미널에서는 통과, 실패, 실행 중, 대기 중인 패키지 수와 실행 중인 패키지를 실시간 화면으로 보여 준다. 실패한 패키지는 끝나는 대로 출력의 마지막 줄과 함께 나열하므로, CI에서 실패해도 `--verbose` 없이 무엇이 잘못됐는지 알 수 있다. CI처럼 터미널이 없으면 끝난 패키지마다 한 줄씩 출력한다. `--verbose`를 쓰면 실시간 화면을 끄고 패키지별 출력을 `[package-name]` 접두사를 붙여 스트리밍한다. Ctrl+C로 명령을 중단하면 실행 중인 패키지를 멈추고 중단됨으로 표시한다. 실패한 패키지가 하나라도 있으면 0이 아닌 코드로 종료한다.

```sh title="Run the tests of all packages"
yarn backstage-cli repo run test
```

```sh title="Run the tests of two packages"
yarn backstage-cli repo run test cli-node 'plugin-catalog*'
```

일부 패키지만 실행하려면 패키지 선택자를 위치 인자로 전달하거나 `-p, --package`로 지정한다. `-p, --package`는 반복할 수 있다. 선택자는 패키지 이름, `plugin-catalog*`처럼 스코프를 포함하거나 생략한 이름의 glob, 현재 디렉터리 기준 패키지 디렉터리 중 하나다. 선택한 패키지에는 `--no-include-dependents`를 쓰지 않는 한 이를 로컬에서 의존하는 패키지도 포함된다. `--since`와 함께 쓰면 두 조건에 모두 맞는 패키지만 실행한다. 어떤 패키지와도 맞지 않는 선택자는 오류다.

`--success-cache`를 쓰면 이전에 통과했고 그 뒤 바뀌지 않은 패키지는 건너뛰고 `SKIPPED`로 보고하며, 요약에 그 수를 표시한다. 다음 항목이 바뀌면 패키지가 바뀐 것으로 본다. 패키지의 파일(삭제된 파일 포함), 로컬 의존성의 파일, `yarn.lock`의 의존성, 전달한 플래그 값을 포함한 인수, 루트 `package.json`, Node.js 버전이 해당한다. 여기서 파일에는 커밋하지 않은 변경과 Git이 무시하지 않는 파일이 포함된다. 통과한 패키지만 기록하고, 통과는 패키지가 끝나는 즉시 기록하므로 중단된 실행도 진행 상황이 남는다. 캐시는 기본적으로 `node_modules/.cache/backstage-cli`에 저장되며 `--success-cache-dir <path>`로 위치를 바꾼다. 이 캐시는 `--watch` 모드의 재실행에도 적용된다. `--watch` 모드에서는 루트 `package.json`이나 `yarn.lock`이 바뀌면 모든 패키지를 다시 실행한다.

각 패키지는 자체 `test` 스크립트의 추가 인자와 타깃이 정의한 인자로 실행한다. 이 명령은 알 수 없는 옵션과 `--`를 거부한다. 테스트는 기본적으로 한 번만 실행한다. 계속 실행하려면 `--watch`를 사용한다.

```text
Usage: backstage-cli repo run test [packages...] [options]

Options:
  -p, --package <selector> Only run the matching packages, can be repeated
  --since <ref>            Only run packages that changed since the specified ref
  --include-dependents     Also run packages that depend on the selected packages (default: true, use --no-include-dependents to disable)
  --watch                  Re-run packages when their files change
  --success-cache          Skip packages that passed before and have not changed since
  --success-cache-dir <path>  Set the success cache location (default: node_modules/.cache/backstage-cli)
  --concurrency <n>        Maximum number of packages to run at the same time (default: half the CPU count)
  --verbose                Stream the output of each package instead of a progress view
  -h, --help               display help for command
```

`--since`를 쓰면 바뀐 패키지와 이를 로컬에서 의존하는 패키지만 실행한다. 루트 `package.json`이나 타깃이 공유 입력으로 선언한 파일이 바뀌어도 선택한 패키지를 실행한다. 바뀐 것이 없으면 `No packages changed since <ref>`를 출력하고 성공으로 종료한다. 의존하는 패키지를 건너뛰려면 `--no-include-dependents`를 사용한다.

`--watch`를 쓰면 선택한 패키지를 실행한 뒤 모든 패키지의 파일을 감시하고, 영향을 받은 패키지와 이를 의존하는 패키지를 다시 실행한다. `--since`를 함께 주면 처음 실행에만 적용된다. 첫 실행을 포함해 실행 중에 생긴 변경은 다음 실행 대기열에 넣는다. `dist`, `coverage`, `.cache` 같은 출력 디렉터리와 Git이 무시하는 파일은 재실행을 일으키지 않는다. 세션 중 패키지가 하나라도 실패하면 중단할 때 종료 코드 1로 끝난다.

`backstage-cli repo run --help`를 실행하면 사용할 수 있는 모든 타깃을 볼 수 있다.

## package test

모든 알 수 없는 옵션을 Jest로 전달하며 테스트를 실행한다. 기본값은 감시 모드다. 테스트를 실행하는 동안 `process.env.NODE_ENV`는 `"test"`로 설정된다.

이 명령은 CLI에 포함된 기본 Jest 설정을 사용한다. 이 설정은 속도, 확장성, 모노레포 안에서의 동작이라는 비슷한 목표로 만들어졌다. `src`를 루트 디렉터리로 지정하고, 테스트 파일에 `.test.` 중위 표기를 요구하며, `src/setupTests.ts`를 테스트 설정 위치로 사용한다. 이 설정은 Yarn 워크스페이스 모노레포의 루트에서도 테스트를 실행할 수 있다. 패키지의 `test` 스크립트에 `backstage-cli test` 또는 `backstage-cli package test`가 있는 모든 패키지를 묶은 설정을 자동으로 만들어 준다.

```text
Usage: backstage-cli package test [options]

Run tests, forwarding args to Jest, defaulting to watch mode

Options:
  --backstage-cli-help    display help for command
```
