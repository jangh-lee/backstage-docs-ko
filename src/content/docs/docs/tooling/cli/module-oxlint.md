---
title: Oxlint 모듈
description: Backstage 패키지를 위한 Oxlint 기반 린트.
---

Oxlint 모듈(`@backstage/cli-module-oxlint`)은 ESLint에서 벗어나려는 프로젝트를 위해 Oxlint 기반 `package lint`를 제공한다. 이 모듈은 Node.js ^24.15 또는 ^26.13이 필요하다. 린트 설정에 관한 자세한 내용은 빌드 시스템 문서의 [Oxlint](./02-build-system.md#oxlint-experimental) 절과 패키지 README를 참고한다.

모듈을 설치해도 패키지가 직접 선택하기 전에는 린트 방식이 바뀌지 않는다. 패키지 디렉터리에서 위쪽으로 찾아 올라가다가 `.oxlintrc.js` 같은 Oxlint 설정 파일을 발견한 패키지는 Oxlint로 린트한다. 설정 파일이 없는 패키지는 기본 제공 ESLint로 린트하므로 기존 프로젝트는 그대로 동작한다. 설정 파일 탐색은 리포지터리 루트에서 멈추므로, 리포지터리 수준에 `.oxlintrc.js`를 두면 모든 패키지가 Oxlint로 린트한다는 점에 유의한다.

## package lint

Oxlint로 패키지를 린트한다.

```text
Usage: backstage-cli package lint [directories...]

Options:
  --fix                    Attempt to automatically fix violations
  --max-warnings <number>  Fail if more than this number of warnings are reported. -1 allows warnings.
```

Oxlint는 자체 기본 리포트를 출력하며, 결과를 리포지터리 전체 리포트로 합치지 않는다. 모든 패키지를 각자의 프로세스에서 린트하려면 `repo run lint`를 사용한다.

리포지터리 전체에서 `repo run lint`는 패키지마다 `package lint`를 별도 프로세스로 실행하므로, 각 패키지는 자체 설정이 선택한 엔진을 쓴다. 이 모듈은 기본 제공 ESLint 린트와 같은 `repo run lint` 타깃에 `package lint`를 등록한다. [repo run lint](./module-lint.md#repo-run-lint)를 참고한다.

이 모듈은 마이그레이션을 돕기 위해 소스 주석의 `eslint-disable` 지시문을 인식한다. Backstage 규칙은 `@backstage/eslint-plugin`을 Oxlint JavaScript 플러그인으로 불러와 쓰므로 ESLint 자체는 로드하지 않는다. JavaScript 플러그인 호스트는 알파 단계다. 양쪽이 안정될 때까지 규칙 동작이 ESLint와 달라질 수 있다.

팩토리의 기본 `backstage` 프리셋은 Backstage CLI에 포함된 ESLint 팩토리와 같은 규칙을 적용한다. 그래서 엔진을 바꾸는 패키지도 같은 수준으로 검사받는다. `strict` 프리셋은 여기에서 더 나아간다. Backstage 모노레포가 이미 따르거나 실제 버그를 막아 주는 Oxlint 규칙을 거의 모두 켠다. TSDoc과 API 리포트의 형식을 유지하는 `jsdoc` 태그 점검도 켜고, `oxlint-tsgolint`를 통한 타입 인식 검사도 한다. ESLint 팩토리와 알려진 차이는 패키지 README에 나열되어 있다.
