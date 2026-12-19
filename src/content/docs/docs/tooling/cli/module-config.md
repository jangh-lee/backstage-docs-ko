---
title: 설정 모듈
description: Backstage 설정을 확인하고 검증하는 CLI 명령.
---

설정 모듈(`@backstage/cli-module-config`)은 Backstage 설정 스키마와 해석된 설정 값을
확인하고 출력하며 검증하는 명령을 제공한다.

## config\:docs

앱의 로컬 설정 스키마 참조 문서를 브라우저에서 연다. 사용할 수 있는 설정 값이 무엇이고
각각 어떤 역할을 하며 어디로 전달되는지 확인할 때 쓴다.

```text
Usage: backstage-cli config:docs [options]

Browse the configuration reference documentation

Options:
  --package <name>  Only include the schema that applies to the given package
  -h, --help        display help for command
```

## config\:print

정적 설정을 출력한다. 기본적으로 리포지터리 루트의 `app-config.yaml`을 읽고, 리포지터리의
모든 로컬 패키지에서 수집한 스키마를 사용한다.

예를 들어 `my-app` 패키지를 빌드할 때 특정 설정 값이 프론트엔드에 노출되는지 확인하려면
다음과 같이 실행한다.

```bash
yarn backstage-cli config:print --frontend --package my-app
```

```text
Usage: backstage-cli config:print [options]

Options:
  --package <name>   Only load config schema that applies to the given package
  --lax              Do not require environment variables to be set
  --frontend         Print only the frontend configuration
  --with-secrets     Include secrets in the printed configuration
  --format <format>  Format to print the configuration in, either json or yaml [yaml]
  --config <path>    Config files to load instead of app-config.yaml (default: [])
  -h, --help         display help for command
```

## config\:check

정적 설정이 올바르게 로드되고 스키마와 일치하는지 검증한다. 기본적으로 리포지터리 루트의
`app-config.yaml`을 읽고, 리포지터리의 모든 로컬 패키지에서 수집한 스키마를 사용한다.

```text
Usage: backstage-cli config:check [options]

Options:
  --package <name>  Only load config schema that applies to the given package
  --lax             Do not require environment variables to be set
  --frontend        Only validate the frontend configuration
  --deprecated      Output deprecated configuration settings
  --strict          Ensure that the provided config(s) has no errors and does not contain keys not in the schema.
  --config <path>   Config files to load instead of app-config.yaml (default: [])
  -h, --help        display help for command
```

## config\:schema

리포지터리의 모든 로컬 패키지에서 수집한 설정 스키마를 출력한다.

:::note
`yarn`으로 실행한 출력을 명령줄 파이프에서 사용한다면 yarn 옵션 `--silent`를 지정한다.
그러면 스키마가 아닌 출력이 파이프라인에 섞이지 않는다.
:::

```text
Usage: backstage-cli config:schema [options]

Print configuration schema

Options:
  --package <name>   Only output config schema that applies to the given package
  --format <format>  Format to print the schema in, either json or yaml [yaml]
  -h, --help         display help for command
```
