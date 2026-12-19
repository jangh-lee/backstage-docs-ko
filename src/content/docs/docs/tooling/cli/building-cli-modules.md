---
title: 사용자 정의 CLI 모듈
description: Backstage CLI를 확장하는 사용자 정의 CLI 모듈을 만드는 가이드.
---

직접 CLI 모듈을 만들어 Backstage CLI에 사용자 정의 명령을 추가할 수 있다. CLI 모듈은
`@backstage/cli-node`의 `createCliModule` API로 명령을 하나 이상 등록하는 패키지다. 프로젝트의
의존성으로 설치하면 CLI가 자동으로 찾아서 로드한다.

## 새 모듈 스캐폴딩

모듈을 스캐폴딩하려면 내장 템플릿을 사용한다.

```bash
yarn new
```

대화형 메뉴에서 `cli-module` 템플릿을 선택한다. 그러면 샘플 명령, 독립 실행용 bin 스크립트, 필요한
모든 설정을 갖춘 올바른 구조의 새 패키지가 만들어진다.

## 모듈 구조

CLI 모듈 패키지는 다음과 같은 구조다.

```text
packages/cli-module-example/
  bin/
    backstage-cli-module-example    # Standalone bin script
  src/
    commands/
      example.ts                    # Command implementation
    index.ts                        # Module definition
  package.json
```

### package.json

`package.json`의 `backstage.role`은 `"cli-module"`이어야 한다. CLI는 의존성을 검색할 때 이 값으로
패키지가 모듈임을 식별한다.

```json title="package.json"
{
  "name": "@mycompany/cli-module-example",
  "version": "0.1.0",
  "main": "src/index.ts",
  "types": "src/index.ts",
  "publishConfig": {
    "access": "public",
    "main": "dist/index.cjs.js",
    "types": "dist/index.d.ts"
  },
  "backstage": {
    "role": "cli-module"
  },
  "bin": "bin/backstage-cli-module-example",
  "files": ["dist", "bin"],
  "dependencies": {
    "@backstage/cli-common": "...",
    "@backstage/cli-node": "...",
    "cleye": "..."
  },
  "devDependencies": {
    "@backstage/cli": "..."
  }
}
```

### 모듈 정의

모듈 진입점은 `createCliModule`로 명령을 등록한다.

```ts title="src/index.ts"
import { createCliModule } from '@backstage/cli-node';
import packageJson from '../package.json';

export default createCliModule({
  packageJson,
  init: async reg => {
    reg.addCommand({
      path: ['example'],
      description: 'An example command',
      execute: { loader: () => import('./commands/example') },
    });
  },
});
```

## `createCliModule` API

`createCliModule` 함수는 두 필드를 가진 옵션 객체를 받는다.

- **`packageJson`** — 최소한 `name` 필드가 있는 객체이며, 보통 가져온 `package.json`을 쓴다. 이 이름은
  명령이 충돌할 때 오류 메시지에 사용된다.
- **`init`** — 레지스트리 객체를 받는 비동기 콜백이다. 레지스트리의 `addCommand` 메서드로 명령을
  등록하고, `addPackageCommand`로 `package` 아래에 명령을 등록한다.

`init` 콜백은 명령을 실행할 때가 아니라 모듈을 로드할 때 실행된다. 가볍게 유지하고, 무거운 의존성이
있는 명령에는 지연 로더 패턴을 쓴다.

## 명령 정의

각 명령은 `reg.addCommand`에 전달하는 `CliCommand` 객체로 정의한다.

```ts
reg.addCommand({
  path: ['my-tool', 'run'],
  description: 'Run the tool',
  execute: async ({ args, info }) => {
    // 명령 구현
  },
});
```

### 명령 경로

`path` 배열은 명령을 호출하는 방식을 정의한다. 각 요소가 명령 계층의 한 단계가 된다.

- `['info']`는 `backstage-cli info`를 등록한다
- `['repo', 'test']`는 `backstage-cli repo test`를 등록한다
- `['actions', 'sources', 'add']`는 `backstage-cli actions sources add`를 등록한다

경로 중간의 노드는 자동으로 만들어지며 도움말 출력에 명령 그룹으로 표시된다.

### 설명

도움말 출력에서 명령 이름 옆에 표시되는 짧은 문자열이다.

### 사용 중단 플래그와 실험적 기능 플래그

명령에 `deprecated: true`나 `experimental: true`를 지정할 수 있다. 이런 명령은 `--help` 출력에서
숨겨지지만 계속 사용할 수 있다.

### 실행 함수

`execute` 필드는 두 가지 패턴을 지원한다.

**직접 실행** — 인라인 비동기 함수:

