---
title: GitHub 모듈
description: Backstage 통합용 GitHub 앱을 만드는 CLI 명령.
---

GitHub 모듈(`@backstage/cli-module-github`)은 토큰 기반 GitHub 통합의 대안으로, 조직에 GitHub 앱을 만드는 명령을 제공한다.

## create-github-app

GitHub 조직에 GitHub 앱을 만든다. 토큰 기반 [GitHub 통합](../../integrations/github/locations.md)의 대안이다. [Backstage 인증용 GitHub 앱](../../integrations/github/github-apps.md)을 참고한다.

브라우저를 띄워 GitHub에서 앱을 만들고, 그 결과를 GitHub 통합 설정에서 참조할 수 있는 YAML 파일로 저장한다.

```text
Usage: backstage-cli create-github-app <github-org>
```
