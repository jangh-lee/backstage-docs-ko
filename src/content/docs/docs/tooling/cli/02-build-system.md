---
title: 빌드 시스템
slug: docs/tooling/cli/build-system
description: Backstage 빌드 시스템 심층 분석
---

Backstage 빌드 시스템은 Backstage 프로젝트를 린트하고, 테스트하고, 개발하고, 최종적으로 릴리스하는 데 도움이 되는 빌드 및 개발 도구 모음이다. 빌드 시스템의 목적은 Backstage와 잘 맞는 바로 쓸 수 있는 솔루션을 제공해, 직접 도구를 설정하는 데 시간을 쓰지 않고 앱 개발에 집중할 수 있게 하는 것이다.

빌드 시스템 설정은 [@backstage/cli](https://www.npmjs.com/package/@backstage/cli)에 포함되어 있으며, [@backstage/create-app](https://www.npmjs.com/package/@backstage/create-app)으로 만드는 모든 프로젝트에 이미 들어 있다. [create-react-app](https://github.com/facebook/create-react-app)에서 받는 도구인 [react-scripts](https://www.npmjs.com/package/react-scripts)와 비슷하다. Backstage 빌드 시스템은 [Webpack](https://webpack.js.org/), [Rollup](https://rollupjs.org/), [Jest](https://jestjs.io/), [ESLint](https://eslint.org/) 같은 JavaScript·TypeScript 생태계의 기존 오픈 소스 도구에 크게 의존한다.

## 설계 고려 사항

Backstage 빌드 시스템의 설계를 이끈 핵심 신념과 제약이 몇 가지 있다. 가장 중요한 것은 개발 경험을 최우선으로 둔다는 점이다. 타협하거나 복잡도를 더해야 한다면 다른 영역에서 그렇게 하고, 편집기를 열어 코드를 반복해서 고치는 경험은 항상 최대한 매끄러워야 한다.

이 밖에도 필수 요구 사항과 권장 요구 사항이 있다.

- 모노레포 - 빌드 시스템은 멀티 패키지 워크스페이스를 지원해야 한다
- 게시 - 개별 패키지를 빌드하고 게시할 수 있어야 한다
- 규모 - 대기 시간이 지나치게 늘지 않으면서 크고 많은 수백 개의 패키지까지 확장되어야 한다
- 리로드 - 개발 흐름은 저장하면 바로 되는 빠른 핫 리로드를 지원해야 한다
- 단순함 - 사용법은 단순해야 하고 설정은 최소한으로 유지해야 한다
- 범용성 - 웹 애플리케이션, 아이소모픽 패키지, Node.js 개발을 모두 지원해야 한다
- 최신성 - 빌드 시스템은 최신 환경을 대상으로 한다
- 편집기 - 타입 검사와 린팅을 대부분의 편집기에서 쓸 수 있어야 한다

빌드 시스템을 설계할 때 이 요구 사항 전체를 `react-scripts` 같은 기존 도구가 지원하지는 않았다. 모노레포, 게시, 편집기 지원과 결합된 확장성 요구 사항 때문에 자체 특화 설정을 채택하게 되었다.

## 구조

Backstage의 개발 흐름은 몇 가지 단계로 나눌 수 있다.

- **포매팅** - 소스 코드에 일관된 서식을 적용한다
- **린팅** - 소스 코드에서 잠재적인 문제를 분석한다
- **타입 검사** - TypeScript 타입이 올바른지 확인한다
- **테스트** - 프로젝트에 여러 수준의 테스트 스위트를 실행한다
- **빌드** - 개별 패키지의 소스 코드를 컴파일한다
- **번들링** - 패키지와 그 모든 의존성을 프로덕션에 쓸 수 있는 번들로 합친다

이 단계들은 보통 서로 분리되어 있으며, 각 단계는 자기 작업에만 집중한다. 예를 들어 린팅이나 타입 검사는 빌드나 번들링과 함께 하지 않는다. 그래야 유연성을 높이고 중복 작업을 피해 성능을 개선할 수 있다. Backstage에서 개발할 때는 포매팅, 린팅, 타입 검사를 지원하는 코드 편집기나 IDE를 쓰기를 강하게 권장한다.

각 단계와 일반적인 Backstage 앱에서의 구현 방식을 자세히 살펴보자.

<a id="package-roles"></a>

## 패키지 역할

> 패키지 역할은 2022년 3월에 도입되었다. 기존 프로젝트를 마이그레이션하려면 [마이그레이션 가이드](../../tutorials/package-role-migration.md)를 참고한다.

Backstage 빌드 시스템은 설정을 간결하게 유지하고, 유틸리티와 도구를 제공하며, 최적화를 가능하게 하려고 패키지 역할이라는 개념을 쓴다. 패키지 역할은 패키지의 목적을 나타내는 문자열 하나이며, 각 패키지의 `package.json`에 다음과 같이 정의한다.

```json
{
  "name": "my-package",
  "backstage": {
    "role": "<role>"
  },
  ...
}
```

Backstage 빌드 시스템이 현재 지원하는 역할은 다음과 같다.

| 역할                   | 설명                                  | 예시                                         |
| ---------------------- | ------------------------------------- | -------------------------------------------- |
| frontend               | 번들링되는 프론트엔드 애플리케이션    | `packages/app`                               |
| backend                | 번들링되는 백엔드 애플리케이션        | `packages/backend`                           |
| cli                    | 명령줄 인터페이스로 쓰는 패키지       | `@backstage/cli`                             |
| web-library            | 다른 패키지가 쓰는 웹 라이브러리      | `@backstage/plugin-catalog-react`            |
| node-library           | 다른 패키지가 쓰는 Node.js 라이브러리 | `@backstage/plugin-techdocs-node`            |
| common-library         | 다른 패키지가 쓰는 아이소모픽 라이브러리 | `@backstage/plugin-permission-common`     |
| frontend-plugin        | Backstage 프론트엔드 플러그인         | `@backstage/plugin-scaffolder`               |
| frontend-plugin-module | Backstage 프론트엔드 플러그인 모듈    | `@backstage/plugin-analytics-module-ga`      |
| backend-plugin         | Backstage 백엔드 플러그인             | `@backstage/plugin-auth-backend`             |
| backend-plugin-module  | Backstage 백엔드 플러그인 모듈        | `@backstage/plugin-search-backend-module-pg` |

아래에서 다루는 대부분의 단계에는 패키지 스크립트로 쓰도록 만든 명령이 딸려 있다. 이 명령은 모두 `backstage-cli package` 범주에 있으며, 패키지 역할에 따라 다르게 동작하는 명령이 많다. 명령은 다음과 같이 쓴다.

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

## 포매팅

포매팅 설정은 전적으로 각 Backstage 애플리케이션 안에 있고 CLI에 속하지 않는다. `@backstage/create-app`으로 만든 앱에서는 [prettier](https://prettier.io/)가 포매팅을 맡지만, 애플리케이션마다 자체 포매팅 규칙을 정하거나 원하면 다른 포매터로 바꿀 수 있다.

<a id="linting"></a>

## 린팅

Backstage CLI에는 `eslint`를 얇게 감싼 `lint` 명령이 있다. 린트 대상 파일 집합에 `.ts`와 `.tsx` 확장자를 포함하는 것처럼, 설정으로는 지정할 수 없는 옵션 몇 가지를 더한다. `lint` 명령은 합리적인 기본값을 제공할 뿐 사용자 정의하려고 만든 것이 아니다. 더 고급 옵션을 쓰려면 `eslint`를 직접 호출하면 된다.

`lint` 명령 외에 Backstage CLI는 프론트엔드용과 백엔드 패키지용으로 나뉜 기본 ESLint 설정 모음도 포함한다. 기본 규칙은 [@spotify/web-scripts](https://github.com/spotify/web-scripts)의 설정에서 가져왔다.

표준 Backstage 설정에서는 개별 패키지마다 자체 린트 설정이 있고, 프로젝트 전체에 적용되는 루트 설정이 따로 있다. 각 패키지의 설정은 패키지 역할에 따라 정해지는 표준 설정으로 시작하며, 패키지마다 필요에 맞게 사용자 정의할 수 있다.

최소한의 `.eslintrc.js` 설정은 이제 다음과 같다.

```js
module.exports = require('@backstage/cli-module-eslint/config/factory')(
  __dirname,
);
```

선택적인 두 번째 인자로 패키지마다 사용자 정의 오버라이드를 지정할 수 있다.

```js
module.exports = require('@backstage/cli-module-eslint/config/factory')(
  __dirname,
  {
    ignorePatterns: ['templates/'],
    rules: {
      'jest/expect-expect': 'off',
    },
  },
);
```

설정 팩토리는 일반 ESLint로는 하기 번거로운 방식으로 설정을 확장하는 유틸리티도 제공한다. 특히 `no-restricted-syntax` 같은 규칙에 유용하다. 사용할 수 있는 추가 키는 다음과 같다.

| 키                         | 설명                                                          |
| -------------------------- | ------------------------------------------------------------- |
| `tsRules`                  | TypeScript 파일에 적용할 추가 규칙                            |
| `testRules`                | 테스트 파일에 적용할 추가 규칙                                |
| `restrictedImports`        | `no-restricted-imports`에 추가할 경로                         |
| `restrictedImportPatterns` | `no-restricted-imports`에 추가할 패턴                         |
| `restrictedSrcImports`     | src 파일의 `no-restricted-imports`에 추가할 경로              |
| `restrictedTestImports`    | 테스트 파일의 `no-restricted-imports`에 추가할 경로           |
| `restrictedSyntax`         | `no-restricted-syntax`에 추가할 패턴                          |
| `restrictedSrcSyntax`      | src 파일의 `no-restricted-syntax`에 추가할 패턴               |
| `restrictedTestSyntax`     | 테스트 파일의 `no-restricted-syntax`에 추가할 패턴            |

<a id="oxlint-experimental"></a>

### Oxlint(실험적)

`@backstage/cli-module-oxlint` 패키지는 Backstage CLI에 Oxlint 명령을 추가한다. Oxlint는 Rust 기반 린터다. 이 모듈은 Node.js ^24.15 또는 ^26.13이 필요하다.

기본적으로 `backstage-cli package lint`와 `backstage-cli repo lint`는 ESLint를 쓴다. 프로젝트 루트에 `@backstage/cli-module-oxlint`를 추가한다고 패키지 린트가 통째로 바뀌지는 않는다. `package lint`는 패키지별로 전환된다. Oxlint 설정(패키지 디렉터리에서 위로 올라가며 찾는 `.oxlintrc.js` 등)이 있는 패키지는 Oxlint로 린트하고, 설정이 없는 패키지는 계속 번들된 ESLint 린트를 쓴다. 선택한 각 패키지의 `backstage-cli package lint`를 별도 프로세스에서 실행하는 `backstage-cli repo run lint`에도 같은 전환이 적용된다. 모든 패키지는 자기 설정이 고른 엔진으로 린트된다. 기존 ESLint 설정과 소스의 억제 주석은 마이그레이션되지 않는다. 마이그레이션하는 동안 `.eslintrc.js` 파일과 `.eslintignore`를 유지하고, 프로젝트의 기본 린트 워크플로를 바꾸기 전에 선택한 패키지에 Oxlint를 실행해 본다.

#### Oxlint 설정

각 패키지의 `package.json` 옆에 CommonJS `.oxlintrc.js` 파일을 추가한다.

```javascript title=".oxlintrc.js"
module.exports = require('@backstage/cli-module-oxlint/factory')(__dirname, {
  ignorePatterns: ['templates/**'],
  rules: { 'no-console': 'off' },
});
```

`/factory` 진입점은 패키지 매니페스트에서 `backstage.role`을 읽어 네이티브 Oxlint 설정을 반환한다. `createPackageConfig`와 같은 호출 가능 객체를 내보내며, 이름이 붙은 `createConfig`와 `createConfigForRole` 메서드도 내보낸다. 패키지 역할이 없는 워크스페이스 루트에는 `createConfig`를, 역할을 직접 지정할 때는 `createConfigForRole`을 쓴다. Oxlint가 의도한 패키지에서 역할과 파일 범위를 확인하도록, 각 설정은 팩토리에 전달한 디렉터리에 둔다.

기본 `backstage` 프리셋은 네이티브 정확성 규칙과 Backstage 규칙 중 선별한 집합을 활성화한다. 프론트엔드 역할은 패키지 설정 최상위에서 React와 JSX 접근성 플러그인을 로드하고, 백엔드와 CLI 역할은 최상위에서 Node 규칙을 로드한다. 팩토리는 Jest나 Vitest 같은 테스트 프레임워크를 일부러 활성화하지 않으며, 사용하는 쪽이 오버라이드로 직접 켠다. `src/**/generated/` 아래의 TypeScript 파일은 import 뒤에 빈 줄도 필요하며, `--fix`는 사용하지 않는 import를 제거한다. `backstage-repo-tools package schema openapi generate` 같은 코드 생성기가 이 동작에 의존한다. ESLint와 마찬가지로 이 파일에서는 사용하지 않는 인자와 `_`로 시작하는 변수를 허용한다. 각 검사는 해당 규칙에 대한 패키지의 최상위 설정을 따르며, 패키지가 그 규칙을 끄면 꺼진 상태로 유지된다. 패키지가 `no-unused-vars`를 설정하지 않으면 `correctness` 범주의 심각도를 쓴다. 이 검사는 패키지 `overrides` 뒤에 적용되므로 최상위 `rules`에 설정한다. 설정을 사용자 정의하려면 `plugins`, `rules`, `overrides`, `ignorePatterns`, `categories`, `options` 같은 네이티브 Oxlint 옵션을 전달한다. 알 수 없는 프리셋 이름은 거부되며, `preset`은 Oxlint에 전달되지 않는다. 이 팩토리는 ESLint 설정 변환기가 아니며 임의의 `.eslintrc` 파일을 로드하지 않는다. 리포지터리 고유의 규칙과 예외는 리포지터리 설정에 둔다.

활성화된 규칙과 파일 범위 오버라이드를 오류로 만들고, (`oxlint-tsgolint`를 통해) 타입 인식 린팅과 타입 검사를 켜며, 사용하지 않는 비활성화 지시문을 오류로 보고하려면 `strict` 프리셋을 쓴다.

```javascript
module.exports = require('@backstage/cli-module-oxlint/factory')(__dirname, {
  preset: 'strict',
});
```

#### 수정과 보고

Oxlint는 수정을 한 번에 적용한다. 서로 겹치거나 순차적인 수정은 한 번 더 실행해야 할 수 있다. 수정 단계가 정상 종료하면서 새 위반이 드러날 수 있으므로, `--fix` 뒤에는 항상 일반 린트를 실행한다. CLI는 자동으로 반복하지 않는다.

Backstage 규칙은 `@backstage/eslint-plugin`에서 Oxlint JavaScript 플러그인으로 가져온다. 그래서 규칙, 수정, 진단이 ESLint에서와 같게 동작하며 ESLint 자체는 로드되지 않는다. 플러그인 호스트는 알파 단계이므로 양쪽이 안정화될 때까지 규칙 동작이 ESLint와 달라질 수 있다.

팩토리는 `eslint-plugin-notice`도 `notice` 플러그인으로 로드하며 기본값은 꺼져 있다. 각 패키지의 `.oxlintrc.js`에서 `notice/notice`로 Apache 2.0 저작권 헤더 검사를 활성화한다. 예를 들면 `{ mustMatch: 'Copyright \\d{4} The Backstage Authors', templateFile: 'scripts/templates/copyright-header.txt', onNonMatchingHeader: 'replace' }`와 같다. `--fix`를 쓰면 이 규칙이 템플릿에서 헤더를 삽입한다.

`package lint`는 `--fix`와 `--max-warnings`를 받는다. 보고는 Oxlint의 기본 형식 그대로 Oxlint에서 곧바로 스트리밍된다. `repo run lint`는 리포지터리 전체를 합친 보고서가 아니라 각 패키지의 결과를 해당 프로세스에서 따로 보고한다. 리포지터리 린팅의 성공 캐시는 `repo run lint`가 제공하며, 이전에 통과했고 변경되지 않은 패키지(해당 패키지에 영향을 주는 다른 패키지에서 변경된 파일 포함)는 건너뛴다.

### Backstage 리포지터리의 스테이지 린팅

리포지터리의 pre-commit 훅은 스테이징된 소스 파일을 그 파일을 소유한 패키지별로 묶고, 선택한 파일 이름과 함께 각 그룹에 `backstage-cli package lint --fix`를 실행한다. 이 훅을 쓰려면 리포지터리 자체의 `@backstage/cli`가 설치되어 있어야 한다. 엔진 선택은 lint-staged의 패키지별 엔진 목록이 아니라 CLI의 패키지별 전환을 통해 각 패키지의 Oxlint 설정에서 결정된다.

선택한 파일만 린터에 전달하며, 다른 패키지 파일은 자동 수정되지 않는다. Prettier는 린트 수정 뒤에 실행되고, 일부만 스테이징된 파일은 lint-staged가 처리한다.

## 타입 검사

포매팅과 마찬가지로 Backstage CLI에는 타입 검사 전용 명령이 없다. 대신 권장 기본값과 빌드 시스템이 동작하는 데 필요한 설정을 함께 담은 기본 설정을 제공한다.

Backstage 프로젝트의 TypeScript 설정에서 가장 눈에 띄는 점은 프로젝트 전체가 하나의 큰 컴파일 단위라는 것이다. 성능 최적화와 사용 편의성 때문이다. 프로젝트를 더 작은 조각으로 나누면 설정이 복잡해지고, 프로젝트 전체의 타입 검사가 약 10배 느려진다는 점이 확인되었다. 이 구성이 동작하려면 각 패키지의 진입점이 TypeScript 소스 파일을 가리켜야 하는데, 이는 게시할 때 [해당 절](#publishing)에서 설명할 복잡한 문제를 일으킨다.

타입 검사는 보통 로컬 개발에서 증분 방식으로 설정하며, 출력은 리포지터리 루트의 `dist-types` 폴더에 저장된다. 이렇게 하면 로컬에서 `tsc`를 여러 번 실행할 때 속도가 크게 빨라지지만 첫 실행은 조금 느려진다. 첫 실행이 느리므로 모든 Backstage 앱에 기본으로 포함되고 CI에서 쓰도록 만든 `tcs:full` Yarn 스크립트에서는 증분 타입 검사를 끈다.

기본으로 쓰는 또 다른 최적화는 라이브러리 타입 검사를 건너뛰는 것이다. 즉 TypeScript가 `node_modules` 안의 타입이 올바른지 확인하지 않는다. 이 검사를 끄면 타입 검사가 크게 빨라진다. 하지만 이는 어디까지나 중요한 검사이므로 완전히 생략하면 안 되고, 로컬 개발 중에 생긴 문제를 잡아낼 가능성이 낮을 뿐이다. 대신 CI에서 `tsc:full` 스크립트로 이 검사를 포함하는 방식을 택했다. 이 스크립트는 `node_modules`까지 포함해 전체 타입 검사를 실행한다.

위의 두 이유 때문에 CI에서 타입 검사를 실행할 때는 `tsc:full` 스크립트를 쓰기를 **강하게** 권장한다.

## 테스트

앞서 말했듯이 Backstage CLI는 테스트 실행과 단언을 모두 다루는 JavaScript 테스트 프레임워크인 [Jest](https://jestjs.io/)를 쓴다. Jest는 프론트엔드 브라우저 코드를 포함해 모든 테스트를 Node.js에서 실행한다. 미리 정의된 여러 환경을 쓰는 Node.js VM에서 테스트를 실행하는 방식이다. 예를 들어 브라우저 API와 동작을 흉내 내도록 돕는 [`jsdom`](https://github.com/jsdom/jsdom) 기반 환경이 있다.

Backstage CLI에는 테스트 실행을 돕는 자체 명령 `backstage-cli test`와 `@backstage/cli/config/jest.js`의 자체 설정이 있다. 이 명령은 `jest`를 직접 실행하는 것을 비교적 얇게 감싼 것이다. 주된 역할은 포함된 설정을 쓰도록 하고, `NODE_ENV`와 `TZ` 환경 변수를 설정하며, Git 리포지터리 안에서 실행하면 `--watch` 같은 합리적인 기본 플래그를 제공하는 것이다.

작업의 대부분은 단연 Backstage CLI에 포함된 Jest 설정이 한다. 이 설정은 기본 Jest 설정을 제공하는 동시에, 각 `package.json`에서 설정 오버라이드를 정의할 수 있게 한다. 실제로 어떻게 하는지는 [Jest 설정](#jest-configuration) 절에서 다룬다.

<a id="building"></a>

## 빌드

빌드 과정의 주된 목적은 패키지를 게시할 수 있게 준비하는 것이지만, 백엔드 번들링 과정의 일부로도 쓴다. 이 두 경우에만 쓰이므로 프로젝트의 백엔드 부분을 쓰지 않는 Backstage 앱은 빌드 과정과 전혀 상호작용하지 않아도 될 수 있다. 그래도 게시된 모든 Backstage 패키지가 이 과정으로 빌드되므로 동작 방식을 알아 두면 유용하다.

빌드는 현재 [Rollup](https://rollupjs.org/)을 쓰며 개별 패키지마다 격리해서 실행한다. 빌드는 `package build` 명령으로 호출하며, 번들링되는 역할인 `frontend`와 `backend`를 제외한 모든 패키지 역할에 적용된다.

빌드 과정의 결과물은 세 가지다. CommonJS 모듈 형식의 JavaScript, ECMAScript 모듈 형식의 JavaScript, 타입 선언이다. 빌드 명령을 실행할 때마다 이 중 하나 이상이 패키지의 `dist` 폴더에 쓰이고, 스타일시트나 이미지 같은 에셋 파일도 함께 복사된다. 빌드 과정이 지원하는 구문과 파일 형식은 [로더 절](#loaders)을 참고한다.

CommonJS와 ESM 빌드에서 CLI는 `package.json`의 `exports` 맵에 있는 진입점을 쓴다. `exports`를 생략하면 라이브러리와 플러그인 빌드는 `module`, `main`, 마지막으로 `src/index.ts` 순서로 쓴다. 전체 소스 파일 이름은 `.js`, `.jsx`, `.ts`, `.tsx` 확장자를 붙여 지정한다. 예를 들어 `"main": "src/plugin.tsx"`로 해도 루트 출력 이름은 여전히 `index`다. 백엔드 애플리케이션과 CLI 패키지는 exports 맵이 없으면 `src/index.ts`를 쓴다.

상대 경로가 아닌 모든 모듈 import는 외부로 간주한다. 즉 Rollup 빌드는 패키지 자체의 소스 코드만 컴파일한다. 같은 [모노레포](../../references/glossary.md#monorepo) 안에 있더라도 외부 의존성의 import 문은 모두 그대로 유지된다.

타입 정의 빌드는 상당히 다르게 동작한다. 타입 정의 빌드의 진입점은 프로젝트 루트의 `dist-types` 폴더 안에서 패키지가 위치한 상대 경로다. 그래서 타입 정의가 있는 패키지를 빌드하기 전에 타입 검사를 먼저 실행해야 하고, TypeScript 설정에서 타입 선언 내보내기를 활성화해야 한다. 타입 정의 빌드 단계를 두는 이유는 패키지에서 내보내는 타입 외의 모든 타입을 제거해 훨씬 깔끔한 타입 정의 파일을 만들고, 타입 정의가 생성된 JavaScript와 일치하도록 하기 위해서다.

### 모듈 페더레이션 리모트 빌드

프론트엔드 플러그인 패키지는 모듈 페더레이션 리모트로 빌드할 수 있다. 이렇게 하면 모듈 페더레이션 호스트(보통 메인 프론트엔드 앱)가 런타임에 동적으로 로드할 수 있다. 패키지를 모듈 페더레이션 리모트로 빌드하려면 `package build` 명령에 `--module-federation` 옵션을 쓴다.

자세한 내용은 [모듈 페더레이션](../../frontend-system/building-apps/07-module-federation.md#building-module-federation-remotes) 문서를 참고한다.

<a id="bundling"></a>

## 번들링

번들링 과정의 목표는 여러 패키지를 하나의 런타임 단위로 합치는 것이다. 방식은 프론트엔드와 백엔드, 그리고 로컬 개발과 프로덕션 배포에 따라 다르다. 그래서 각 조합을 따로 다룬다.

### 프론트엔드 개발

프론트엔드 개발 설정은 프론트엔드 역할이 있는 모든 패키지에 쓰며 `package start` 명령으로 호출한다. 역할마다 다른 점은 하나뿐이다. `'frontend'` 역할의 패키지는 진입점으로 `src/index`를 쓰고, 다른 역할은 대신 `dev/index`를 쓴다. start 명령을 실행하면 설정의 `app.baseUrl`에 지정한 프로토콜, 호스트, 포트를 수신하는 개발 서버가 설정된다. 필요하면 `app.listen` 설정으로 수신 옵션을 오버라이드할 수도 있다.

새 프론트엔드 시스템을 쓰는 프론트엔드 플러그인 패키지에서는 `@backstage/frontend-dev-utils`의 `createDevApp` 헬퍼로 `dev/index` 진입점을 설정하기를 권장한다. 이 헬퍼는 플러그인을 로드한 최소한의 Backstage 앱을 만들어 렌더링한다.

```tsx title="in dev/index.ts"
import { createDevApp } from '@backstage/frontend-dev-utils';
import myPlugin from '../src';

createDevApp({ features: [myPlugin] });
```

레거시 프론트엔드 시스템에서는 `@backstage/dev-utils` 패키지가 같은 역할을 하는 헬퍼를 제공한다.

프론트엔드 개발 번들링은 현재 [Webpack](https://webpack.js.org/)과 [Webpack Dev Server](https://webpack.js.org/configuration/dev-server/)를 기반으로 한다. Webpack 설정 자체는 프론트엔드 개발 번들링과 프로덕션 번들링 사이에서 거의 달라지지 않으므로, 설정은 아래 프로덕션 절에서 더 자세히 다룬다. 주된 차이는 `process.env.NODE_ENV`가 `'development'`로 설정되고, 최소화(minification)가 비활성화되며, 가벼운 소스 맵을 쓰고, [React Refresh](https://github.com/pmmmwh/react-refresh-webpack-plugin#readme)가 활성화된다는 점이다.

타입 검사와 린팅을 Webpack 과정의 일부로 실행하고 싶다면 `--check` 플래그를 전달해 [`ForkTsCheckerWebpackPlugin`](https://www.npmjs.com/package/fork-ts-checker-webpack-plugin) 사용을 활성화할 수 있다. 다만 앞서 말했듯이 개발 중에는 이런 검사를 내장 지원하는 편집기를 쓰는 것이 권장된다.

### 프론트엔드 프로덕션

프론트엔드 프로덕션 번들링은 일반적인 웹 콘텐츠 [번들](../../references/glossary.md#bundle)을 만든다. 번들은 모두 폴더 하나에 담겨 정적 서빙이 가능한 상태가 된다. `'frontend'` 역할의 패키지를 빌드할 때 쓰며, 개발 번들링과 달리 개별 플러그인의 프로덕션 번들을 빌드할 방법은 없다. 번들링 결과는 패키지의 `dist` 폴더에 쓰인다.

개발 번들링과 마찬가지로 프로덕션 번들링도 [Webpack](https://webpack.js.org/)을 기반으로 한다. [`HtmlWebpackPlugin`](https://webpack.js.org/plugins/html-webpack-plugin/)으로 `index.html` 진입점을 생성하며, CLI에 포함된 기본 템플릿을 쓴다. 앱 패키지에 `public/index.html`을 추가하면 번들된 템플릿을 교체할 수 있다. 템플릿에서는 전역 상수 두 개를 쓸 수 있다. 하나는 번들을 서빙할 공개 기본 경로인 `publicPath`이고, 다른 하나는 `@backstage/config`의 일반적인 프론트엔드 범위 설정인 `config`다.

Webpack 설정에는 링크된 패키지에서 패키지를 올바르게 해석하는 사용자 정의 플러그인, `'buffer'`와 `'events'` 같은 일부 Node.js 모듈의 폴백, 프론트엔드 설정을 `process.env.APP_CONFIG`로 번들에 쓰는 플러그인, 마지막으로 [`esbuild-loader`](https://npm.im/esbuild-loader)를 통해 [esbuild](https://esbuild.github.io/)가 처리하는 최소화도 포함된다. 물론 로더도 여러 개 설정되어 있으며 자세한 내용은 [로더](#loaders)와 [트랜스파일](#transpilation) 절을 참고한다.

빌드 중에는 다음 상수도 설정된다.

```java
process.env.NODE_ENV = 'production';
process.env.BUILD_INFO = {
  cliVersion: '0.4.0', // CLI 패키지 버전
  gitVersion: 'v0.4.0-86-ge54815618', // `git describe --always` 출력
  packageVersion: '1.0.5', // 앱 패키지 자체의 버전
  timestamp: 1678900000000, // Date.now() when the build started
  commit: 'e548156182a973ed4b459e18533afc22c85ffff8', // `git rev-parse HEAD` 출력
};
```

번들링 결과는 캐싱 전략이 서로 다른 두 범주의 파일로 나뉜다. 첫 번째는 `dist/` 폴더 루트에 있는 일반 이름의 범용 에셋 모음이다. 이 파일은 캐시 유효 기간을 짧게 하거나 캐싱하지 않고 서빙하는 것이 좋다. 두 번째는 `dist/static/` 폴더에 있는 해시된 정적 에셋 모음으로, 훨씬 오래 캐싱하도록 설정할 수 있다.

정적 에셋 설정은 잦은 변경과 HTTP 2.0 서빙에 맞게 최적화되어 있다. 에셋은 공격적으로 작은 청크로 분할되므로 브라우저가 이를 로드하려고 작은 요청을 많이 보내야 한다. 대신 개별 플러그인과 패키지가 바뀌어도 무효화되는 파일 수가 적어, 페이지 로드 성능에 큰 영향 없이 빠르게 개발할 수 있다.

### 백엔드 개발

백엔드 개발 설정은 번들링 과정을 쓰지 않는다. Node.js 프로세스를 직접 실행하며 TypeScript를 JavaScript로 즉시 트랜스파일한다. 트랜스파일은 [SWC](https://swc.rs/) 기반의 사용자 정의 변환으로 수행한다.

개발 중에 소스 파일을 바꾸거나 터미널에서 Enter를 누르면 백엔드가 정상적으로 재시작된다. 내장 PostgreSQL이나 SQLite를 쓸 때는 Ctrl-C가 즉시 종료한다. 개별 플러그인에 설정한 데이터베이스를 포함해 외부 데이터베이스를 쓸 때는 Ctrl-C가 백엔드 종료 훅이 끝나기를 기다린다. 사용자 정의 데이터베이스 서비스가 외부 PostgreSQL에 연결한다면, CLI가 그 훅을 기다리도록 개발 설정에서 `backend.database.client`를 `pg`로 설정한다.

내장 PostgreSQL은 백그라운드에서 중지되며, 종료가 끝나면 임시 디렉터리를 삭제한다.

네이티브 Windows에서는 백엔드가 CLI와 터미널을 공유한다. Ctrl-C는 플러그인이 시작한 콘솔 프로그램에도 전달된다. 백엔드가 충돌하거나 강제로 중지되면 그 프로그램이 계속 실행될 수 있으며, 수동으로 중지해야 할 수도 있다.

백엔드를 재시작하면 메모리 안의 데이터가 지워진다. 재시작 사이에 데이터를 보관하려고, 백엔드 프로세스에는 부모 CLI 프로세스에서 데이터를 저장하고 복원하는 IPC 채널이 있다. 이미 내장된 주된 용도는 개발에 SQLite를 쓸 때 데이터베이스 내용을 복원하는 것이다. `@backstage/backend-dev-utils` 패키지가 내보내는 `DevDataStore` 유틸리티로 직접 만든 용도에도 쓸 수 있다.

실행 중인 Node.js 프로세스를 검사하려면 `--inspect`와 `--inspect-brk` 플래그를 쓸 수 있다. 이 플래그는 `node` 실행에 옵션으로 그대로 전달된다.

<a id="backend-production"></a>

### 백엔드 프로덕션

백엔드 프로덕션 번들링은 다른 번들링 옵션과 완전히 다른 구성을 쓴다. Webpack을 쓰는 대신, 백엔드 패키지와 그 모든 로컬 의존성을 배포 아카이브로 모은다. 아카이브는 `dist/bundle.tar.gz`에 쓰이며 각 패키지의 패키징된 버전을 담는다. 아카이브 안의 패키지 배치는 모노레포의 디렉터리 배치와 같고, 번들에는 루트 `package.json`과 `yarn.lock` 파일도 포함된다.

프로덕션 번들을 만들기 전에 모든 백엔드 패키지를 먼저 빌드해야 한다. `backend:bundle` 명령을 실행할 때 `--build-dependencies` 플래그를 전달하면 자동으로 빌드할 수 있다. 빌드 과정 앞쪽에서 패키지를 이미 빌드해 두는 경우가 많고 다시 빌드하면 중복 작업이 되기 때문에, 이 플래그는 선택 사항이다.

번들을 쓰려면 디렉터리에 압축을 풀고 `yarn install --production`을 실행한 다음, 백엔드 패키지를 Node.js 진입점으로 삼아 백엔드를 시작한다. 예를 들면 `node packages/backend`다.

`dist/bundle.tar.gz`에는 `dist/skeleton.tar.gz`가 함께 생성된다. 배치는 같지만 `package.json` 파일만 담고 있다. 이 스켈레톤 아카이브는 Docker 이미지 빌드처럼 캐싱의 이점을 얻는 환경에서 `yarn install`을 실행하는 데 쓸 수 있다. 스켈레톤 아카이브를 쓰려면 루트 `package.json`, `yarn.lock`과 함께 대상 디렉터리로 복사하고, 아카이브 압축을 푼 뒤 `yarn install --production`을 실행한다. 그러면 대상 디렉터리에 모든 의존성이 설치되고, 그 위에 `bundle.tar.gz` 아카이브의 내용을 복사해 압축을 풀면 바로 백엔드를 실행할 수 있다.

다음은 역할이 `'backend'`인 패키지를 빌드한 결과를 이미지로 패키징하는 데 쓸 수 있는 `Dockerfile` 예시다.

```dockerfile
FROM node:24-trixie-slim
WORKDIR /app

COPY yarn.lock package.json packages/backend/dist/skeleton.tar.gz ./
RUN tar xzf skeleton.tar.gz && rm skeleton.tar.gz

# sqlite3 의존성 설치
RUN apt-get update && \
    apt-get install -y libsqlite3-dev python3 cmake g++ && \
    rm -rf /var/lib/apt/lists/* && \
    yarn config set python /usr/bin/python3

RUN yarn install --frozen-lockfile --production --network-timeout 300000 && rm -rf "$(yarn cache dir)"

COPY packages/backend/dist/bundle.tar.gz app-config.yaml ./
RUN tar xzf bundle.tar.gz && rm bundle.tar.gz

CMD ["node", "packages/backend"]
```

<a id="transpilation"></a>

## 트랜스파일

Backstage CLI가 쓰는 트랜스파일러는 앞서 말한 설계 고려 사항에 따라 골랐다. 구체적인 요구 사항은 TypeScript와 JSX 지원, React 핫 리로드(refresh), Jest 목의 호이스팅 등이다. 또한 Backstage CLI는 최신 브라우저만 대상으로 하므로 트랜스파일 과정을 최대한 가볍게 유지하고 대부분의 구문을 그대로 두려고 한다.

패키지 빌드, 앱 번들, 백엔드 개발 서버는 Node.js 22 이상이 지원하는 ES2024용으로 코드를 컴파일한다. `@backstage/cli/config/tsconfig.json`의 `lib` 설정은 `Object.groupBy`나 `Promise.withResolvers` 같은 ES2024 내장 API도 코드에서 쓸 수 있게 한다. Backstage에는 폴리필이 포함되어 있지 않으므로, 이 API를 쓰는 프론트엔드 코드에는 Chrome이나 Edge 119, Firefox 121, Safari 17.4 이상이 필요하다.

이런 요구 사항 외에 트랜스파일러를 고르는 결정적인 요인은 속도다. 빌드 과정은 트랜스파일러와의 통합을 추가 플러그인 없이 가볍게 유지한다. 덕분에 새 옵션과 최적화가 나오면 트랜스파일러를 바꿔, 쓸 수 있는 최선의 옵션을 계속 쓸 수 있다.

현재 선택한 트랜스파일러는 [esbuild](https://esbuild.github.io/)와 [Sucrase](https://github.com/alangpierce/sucrase)다. 트랜스파일러를 둘 쓰는 이유는 esbuild가 Sucrase보다 빠르고 출력도 약간 더 깔끔하지만, React 핫 리로딩을 지원하지 않는 등 기능 집합이 다르기 때문이다.

여러 옵션의 벤치마킹은 [ts-build-bench](https://github.com/Rugvip/ts-build-bench)에서 했다. 이 벤치마킹 프로젝트는 다양한 모양과 크기의 모노레포 구성을 지원하지만, 우리가 가장 중요하게 보는 구성은 Webpack으로 번들링하는 중대형 패키지가 많은 대규모 모노레포다. 대략적인 결과로는 현재 esbuild가 가장 빠르고, Sucrase가 바짝 뒤따르며, 그다음에 [SWC](https://swc.rs/)가 그 뒤를 가까이 따른다. 그 뒤로는 트랜스파일 전용 모드로 실행한 TypeScript 컴파일러까지 꽤 큰 격차가 있고, 마지막으로 Babel은 한 번 더 크게 뛰어올라 테스트한 트랜스파일러 중 단연 가장 느렸다.

이 벤치마크는 Webpack 번들링 전체 시간을 반영한다는 점에 유의한다. 일부 트랜스파일 옵션이 다른 옵션보다 자릿수가 다를 정도로 빠르더라도, 번들링 과정에는 다른 요소가 많이 들어가므로 전체 시간은 같은 비율로 달라지지 않는다. 그래도 예를 들어 Babel에서 Sucrase로 바꾸면 번들링이 두 배에서 다섯 배까지 빨라질 수 있다.

<a id="loaders"></a>

## 로더

Backstage CLI는 번들링, 테스트, 빌드, 타입 검사를 포함한 빌드 시스템 전체에서 일련의 로더를 지원하도록 설정되어 있다. 로더는 항상 파일 확장자로 선택한다. 지원하는 모든 파일 확장자 목록은 다음과 같다.

| 확장자    | 내보내기      | 용도                         |
| --------- | ------------- | ---------------------------- |
| `.ts`     | Script Module | TypeScript                   |
| `.tsx`    | Script Module | TypeScript와 XML             |
| `.mts`    | Script Module | ECMAScript Module TypeScript |
| `.cts`    | Script Module | CommonJS TypeScript          |
| `.js`     | Script Module | JavaScript                   |
| `.jsx`    | Script Module | JavaScript와 XML             |
| `.mjs`    | Script Module | ECMAScript Module            |
| `.cjs`    | Script Module | CommonJS Module              |
| `.json`   | JSON Data     | JSON 데이터                  |
| `.yml`    | JSON Data     | YAML 데이터                  |
| `.yaml`   | JSON Data     | YAML 데이터                  |
| `.css`    | classes       | 스타일 시트                  |
| `.eot`    | URL Path      | 글꼴                         |
| `.ttf`    | URL Path      | 글꼴                         |
| `.woff2`  | URL Path      | 글꼴                         |
| `.woff`   | URL Path      | 글꼴                         |
| `.bmp`    | URL Path      | 이미지                       |
| `.gif`    | URL Path      | 이미지                       |
| `.jpeg`   | URL Path      | 이미지                       |
| `.jpg`    | URL Path      | 이미지                       |
| `.png`    | URL Path      | 이미지                       |
| `.svg`    | URL Path      | 이미지                       |
| `.md`     | URL Path      | Markdown 파일                |

## ECMAScript 모듈

Backstage 도구는 Node.js 패키지에서 [ECMAScript 모듈(ESM)](https://nodejs.org/docs/latest-v24.x/api/esm.html)을 지원한다. 위에 나열한 모든 스크립트 모듈 파일 확장자를 로컬 개발, 빌드된 패키지, 테스트, 타입 검사에서 지원한다. [동적 import](https://nodejs.org/docs/latest-v24.x/api/esm.html#import-expressions)를 쓰면 CommonJS에서 ESM 전용 패키지를 로드할 수 있고 그 반대도 가능하다. 다만 알아 둘 제한이 몇 가지 있다.

- 테스트에서 네이티브 ESM을 지원하려면 `--experimental-vm-modules` 플래그를 켜고 테스트를 실행해야 한다. 보통 `NODE_OPTIONS='--experimental-vm-modules'`로 지정한다.
- `package.json`에서 패키지를 `"type": "module"`로 선언하는 것은 지원되지만, 테스트에서는 `"type": "module"`을 선언했는지와 관계없이 모든 로컬 전이 의존성도 ESM으로 취급된다.
- 커버리지를 켜고 테스트를 실행하면 기본 `babel` 커버리지 프로바이더가 이름 있는 export의 호이스팅을 방해할 수 있다. Jest 설정에서 `"coverageProvider": "v8"`로 지정해 `v8` 프로바이더를 대신 쓰면 해결할 수 있다. 다만 `v8` 프로바이더는 `babel`보다 꽤 느리다.
- Node.js에는 ESM에서 CommonJS 패키지의 이름 있는 export를 식별해 import할 수 있게 하는 [CommonJS와의 ESM 상호 운용 계층](https://nodejs.org/docs/latest-v24.x/api/esm.html#interoperability-with-commonjs)이 있다. 이 상호 운용 계층은 `.cts`나 `.cjs` 확장자의 패키지를 import할 때에 한해서만 활성화된다. 이 계층이 NPM 생태계와 완전히 호환되지 않아, `.js` 파일에도 활성화하면 패키지가 깨지기 때문이다.
- CommonJS 패키지의 동적 import는 런타임(테스트, 로컬 개발 등)에 따라 형태가 달라진다. 그래서 CommonJS 패키지의 동적 import는 피하고 `require`를 쓰거나, 위에서 말한 명시적 CommonJS 확장자를 쓰기를 권장한다. CommonJS 패키지를 동적으로 import해야 한다면 `default` export는 쓰지 않는다. 환경마다 형태가 달라서, 그렇지 않으면 모듈 객체의 형태에 따라 import를 직접 풀어 줘야 하기 때문이다.

<a id="jest-configuration"></a>

## Jest 설정

Backstage CLI는 자체 Jest 설정 파일을 번들하며, `backstage-cli test`를 실행하면 자동으로 쓴다. 이 파일은 `@backstage/cli/config/jest.js`에 있고 [여기](https://github.com/backstage/backstage/blob/master/packages/cli/config/jest.js)에서 확인할 수 있다. 이 설정은 `backstage-cli test`에 `--config <path>` 플래그를 전달하거나 패키지에 `jest.config.js` 또는 `jest.config.ts` 파일을 두어 오버라이드할 수 있다.

내장 설정은 몇 가지 이점과 기능을 제공한다. 가장 중요한 것은 나열된 [로더](#loaders)를 테스트 안에서 지원하는 기본 트랜스포머와 모듈 설정이다. `src/setupTests.ts`가 있으면 자동으로 감지해 쓰고, 선택한 트랜스파일러와 잘 맞는 커버리지 설정도 제공한다. 또한 이 설정은 패키지 역할마다 알맞은 Jest 환경을 감지해, `web-libraries`는 `"jsdom"` 환경으로, `node-libraries`는 `"node"`로 실행하는 식으로 동작한다.

이 설정은 프로젝트 전체를 아우르는 방식을 취하며, 모노레포의 패키지 대부분이 아니면 전부가 같은 기본 설정을 쓰리라고 기대한다. 덕분에 모노레포의 모든 패키지가 Jest 트랜스폼 캐시를 공유해 불필요한 트랜스파일을 피하는 최적화가 가능하다. 또 모든 Jest 설정을 한꺼번에 로드할 수 있어서, 테스트가 있는 패키지로 작업 디렉터리를 옮기지 않고 모노레포 루트에서 `yarn test <pattern>`을 실행할 수 있다.

커버리지 임계값 설정이나 특정 트랜스폼 지원처럼 작은 사용자 정의가 필요하면 `package.json`의 `"jest"` 필드로 Jest 설정을 오버라이드할 수 있다. 전체 옵션 목록은 [Jest 문서](https://jestjs.io/docs/en/configuration)를 참고한다. 이 오버라이드는 디렉터리 상위 경로에 있는 모든 `package.json` 파일에서 로드되므로, 공통 설정은 모노레포 루트의 `package.json`에 둘 수 있다. 오버라이드가 여러 개 발견되면 병합되며, 디렉터리 트리에서 더 아래에 있는 설정이 우선한다.

단일 `package.json`의 오버라이드는 예를 들어 다음과 같다.

```json
  "jest": {
    "coverageThreshold": {
      "global": {
        "functions": 100,
        "lines": 100,
        "statements": 100
      }
    }
  },
```

### 추가 설정 옵션

내장 `@backstage/cli/config/jest` 설정을 쓸 때는 표준 Jest 옵션 외에 다음 옵션을 쓸 수 있다.

#### `rejectFrontendNetworkRequests` **[boolean]**

기본값: `false`

`true`로 설정하면 프론트엔드 패키지 테스트에서 네트워크 요청을 시도할 때 오류가 발생한다. 이 옵션은 루트 `package.json`에서만 설정할 수 있으며 모노레포의 모든 프론트엔드 패키지에 적용된다.

```json title="Example - in your root package.json"
  "jest": {
    "rejectFrontendNetworkRequests": true
  },
```

## 캐싱

캐싱은 Backstage 빌드 시스템 전반에서 최소한으로만 쓴다. 속도를 유지하기 위한 필수 요소가 아니라 성능을 조금 더 짜내는 수단으로 쓴다. 선택적으로 캐싱을 쓸 수 있는 곳은 다음과 같다.

- **TypeScript** - Backstage 프로젝트가 쓰는 기본 `tsconfig.json`은 `incremental`이 `true`로 설정되어 있어, 타입 검사 결과를 로컬에 캐싱한다. 다만 CI에서는 일반적으로 권장되지 않으며, `--incremental false`를 설정하는 `yarn tsc:full`을 쓰기를 권장한다.
- **테스트** - `backstage-cli repo test` 명령에는 성공한 테스트 결과를 캐싱하는 `--success-cache` 플래그가 있다. 캐싱은 패키지 수준에서 이루어지므로, 지난 테스트 실행 이후 변경되지 않았고 성공했던 패키지는 테스트를 건너뛴다. CI에서 쓰기를 권장하며 로컬 개발 중에는 권장하지 않는다.
- **린팅** - `backstage-cli repo lint` 명령에는 성공한 린트 결과를 캐싱하는 `--success-cache` 플래그가 있다. 캐싱은 패키지 수준에서 이루어지므로, 지난 린트 실행 이후 변경되지 않았고 성공했던 패키지는 린팅을 건너뛴다. CI에서 쓰기를 권장하며 로컬 개발 중에는 권장하지 않는다.
- **Webpack** - `BACKSTAGE_CLI_EXPERIMENTAL_BUILD_CACHE` 환경 변수로 프론트엔드 패키지 빌드의 실험적 캐싱을 켤 수 있다. Webpack 파일 시스템 캐시가 활성화된다.

<a id="debugging-jest-tests"></a>

### Jest 테스트 디버깅

단위 테스트 작업의 생산성을 위해서는 IDE에서 디버깅을 설정해 두는 것이 매우 중요하다. 문제의 근본 원인을 더 빨리 찾을 수 있다.

테스트를 순수한 `jest`만으로 실행할 수는 없다. `jest` 런타임이 제대로 동작하려면 모듈 트랜스폼 같은 요소가 갖춰져 있어야 하기 때문이다. 그래서 jest 실행을 감싸는 일은 이를 설정하는 방법을 아는 Backstage CLI에 맡긴다. 이렇게 하면 IDE에서 실행하는 테스트가 CI나 수동 명령줄 테스트 실행과 같은 방식으로 동작한다.

이를 염두에 두고, `backstage-cli`를 `jest` 대신 쓰면서 Backstage 컴포넌트의 `jest` 테스트를 실행하는 IDE 설정을 소개한다.

#### IntelliJ IDEA

1.  다음과 같이 Jest 설정 템플릿을 업데이트한다.

    1.  상단 패널에서 "Edit Configurations"를 클릭한다.
    2.  모달 대화 상자 왼쪽 아래 모서리의 "Edit configuration templates..." 링크를 클릭한다.
    3.  "Configuration file": 비워 둔다(`backstage-cli`가 설정을 추가한다).
    4.  "Node options": `--experimental-vm-modules`
    5.  "Jest package": `~/workspace/backstage/node_modules/@backstage/cli` - backstage cli 패키지의 위치.
    6.  "Working directory": `~/workspace/backstage`
    7.  "Jest Options": `repo test --runInBand --watch=false`

2.  현재 intellij에는 jest 테스트를 마우스 오른쪽 버튼으로 클릭해 "run"을 누르면 jest 설정 대신 playwright 실행 설정을 만드는 문제가 있다. [WEB-67720](https://youtrack.jetbrains.com/issue/WEB-67720/Jest-test-runs-as-playwright-test)을 참고한다.

    intellij 메인테이너가 이 문제를 해결할 때까지는 jest 설정을 직접 만든다. 다행히 intellij가 템플릿에서 설정을 미리 채워 준다. 테스트 파일 경로만 지정하면 된다. intellij가 파일 안의 테스트를 실행한 뒤에는 실행 패널에서 개별 테스트를 클릭해 다시 실행할 수 있으며, 이때는 intellij가 올바른 jest 실행 설정을 만든다.

#### VS Code

1. VS Code용 [Jest 확장](https://marketplace.visualstudio.com/items?itemName=Orta.vscode-jest)을 설치한다.
2. `.vscode` 폴더의 `settings.json`을 다음과 같이 업데이트한다.

```json
{
  "jest.jestCommandLine": "yarn test",
  // Backstage 메인 리포지터리처럼 큰 리포지터리에서는 감시 모드와
  // 첫 테스트 실행도 끄고, 수동 실행과 저장 시 실행만 남기는
  // 편이 좋다.
  "jest.runMode": "on-save"
}
```

3. `.vscode` 폴더의 `launch.json`에 VS Code 실행 설정을 추가한다.
   디버깅용 전체 설정은 다음과 같다.

```json
{
  "type": "node",
  "name": "vscode-jest-tests.v2",
  "request": "launch",
  "args": [
    "repo",
    "test",
    "--runInBand",
    "--watchAll=false",
    "--testNamePattern",
    "${jest.testNamePattern}",
    "--runTestsByPath",
    "${jest.testFile}"
  ],
  "console": "integratedTerminal",
  "internalConsoleOptions": "neverOpen",
  "program": "${workspaceFolder}/node_modules/@backstage/cli/bin/backstage-cli"
}
```

4. 이 설정은 "Run and Debug" 보기에서 수동으로 실행하는 용도가 아니다.
   대신 Jest 테스트 탐색기나 [테스트의 거터 메뉴](https://github.com/jest-community/vscode-jest#how-to-trigger-a-test-run)를 쓴다.

<a id="publishing"></a>

## 게시

패키지 게시는 Backstage 빌드 시스템에서 선택 사항이며, 레지스트리에 패키지를 게시하지 않는다면 신경 쓸 필요가 없다. 이 절의 문서 외에 [게시된 패키지의 메타데이터](../package-metadata.md#metadata-for-published-packages) 절도 꼭 읽는다.

패키지를 게시하려면 먼저 빌드해서 `dist` 폴더를 채워야 한다. Backstage 빌드 시스템은 로컬 개발과 특유의 TypeScript 및 번들링 구성에 맞게 최적화되어 있어서, 이 시점에 곧바로 패키지를 게시할 수는 없다. 패키지의 진입점이 아직 소스 파일을 가리키고 있는데, 게시되는 패키지에서는 `dist/`를 가리키게 해야 하기 때문이다.

이 문제를 우회하려고 Backstage CLI는 패키지를 게시용으로 준비하는 `prepack`과 `postpack` 명령을 제공한다. 이 스크립트는 패키지를 게시하기 전에 Yarn이 자동으로 실행한다.

`prepack` 명령은 `"publishConfig"`의 `"main"`, `"module"` 같은 진입점 필드를 가져와 `package.json` 최상위로 옮긴다. 덕분에 게시 중에는 `dist` 폴더 안의 원하는 파일을 가리킬 수 있다. `postpack` 명령은 이 변경을 되돌려 프로젝트를 깨끗하게 남겨 둔다.

다음은 아이소모픽 라이브러리 패키지의 일반적인 설정에서 발췌한 것이다.

```json
  "main": "src/index.ts",
  "types": "src/index.ts",
  "publishConfig": {
    "access": "public",
    "main": "dist/index.cjs.js",
    "module": "dist/index.esm.js",
    "types": "dist/index.d.ts"
  },
  "scripts": {
    "build": "backstage-cli package build",
    "lint": "backstage-cli package lint",
    "test": "backstage-cli package test",
    "clean": "backstage-cli package clean",
    "prepack": "backstage-cli package prepack",
    "postpack": "backstage-cli package postpack"
  },
  "files": ["dist"],
```

<a id="subpath-exports"></a>

## 서브패스 export

Backstage CLI는 `package.json`의 `"exports"` 필드로 서브패스 export 구현을 지원한다. 예를 들면 다음과 같다.

```json
  "name": "@backstage/plugin-foo",
  "exports": {
    ".": "./src/index.ts",
    "./components": "./src/components.ts",
  },
```

이렇게 하면 `src/index.ts`에서 내보낸 모든 것을 `@backstage/plugins-foo`로, `src/components.ts`는 `@backstage/plugins-foo/components`로 import할 수 있다. 패턴은 지원되지 않으므로 exports에 `*` 와일드카드를 쓸 수 없다.

Backstage CLI 빌드 시스템의 다른 부분과 마찬가지로 이 설정은 로컬 개발에 최적화되어 있으며, 그래서 `"exports"` 대상이 소스 파일을 직접 가리킨다. `package build` 명령은 `"exports"` 필드를 감지해 해당하는 `dist` 파일을 자동으로 생성하고, `prepublish` 명령은 `"exports"` 필드를 `dist` 파일을 가리키도록 다시 쓰며 하위 호환을 위한 폴더 기반 진입점도 생성한다.

`"exports"`와 잘 맞는 모듈 해석 모드가 아직 없으므로 TypeScript 지원은 현재 `typesVersions` 필드로 처리한다. `typesVersions`를 직접 작성할 수도 있지만 `migrate package-exports` 명령이 자동으로 생성하기도 한다.

기존 패키지에 서브패스 export를 추가하려면 원하는 `"exports"` 필드를 추가한 뒤 다음 명령을 실행한다.

```bash
yarn backstage-cli migrate package-exports
```
