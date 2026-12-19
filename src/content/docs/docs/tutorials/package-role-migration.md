---
title: 패키지 역할 마이그레이션
description: 패키지가 새 역할 유틸리티를 사용하도록 마이그레이션하는 방법을 안내하는 가이드
---

Backstage CLI는 패키지 역할(package role)이라는 개념을 도입했다. 더 강력한 도구와 최적화를 가능하게 하고 패키지 설정을 간결하게 만들기 위해서다. 이 변경의 배경과 자세한 내용은 [원본 RFC](https://github.com/backstage/backstage/issues/8729)와 이 페이지의 [FAQ](#faq)에서 볼 수 있다.

패키지 역할은 각 패키지의 `package.json`에 있는 잘 알려진 `"backstage"."role"` 필드로 구현된다. 지금까지 정의된 역할은 몇 가지이며, [미리 정의된 역할 집합](../tooling/cli/02-build-system.md#package-roles) 밖의 값은 쓸 수 없다.

모든 패키지에 역할이 있으면 Backstage CLI가 각 패키지를 어떻게 다룰지 자동으로 판단한다. 예를 들어 여러 빌드 명령이 하나로 통합되었고, 이 명령은 각 역할에 맞게 빌드하는 방법을 안다. 테스트와 린트 설정도 역할에 따라 자동으로 선택된다. CLI에는 `repo` 명령이라는 새 범주도 추가되어, 모든 패키지를 한 번에 대상으로 작업할 수 있다.

패키지 역할은 Backstage 메인 리포지터리에서 한동안 사용되어 왔다. 이제 모든 Backstage 프로젝트를 패키지 역할을 사용하도록 마이그레이션하기를 권장한다.

## 마이그레이션

마이그레이션이 최대한 매끄럽게 진행되도록 `@backstage/cli`는 여러 마이그레이션 유틸리티를 제공한다. 대부분의 프로젝트에서는 이 유틸리티와 약간의 수동 검토, 선택 단계만 거치면 패키지 역할로 마이그레이션할 수 있다.

마이그레이션을 시작하기 전에 `@backstage/cli`를 최신 버전으로 업데이트했는지 확인한다.

### 요약, 1~4단계

시간이 없을 때를 위해 아래 모든 단계를 짧게 줄인 버전이다.

다음 명령을 실행한다.

```sh
yarn backstage-cli migrate package-roles
yarn backstage-cli migrate package-scripts
yarn backstage-cli migrate package-lint-configs
```

`yarn backstage-cli repo` 아래의 새 명령을 살펴보고, 가능한 곳에서는 이 명령으로 바꾼다. 대체하는 `lerna` 명령보다 훨씬 빠른 경우가 많다.

### 1단계 - 패키지 역할 추가

첫 단계는 각 패키지에 `"backstage"."role"` 필드를 추가하는 것이다. 직접 추가해도 되지만, 다음 명령은 프로젝트의 각 패키지 역할을 자동으로 감지하려고 시도한다.

```sh
yarn backstage-cli migrate package-roles
```

자동 감지가 완벽하지는 않으므로 각 패키지에 할당된 역할을 직접 검토하기를 권장한다.
[패키지 역할 정의](../tooling/cli/02-build-system.md#package-roles)를 참고할 수 있다.

### 2단계 - 패키지 스크립트 마이그레이션

패키지 역할로 마이그레이션하면 CLI에 `package`라는 새 명령 범주도 생긴다.
`package` 범주의 각 명령은 `package.json`의 `"scripts"` 항목에 그대로 대응하도록 설계되었다. 이 명령은 `build`, `app:build`, `lint`, `test` 같은 기존 명령을 대체한다. 다음과 같은 모양이다.

```json
{
  "scripts": {
    "start": "backstage-cli package start",
    "build": "backstage-cli package build",
    "lint": "backstage-cli package lint",
    ...
  }
}
```

패키지 역할마다 권장하는 스크립트 집합이 정해져 있다. 이 스크립트를 쓰면 CLI의 다른 부분에서 최적화가 가능하므로 사용을 강력히 권장한다. 다음 명령을 실행하면 이 스크립트를 모두 사용하도록 마이그레이션할 수 있다.

```sh
yarn backstage-cli migrate package-scripts
```

마이그레이션 명령은 기존 스크립트에 전달하던 플래그도 그대로 가져온다.

결국 이 스크립트 구성을 그대로 쓰고 싶지 않더라도 `package` 명령으로 마이그레이션하기를 권장한다. 최상위 명령은 사용 중단(deprecated)된 뒤 제거될 예정이기 때문이다. 패키지 역할도 쓰고 싶지 않다면 일부 package 명령에 역할을 명시해서 전달할 수 있다. 예를 들면 `yarn backstage-cli package build --role web-library`다.

### 3단계 - 패키지 ESLint 설정 마이그레이션

패키지 역할로 옮기면서 단순해진 영역이 ESLint 설정이다. 이전에는 각 패키지가 원하는 설정을 직접 골라야 했고 잘못 고르는 경우도 있었다. 이제는 패키지 역할을 활용하는 공유 설정 팩토리를 쓴다. 새 설정 방식은 [빌드 시스템 문서](../tooling/cli/02-build-system.md#linting)에서 자세히 볼 수 있다.

프로젝트의 모든 패키지의 ESLint 설정을 마이그레이션하려면 다음 명령을 실행한다.

```sh
yarn backstage-cli migrate package-lint-configs
```

이 명령은 `@backstage/cli`의 기존 설정을 확장하는 모든 `.eslintrc.js`를 마이그레이션하고, 추가로 둔 설정도 그대로 가져온다.

### 4단계 - `backstage-cli repo` 사용

Backstage CLI에는 최근 모노레포 전체를 한 번에 다루는 명령을 모아 둔 `repo` 명령 범주가 새로 생겼다. 패키지를 역할을 쓰도록 마이그레이션하고 나면 매우 효과적인 최적화가 가능해져서 이 명령이 특히 잘 동작한다. 이 명령은 `yarn`을 거쳐 패키지 스크립트를 호출하는 오버헤드를 피하고 여러 패키지를 한 번에 처리할 수 있으므로, 보통 `lerna` 같은 도구보다 훨씬 빠르다. `repo` 명령은 [CLI 명령 문서](../tooling/cli/module-build.md#repo-build)에서 자세히 볼 수 있다.

이 마이그레이션 단계를 수행하는 방법은 개발 환경과 CI/CD 구성에 따라 달라지므로 앞선 단계만큼 명확하게 정해져 있지 않다. 루트 `package.json`과 CI/CD 구성에서 다음 패턴을 찾아 바꾼다.

- 리포지터리 전체를 린트하는 명령은 `yarn backstage-cli repo lint`로 바꾸고, 필요하면 `--since` 플래그를 함께 쓴다. 예를 들어 다음 명령은

  ```sh
  lerna run lint --since origin/master --
  ```

  다음으로 바꾼다.

  ```sh
  backstage-cli repo lint --since origin/master
  ```

- 리포지터리 전체를 빌드하는 곳에는 `yarn backstage-cli repo build`를 쓴다. 이 명령도 `--since` 플래그를 지원한다. 모든 패키지를 빌드하는 이유에 따라 마이그레이션 방법이 조금씩 다르다.
  - 빌드가 되는지 **검증**하려고 모든 패키지를 빌드한다면 `backstage-cli repo build --all`이 알맞을 가능성이 높다. `--all` 플래그는 `packages/app`, `packages/backend` 같은 번들 패키지도 빌드하라는 뜻이다. CI에서는 `--since` 플래그와 함께 써서 모든 패키지를 빌드하지 않아도 되게 한다.
  - **퍼블리시**하려고 모든 패키지를 빌드한다면 `backstage-cli repo build`로 충분하다. 퍼블리시되는 모든 패키지를 빌드하기 때문이다.
  - **배포**하려고 모든 패키지를 빌드한다면 `repo` 명령을 쓰지 않는 편이 낫다. 대신 배포할 패키지 안에서 `yarn build`를 호출하면 된다. 예를 들어 도커 호스트 빌드로 백엔드를 배포한다면 `packages/backend` 안에서 `yarn build`를 호출하면 충분하다. 표준 `@backstage/create-app`에는 루트에서 백엔드를 빌드하는 축약 명령 `yarn build:backend`도 있다.

## FAQ

### 패키지 역할을 왜 도입했나?

설정을 간결하게 유지하고, 더 많은 유틸리티와 도구를 지원하고, 빌드 시스템에서 최적화를 가능하게 하기 위해서다. 이유는 [원본 RFC](https://github.com/backstage/backstage/issues/8729)에서 자세히 볼 수 있다.

### 반드시 패키지 역할을 쓰도록 마이그레이션해야 하나?

짧게 답하면 그렇다.

길게 답하면 대부분 그렇다. 명령을 호출하거나 설정할 때 역할을 명시하면 패키지에 역할을 선언하지 않고도 쓸 수 있다. 예를 들어 `app:build` 명령은 없어질 예정이지만, `package.json`에 역할을 선언하고 싶지 않다면 `package build --role frontend`로 대체할 수 있다. 그래도 패키지 역할은 선언하기를 강력히 권장한다.

### 기존 역할 중 어느 것도 맞지 않는 패키지가 있다

`web-library`, `node-library`, `common-library` 역할은 범용 역할이라 대부분의 유스케이스를 포괄한다. 이 중 어느 역할도 맞지 않는다고 생각되면 [Backstage 리포지터리](https://github.com/backstage/backstage)에 이슈를 열고 새 역할 추가를 제안한다.

### 퍼블리시하는 패키지에도 역할을 포함해야 하나?

그렇다. 지금은 이 역할을 사용하는 곳이 없지만, 퍼블리시된 패키지에 역할이 포함되어 있으면 앞으로 도구가 사용자에게 더 나은 경험을 제공할 가능성이 높다.
