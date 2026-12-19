---
title: Info 모듈
description: 환경과 의존성 정보를 보여 주는 CLI 명령.
---

Info 모듈(`@backstage/cli-module-info`)은 Backstage 설정에 관한 디버그 정보를 출력하는 명령을 제공한다. 이슈를 열거나 문제를 해결할 때 유용하다.

## info

이슈를 열 때 유용한 디버그 정보를 출력한다. 시스템 정보, Node.js와 npm 버전, CLI 버전과 유형(Backstage 리포지터리 안인지, 생성한 앱인지), 모든 `@backstage/*` 패키지 의존성 버전, `package.json`에 `backstage` 필드가 있는 패키지를 출력한다.

이 명령은 (npm에서 받아) 설치한 패키지와 로컬 워크스페이스 패키지를 구분한다. 덕분에 Backstage 설정을 파악하기 쉽다.

```text
Usage: backstage-cli info [options]

Options:
  --include <patterns...>  Glob patterns for additional packages to include
                           (e.g., @mycompany/backstage-*)
  --format <text|json>     Output format (default: text)
  -h, --help               display help for command
```

### 예시

콘솔에 디버그 정보를 출력한다.

```bash
yarn backstage-cli info
```

glob 패턴에 맞는 패키지를 추가로 포함한다.

```bash
yarn backstage-cli info --include "@mycompany/*"
```

JSON으로 출력한다.

```bash
yarn backstage-cli info --format json
```

추가 처리를 위해 JSON을 파일로 내보낸다.

```bash
yarn backstage-cli info --format json > backstage-info.json
```

옵션을 조합해 사용자 정의 패키지를 포함하고 JSON으로 내보낸다.

```bash
yarn backstage-cli info --include "@mycompany/backstage-*" --include "@internal/*" --format json > debug-info.json
```

### JSON 출력 형식

`--format json`을 사용하면 출력 구조는 다음과 같다.

```json
{
  "system": {
    "os": "Darwin 23.0.0 - darwin/arm64",
    "node": "v18.17.0",
    "yarn": "3.6.0",
    "cli": { "version": "0.27.0", "local": false },
    "backstage": "1.20.0"
  },
  "dependencies": {
    "@backstage/core-plugin-api": "1.8.0",
    "@backstage/plugin-catalog": "1.15.0"
  },
  "local": {
    "@mycompany/backstage-plugin-custom": "0.1.0"
  }
}
```
