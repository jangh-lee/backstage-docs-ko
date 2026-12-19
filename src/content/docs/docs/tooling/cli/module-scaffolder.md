---
title: Scaffolder 모듈
description: 소프트웨어 템플릿을 나열하고 실행하는 CLI 명령.
---

Scaffolder 모듈(`@backstage/cli-module-scaffolder`)은 소프트웨어 템플릿을 다루는 의도 기반 명령을 제공한다. 반복 사용할 수 있는 `--value key=value`와 `--secret key=value` 입력을 지원한다.

## 사전 요구 사항

템플릿 명령을 사용하기 전에 [`auth login`](./module-auth.md#auth-login)으로 Backstage 인스턴스에 인증하고, [`actions sources add`](./module-actions.md#actions-sources-add)로 `catalog`와 `scaffolder` 플러그인 소스를 등록해야 한다.

모든 명령은 `--instance <name>`으로 인증한 특정 인스턴스를 지정할 수 있다. `template list`는 `--output human|json`을 지원하며, 나머지 명령은 항상 JSON을 출력한다. 알 수 없는 플래그는 거부한다.

## template list

사용 가능한 소프트웨어 템플릿을 나열한다.

```text
Usage: backstage-cli template list [options]

Options:
  --filter <key=value> Query predicate (repeatable)
  --limit <number>     Maximum results to return per page
  --cursor <cursor>    Continue from the cursor of a previous page
  --output <format>    Output format: human (default), json
  --instance <name>    Instance name
```

`Template` kind의 엔티티만 나열하므로 `kind` 필터를 쓰면 오류가 난다. 커서에 이미 필터가 들어 있으므로 `--cursor`는 `--filter`와 함께 쓸 수 없다. 사람이 읽는 출력에는 표시한 템플릿 수가 나오고, 더 있으면 이어서 볼 `--cursor` 값이 출력된다.

### 예시

```bash
yarn backstage-cli template list
yarn backstage-cli template list --filter metadata.tags=nodejs
```

## template execute

소프트웨어 템플릿을 실행한다.

```text
Usage: backstage-cli template execute <ref> [options]

Options:
  --namespace <ns>       Namespace to use when the reference has none
  --value <key=value>    Template input value (repeatable)
  --secret <key=value>   Template secret (repeatable)
  --instance <name>      Instance name
```

진행 상황을 추적할 `taskId`를 반환한다. 이미 네임스페이스가 있는 참조에 `--namespace`를 쓰면 오류가 난다. 입력값과 시크릿은 선택 사항이다. 입력을 여러 개 주려면 `--value` 또는 `--secret`을 반복한다.

### 예시

```bash
yarn backstage-cli template execute \
  template:default/springboot \
  --value name=my-app \
  --value owner=team-a
```

## template dry-run

소프트웨어 템플릿 파일 또는 표준 입력을 변경 없이 검증한다.

```text
Usage: backstage-cli template dry-run <file> [options]

Options:
  --value <key=value>    Template input value (repeatable)
  --instance <name>      Instance name
```

파일 자리에 `-`를 쓰면 표준 입력에서 읽는다. 결과는 JSON으로 출력하고, 템플릿이 올바른 YAML이 아니면 종료 코드 1로 끝난다.

### 예시

```bash
yarn backstage-cli template dry-run ./template.yaml --value name=my-app
cat template.yaml | yarn backstage-cli template dry-run - --value name=my-app
```