```ts
reg.addCommand({
  path: ['greet'],
  description: 'Print a greeting',
  execute: async ({ args, info }) => {
    console.log('Hello!');
  },
});
```

**지연 로딩** — 명령 구현을 동적으로 가져오는 로더. 명령을 실제로 호출할 때까지 무거운 의존성을
로드하지 않으므로 권장하는 패턴이다.

```ts
reg.addCommand({
  path: ['greet'],
  description: 'Print a greeting',
  execute: { loader: () => import('./commands/greet') },
});
```

지연 로더 패턴을 쓸 때는 명령 파일이 실행 함수를 기본 내보내기(default export)로 내보내야 한다.

```ts title="src/commands/greet.ts"
import type { CliCommandContext } from '@backstage/cli-node';

export default async ({ args, info }: CliCommandContext) => {
  console.log('Hello!');
};
```

### 패키지 명령 전환

`addPackageCommand`로 `package` 아래에 명령을 등록한다. `path` 옵션은 `package`를 기준으로 한 상대
경로이므로 `['lint']`는 `package lint`를 등록한다. 패키지 명령은 패키지 디렉터리와 그 `package.json`을
받는 조건인 `if`를 지정할 수 있다. 이를 이용해 여러 모듈이 `package lint` 같은 같은 명령을 제공하고,
패키지마다 알맞은 것이 실행되게 할 수 있다.

```ts
reg.addPackageCommand({
  path: ['lint'],
  description: 'Lint the package with oxlint',
  if: ({ packageJson }) => 'oxlint' in (packageJson.devDependencies ?? {}),
  execute: { loader: () => import('./commands/lint') },
});
```

조건은 현재 작업 디렉터리의 패키지를 대상으로 평가한다. 여러 모듈이 같은 경로를 등록하면 다음 규칙이
적용된다.

- 그중 `if`를 생략할 수 있는 것은 최대 하나다. 그 명령이 폴백(fallback)이며, `if`가 없는 명령이 둘
  이상이면 충돌로 보고한다.
- 활성화된 명령이 정확히 하나면 그 명령을 실행한다.
- 활성화된 명령이 둘 이상이면 CLI가 실패하고 해당 모듈을 나열한다.
- 활성화된 명령이 없으면 폴백을 실행한다. 폴백이 없으면 CLI가 패키지와 후보 모듈을 밝히는 오류로
  실패한다.

단독으로 설치했고 `if`를 지정한 모듈은 기본 모듈 모음에서 같은 명령을 대체하지 않는다. 기본 명령은
폴백으로 계속 사용할 수 있다. `addCommand`에 전달하는 것처럼 `package` 밖의 명령에 `if`를 지정하면
오류가 난다.

### 실행 타깃

`reg.addPackageCommand`로 등록한 명령에 `repoRun`을 지정하면 그 명령이 `backstage-cli repo run`의
타깃이 된다. 타깃은 워크스페이스의 각 패키지의 `package` 명령을 패키지마다 별도 프로세스로
실행한다.

```ts
reg.addPackageCommand({
  path: ['test'],
  description: 'Run the tests of the package',
  execute: { loader: () => import('./commands/test') },
  repoRun: {
    description: 'Run the tests of each package',
    packageArgs: ['--no-watch'],
  },
});
```

`repoRun`이 있는 명령이 하나 이상이면 CLI가 `repo run`을 등록한다. 이 명령은 실험적 기능이며 도움말
출력에서 숨겨진다. 타깃 이름은 명령 경로의 마지막 구간을 따르므로 `backstage-cli repo run test`는
위 타깃을 실행하고, `backstage-cli repo run --help`는 모든 타깃을 나열한다. `description`의 기본값은
명령의 설명이다.

대체 린트 엔진처럼 여러 모듈이 같은 명령의 서로 다른 구현을 제공한다면, 전용 모듈에서 `addRunTarget`으로
타깃을 한 번만 등록하고 명령 등록에서는 `repoRun`을 뺀다. 그러면 어떤 구현도 타깃 정의의 사본을 동기화할
필요가 없다. 플래그는 각 패키지에서 활성화된 패키지 명령 변형으로 전달된다.

```ts
reg.addRunTarget({
  name: 'lint',
  description: 'Lint all packages that lint with backstage-cli',
  packageCommand: ['package', 'lint'],
  flags: {
    fix: {
      type: Boolean,
      description: 'Attempt to automatically fix violations',
    },
  },
});
```

`package.json`에서 경로의 마지막 구간 이름(예: `package test`라면 `test`)으로 된 스크립트가
`backstage-cli package <path>`로 시작하면 그 패키지가 포함된다. 스크립트의 나머지 인자와
`NODE_OPTIONS=--experimental-vm-modules` 같은 환경 변수 할당은 패키지 명령으로 전달된다.
`packageArgs`의 인자는 항상 뒤에 붙는다.

