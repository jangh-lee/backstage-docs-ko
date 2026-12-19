---
title: New 모듈
description: 새 플러그인과 패키지를 스캐폴딩하는 CLI 명령.
---

New 모듈(`@backstage/cli-module-new`)은 Backstage 프로젝트에서 새 플러그인, 패키지 등 구성 요소를 스캐폴딩하는 명령을 제공한다.

## new

`new` 명령은 앱에 새로운 것을 만드는 대화형 가이드를 연다. 옵션을 전달하지 않으면 전체 과정이 대화형으로 진행된다. 다만 `--select` 플래그로 만들 대상을 미리 선택하고 `--option`으로 옵션을 줄 수도 있다. 예를 들면 다음과 같다.

```bash
yarn backstage-cli new --select frontend-plugin --option pluginId=foo
```

이 명령은 보통 루트 `package.json`에 스크립트로 추가해 `yarn new`로 실행한다. 예를 들어 다음과 같이 설정할 수 있다.

```json
{
  "scripts": {
    "new": "backstage-cli new"
  }
}
```

`new` 명령에는 기본 플러그인/패키지 모음이 포함되어 있다. 이 목록을 사용자 정의하거나 직접 CLI 템플릿을 만들 수도 있다. 자세한 내용은 [CLI 템플릿](./04-templates.md)을 참고한다.

```text
Usage: backstage-cli new

Options:
  -h, --help               display help for command
```
