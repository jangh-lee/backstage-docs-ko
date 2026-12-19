---
title: 카탈로그 모듈
description: Backstage 소프트웨어 카탈로그를 조회하고 관리하는 CLI 명령.
---

카탈로그 모듈(`@backstage/cli-module-catalog`)은 `catalog list --kind Component`처럼
Backstage 소프트웨어 카탈로그를 다루는 의도 기반 명령을 제공한다.

## 사전 요건

카탈로그 명령을 사용하기 전에 [`auth login`](./module-auth.md#auth-login)으로 Backstage
인스턴스에 인증하고, [`actions sources add catalog`](./module-actions.md#actions-sources-add)로
`catalog` 플러그인 소스를 등록해야 한다.

모든 명령은 `--instance <name>`으로 인증된 특정 인스턴스를 지정할 수 있다.
`catalog list`는 `--output human|json`을 지원하고, 나머지 명령은 항상 JSON을 출력한다.
알 수 없는 플래그는 거부된다.

## catalog list

카탈로그 엔티티를 나열한다. 필터는 선택 사항이다.

```text
Usage: backstage-cli catalog list [options]

Options:
  --kind <kind>        Entity kind (Component, API, System, etc.)
  --type <type>        Entity type (service, website, library, etc.)
  --filter <key=value> Query predicate (repeatable)
  --limit <number>     Maximum results to return per page
  --cursor <cursor>    Continue from the cursor of a previous page
  --fields <list>      Comma-separated fields
  --output <format>    Output format: human (default), json
  --instance <name>    Instance name
```

`--kind`와 `--type` 플래그는 쿼리 조건으로 자동 변환된다. 조건을 더하려면 `--filter`를
반복해서 지정한다. `--kind`나 `--type`과 같은 키로 `--filter`를 쓰면 오류가 난다.
커서에 이미 쿼리가 담겨 있으므로 `--cursor`는 `--kind`, `--type`, `--filter`와 함께 쓸 수 없다.
이후 페이지에서도 같은 필드 선택을 유지하려면 `--cursor`와 함께 `--fields`를 지정한다.

사람이 읽는 출력은 표시한 엔티티 수를 보여 주고, 더 있으면 이어서 조회할 `--cursor` 값을 출력한다.
JSON 출력은 한 페이지와 `nextPageCursor`를 담는다.

### 예시

```bash
# 모든 Component 나열
yarn backstage-cli catalog list --kind Component

# service 유형의 Component만 나열
yarn backstage-cli catalog list --kind Component --type service

# API 나열
yarn backstage-cli catalog list --kind API

# 고급 쿼리
yarn backstage-cli catalog list --filter kind=Component --filter spec.lifecycle=production

# 사람이 읽는 표에 표시할 필드 선택
yarn backstage-cli catalog list --fields metadata.name,metadata.description
```

## catalog get

참조로 카탈로그 엔티티 하나를 가져온다. 참조는 `[kind:][namespace/]name` 형식이다.
짧은 참조가 여러 엔티티와 일치하면 `--kind`나 `--namespace`로 구분한다.

```text
Usage: backstage-cli catalog get <ref> [options]

Options:
  --kind <kind>          Kind to use when the reference has none
  --namespace <ns>       Namespace to use when the reference has none
  --instance <name>      Instance name
```

이미 해당 부분을 포함한 참조와 `--kind` 또는 `--namespace`를 함께 쓰면 오류가 난다.

### 예시

```bash
yarn backstage-cli catalog get component:default/my-service
yarn backstage-cli catalog get my-service --kind Component
```

## catalog validate

YAML 파일이나 표준 입력의 엔티티를 카탈로그 스키마로 검증한다. `---`로 구분한 여러 YAML 문서가 든 파일도 지원한다.

```text
Usage: backstage-cli catalog validate <file> [options]

Options:
  --location <url>     Location to validate
  --instance <name>    Instance name
```

표준 입력에서 읽으려면 파일 자리에 `-`를 쓴다. 결과는 엔티티마다 하나씩, 문서 순서대로 JSON 배열로 출력한다. 각 결과에는 `isValid`, `isValidYaml`, `errors` 필드가 있고, 유효한 결과에는 `entity`도 포함된다. `isValidYaml`은 YAML 구문 오류일 때만 `false`다. 유효하지 않은 엔티티가 하나라도 있으면 종료 코드 1로 끝나고, 입력에 엔티티가 없으면 오류를 보고한다. 연결과 인증 문제는 오류로 보고한다.

### 예시

```bash
yarn backstage-cli catalog validate ./catalog-info.yaml
cat catalog-info.yaml | yarn backstage-cli catalog validate -
```

## catalog register

로케이션 URL로 카탈로그 엔티티를 등록한다.

```text
Usage: backstage-cli catalog register <url> [options]

Options:
  --instance <name>      Instance name
```

### 예시

```bash
yarn backstage-cli catalog register https://github.com/org/repo/blob/main/catalog-info.yaml
```

## catalog unregister

로케이션으로 카탈로그 엔티티 등록을 해제한다.

```text
Usage: backstage-cli catalog unregister [options]

Options:
  --location-id <id>     Location ID to unregister
  --location-url <url>   Location URL to unregister
  --instance <name>      Instance name
```

`--location-id`와 `--location-url` 중 정확히 하나만 지정한다.