모듈마다 전환되는 변형처럼 같은 명령 경로를 여러 번 등록하면 하나의 타깃을 공유한다. 조건부 변형은
`if` 조건이 패키지마다 변형을 선택하므로 서로 다른 설정을 쓸 수 있다. 조건 없는 등록이 여러 개라면
`packageArgs`, `workerArgs`, `workerFlags`, `sharedFiles`가 일치해야 한다. 함수는 값으로 비교할 수
없으므로 `workerArgs`에는 같은 함수 참조를 쓴다.

타깃은 모든 변형의 플래그를 받는다. 선택된 변형이 선언하지 않은 플래그는 패키지 명령으로 전달되지
않는다. 설명은 `if`가 없는 변형에서 가져오고, 없으면 첫 번째 변형에서 가져온다. 두 변형이 같은 플래그를
서로 다른 타입으로 선언하면 CLI가 실패한다.

타깃은 자체 플래그를 선언할 수 있다. 이 플래그는 `repo run <name>`이 받아 `packageArgs` 뒤에 붙여
패키지 명령으로 전달한다.

```ts
reg.addPackageCommand({
  path: ['build'],
  description: 'Build the package with Vite',
  execute: { loader: () => import('./commands/build') },
  repoRun: {
    flags: {
      mode: { type: String, description: 'The build mode to use' },
      maxWarnings: { type: Number },
      fix: { type: Boolean },
      tag: { type: [String] },
    },
  },
});
```

`repo run build --mode production --max-warnings 0 --fix --tag a --tag b`를 실행하면 각 패키지를
이 인자로 빌드한다. 명령줄에서 플래그는 케밥 케이스(kebab-case)이므로 `maxWarnings`는
`--max-warnings`로 전달된다. 불리언 플래그는 `--no-fix`처럼 `--no-`로 부정할 수 있고, 배열 플래그는
반복해서 지정할 수 있다. 플래그 이름 `since`, `package`, `include-dependents`, `concurrency`,
`verbose`, `success-cache`, `success-cache-dir`, `watch`는 예약되어 있으며, 타깃이 이 중 하나를
선언하면 등록이 실패한다.

`workerArgs` 옵션은 CPU 예산을 패키지와, 각 패키지 명령이 시작하는 워커 사이에 나눈다. 여러 패키지를
동시에 실행할 때 머신이 과부하되는 것을 막는다. 이 옵션은 주어진 워커 수에 대한 인자를 반환하는
함수이며, 워커 수는 CPU 수를 동시에 실행하는 패키지 수로 나눈 값이고 최소 1이다. 스크립트나 선언된
플래그가 이미 같은 플래그를 전달하는 패키지에는 이 인자를 추가하지 않는다.

```ts
reg.addPackageCommand({
  path: ['test'],
  description: 'Run the tests of the package',
  execute: { loader: () => import('./commands/test') },
  repoRun: {
    workerArgs: workers => [`--maxWorkers=${workers}`],
  },
});
```

다른 플래그도 워커 수를 지정한다면 `workerFlags`에 나열해 같은 방식으로 처리되게 한다. Jest라면
`['-i', '--runInBand', '-w']`다.

패키지 밖의 공유 파일을 명령이 읽는다면(예: 루트 설정에서 참조하는 setup 파일) `sharedFiles`에
나열한다. 경로는 리포지터리 루트를 기준으로 해석한다. 이 파일들은 모든 패키지의 `--success-cache`
키에 포함되며, `--watch` 모드에서 이 파일을 수정하면 모든 패키지를 다시 실행한다.

명령이 상속받은 환경 변수에 의존하는데 그 변수가 변동이 잦다는 이유로 보통 성공 캐시에서 제외된다면,
그 이름을 `env`에 나열한다. 그러면 캐시에 그 값이 포함된다. 스크립트의 환경 변수 할당은 항상
포함된다. 설정된 성공 캐시 디렉터리의 캐시 파일은 watch 재실행과 패키지 캐시 입력에서 제외한다.

Ctrl+C를 누르면 새 작업 예약을 멈추고 실행 중인 패키지 명령의 프로세스 그룹을 종료한다. 세션 중
실패한 패키지가 있으면 종료 코드 1로 끝나고, 없으면 관례적인 시그널 종료 코드로 끝난다. Windows에는
프로세스 그룹이 없으므로 패키지 명령이 만든 손자 프로세스는 함께 종료되지 않는다.

