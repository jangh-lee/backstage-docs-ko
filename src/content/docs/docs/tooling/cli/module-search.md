---
title: Search 모듈
description: Backstage 콘텐츠를 검색하는 CLI 명령.
---

Search 모듈(`@backstage/cli-module-search`)은 `docs search "my service"`처럼 Backstage 콘텐츠 전반을 검색하는 의도 기반 명령을 제공한다.

## 사전 요구 사항

검색 명령을 사용하기 전에 [`auth login`](./module-auth.md#auth-login)으로 Backstage 인스턴스에 인증하고, [`actions sources add search`](./module-actions.md#actions-sources-add)로 `search` 플러그인 소스를 등록해야 한다.

모든 명령은 `--output human|json`을 지원하고, `--instance <name>`으로 인증한 특정 인스턴스를 지정할 수 있다. 알 수 없는 플래그는 거부한다.

사람이 읽는 출력에는 표시한 결과 수가 나오고, 더 있으면 이어서 볼 `--cursor` 값이 출력된다. JSON 출력은 한 페이지와 `nextPageCursor`를 담는다.

## search

모든 콘텐츠 유형(카탈로그 엔티티, TechDocs, 템플릿)을 대상으로 검색한다.

```text
Usage: backstage-cli search <term> [options]

Options:
  --type <type>           Document type (repeatable)
  --filter <key=value>    Query filter (repeatable)
  --limit <number>        Results per page
  --cursor <cursor>       Continue from the cursor of a previous page
  --output <format>       Output format: human (default), json
  --instance <name>       Instance name
```

`--type`이나 `--filter`를 반복해 더 추가할 수 있다.

### 예시

```bash
yarn backstage-cli search "deployment guide"
yarn backstage-cli search "auth" --type techdocs --type software-catalog
yarn backstage-cli search "service" --filter kind=Component --filter lifecycle=production
```

## docs search

TechDocs 콘텐츠만 검색한다.

```text
Usage: backstage-cli docs search <term> [options]

Options:
  --limit <number>        Results per page
  --cursor <cursor>       Continue from the cursor of a previous page
  --output <format>       Output format: human (default), json
  --instance <name>       Instance name
```

TechDocs 콘텐츠만 검색한다.

### 예시

```bash
yarn backstage-cli docs search "getting started"
```
