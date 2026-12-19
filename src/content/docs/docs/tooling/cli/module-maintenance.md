---
title: 유지보수 모듈
description: 리포지터리 유지보수와 사용 중단 추적을 위한 CLI 명령.
---

유지보수 모듈(`@backstage/cli-module-maintenance`)은 흔한 패키지 문제를 고치고 프로젝트 전체의 사용 중단(deprecated) 항목을 추적한다.

## repo fix

프로젝트의 패키지를 자동으로 고친다. 모든 패키지를 검사해 설정이 없거나 잘못된 경우처럼 흔한 문제에 자동 수정을 적용한다. 그중에는 사용 중단된 `@backstage/cli` 경로로 ESLint 설정 팩토리를 불러오는 `.eslintrc.js` 파일을 `@backstage/cli-module-eslint/config/factory`로 바꿔 쓰는 작업도 있다.

```text
Usage: backstage-cli repo fix [options]

Automatically fix packages in the project
```

## repo list-deprecations

프로젝트의 모든 패키지에서 발견한 사용 중단 항목을 나열한다. 출력을 활용해 사용 중단된 API 사용을 추적하고 마이그레이션 작업을 계획한다.

```text
Usage: backstage-cli repo list-deprecations [options]

List deprecations
```