선택한 패키지의 로컬 의존 패키지도 함께 실행하며, `--no-include-dependents`로 끌 수 있다. 이 명령은
`--since <ref>`, `--watch`, `--concurrency <n>`(기본값은 CPU 수의 절반 또는
`BACKSTAGE_CLI_CONCURRENCY`), `--verbose`, `-p, --package <selector>`도 지원하며, `--success-cache`와
`--success-cache-dir`로 이전에 통과했고 이후 바뀌지 않은 패키지를 건너뛴다. 터미널에서는 진행 상황
화면을 보여 주고, 터미널이 아니면 끝난 패키지마다 한 줄씩 출력한다. 실패한 패키지의 출력은 그대로
출력하고, `--verbose`는 모든 패키지의 출력을 스트리밍한다.

위치 인자와 `--package` 값으로 패키지를 선택한다. 선택자는 패키지 이름, 스코프를 포함하거나 제외한
이름의 글롭, 또는 현재 디렉터리 기준 패키지 디렉터리다. 선택한 패키지에는 `--no-include-dependents`를
지정하지 않는 한 로컬 의존 패키지도 포함되며, `--since`와 함께 쓰면 결과는 교집합이다. 타깃에서 어떤
패키지와도 일치하지 않는 선택자는 오류다. 이 명령은 `--`와 타깃이 선언하지 않은 옵션을 거부한다.
선언된 플래그는 패키지 명령으로 전달한다.

## 명령 컨텍스트

실행 함수는 두 필드가 있는 `CliCommandContext`를 받는다.

- **`args`** — 명령 경로를 해석하고 남은 명령줄 인자의 배열이다. 예를 들어 사용자가
  `backstage-cli greet --name World`를 실행하면 `args` 배열은 `['--name', 'World']`가 된다.
- **`info`** — `usage`(도움말에 표시되는 전체 명령 경로, 예: `"backstage-cli greet"`)와
  `name`(명령 이름, 예: `"greet"`)이 든 객체다.

## 플래그 파싱

명령은 보통 [`cleye`](https://github.com/privatenumber/cleye)로 `args` 배열에서 플래그를 파싱한다.
모든 내장 CLI 모듈이 같은 라이브러리를 쓴다.

```ts title="src/commands/greet.ts"
import { cli } from 'cleye';
import type { CliCommandContext } from '@backstage/cli-node';

export default async ({ args, info }: CliCommandContext) => {
  const { flags } = cli(
    {
      name: info.usage,
      flags: {
        name: {
          type: String,
          description: 'Name to greet',
          default: 'World',
        },
        loud: {
          type: Boolean,
          description: 'Shout the greeting',
        },
      },
    },
    undefined,
    args,
  );

  const greeting = `Hello, ${flags.name}!`;
  console.log(flags.loud ? greeting.toUpperCase() : greeting);
};
```

## 독립 실행

각 CLI 모듈은 전체 `@backstage/cli` 없이 독립 프로그램으로도 실행할 수 있다. 모듈을 따로 배포할 때
유용하다. 스캐폴딩된 템플릿에는 이를 수행하는 bin 스크립트가 들어 있다.

```js title="bin/backstage-cli-module-example"
#!/usr/bin/env node
const path = require('node:path');

/* eslint-disable-next-line no-restricted-syntax */
const isLocal = require('node:fs').existsSync(
  path.resolve(__dirname, '../src'),
);

if (isLocal) {
  require('@backstage/cli-node/config/nodeTransform.cjs');
}

const { runCli } = require('@backstage/cli-node');
const cliModule = require(isLocal ? '../src/index' : '..').default;
const pkg = require('../package.json');
runCli({ modules: [cliModule], name: pkg.name, version: pkg.version });
```

`isLocal` 검사는 bin 스크립트 옆에 `src/` 디렉터리가 있는지 확인한다. 개발 중 소스에서 실행하면
TypeScript 파일을 바로 로드할 수 있도록 Node.js 변환기를 등록한다. 발행된 패키지에서 실행하면 컴파일된
출력을 로드한다.

## 모듈 설치

모듈을 발행했거나 워크스페이스 패키지로 사용할 수 있으면 프로젝트 루트 `package.json`에 의존성으로
추가한다.

```json title="package.json"
{
  "devDependencies": {
    "@backstage/cli": "...",
    "@mycompany/cli-module-example": "..."
  }
}
```

CLI는 다음 실행 때 모듈을 자동으로 찾는다. 사용자 정의 명령은 `--help` 출력에 기본 명령과 함께
표시된다.

모듈이 `@backstage/cli-defaults`의 기본 모듈과 충돌하는 명령 경로를 등록하면 내 모듈이 우선하고
충돌하는 기본 모듈은 조용히 건너뛴다. 충돌 해결에 대한 자세한 내용은 [CLI 모듈](./05-modules.md)을
참고한다.
