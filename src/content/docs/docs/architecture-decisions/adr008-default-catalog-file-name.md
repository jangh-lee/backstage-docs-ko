---
title: "ADR008: 기본 카탈로그 파일 이름"
slug: docs/architecture-decisions/adrs-adr008
description: 기본 카탈로그 파일 이름에 관한 아키텍처 결정 기록(ADR) 로그
---

## 배경

카탈로그 파일 형식의 스펙은 [ADR002](./adr002-default-catalog-file-format.md)에
잘 설명되어 있지만, 카탈로그 파일의 이름에 관한 안내는 없었다.

[Issue 1822](https://github.com/backstage/backstage/pull/1822#pullrequestreview-461253670)에서
논의한 끝에 다음과 같이 결정했다.

## 이름

카탈로그 파일의 이름은 다음과 같이 짓는 것이 좋다.

```shell
catalog-info.yaml
```

이 이름은 기본값이며 **필수 사항이 아니다**. 카탈로그 파일은 이름과 관계없이
Backstage에서 동작한다.
