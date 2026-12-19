---
title: 패키지 메타데이터
description: Backstage 생태계에서 잘 알려진 패키지 메타데이터 필드 목록.
---

`package.json` 파일은 JavaScript 패키지의 메타데이터를 담은 JSON 파일이다. [Node.js 표준](https://nodejs.org/api/packages.html)이며 [NPM 생태계](https://docs.npmjs.com/cli/v10/configuring-npm/package-json)에서 확장되었고, NPM이나 비슷한 패키지 레지스트리에 게시하는 모든 패키지에 필요하다.

## 잘 알려진 메타데이터 필드

이 절은 Backstage 생태계에서 중요한 역할을 하는, 잘 알려진 `package.json` 메타데이터 필드를 설명한다.

[NPM이 정의한 모든 필드](https://docs.npmjs.com/cli/v10/configuring-npm/package-json)는 Backstage 생태계에서도 그대로 쓴다. 아래 목록에는 추가 정보가 있는 표준 필드만 포함한다.

### `name`

[NPM](https://docs.npmjs.com/cli/v10/configuring-npm/package-json#name)이 정의한 패키지 이름이다. Backstage 생태계에 게시하는 패키지에는 다음 이름 규칙을 적극 권장한다.

먼저 조직이나 패키지 모음에 고유하면서 Backstage 생태계에 속함을 나타내는 패키지 이름 접두사를 고른다. 예를 들면 `@example/backstage`, `@example-backstage/`, `example-backstage`가 있다. 게시하는 모든 패키지는 플러그인에 속하는지와 관계없이 이 접두사를 써야 한다.

플러그인에 속하지 않는 패키지는 접두사에 설명하는 이름을 붙여 쓴다. 예를 들면 `@example/backstage-components`, `@example/backstage-foo-client`가 있다.

플러그인 패키지는 플러그인 ID도 정하고, 접두사에 `plugin-<pluginId>`를 붙인 다음 패키지 역할에 따른 접미사를 덧붙인다.

- `<prefix>-plugin-<pluginId>`: 플러그인의 주 프론트엔드 코드.
- `<prefix>-plugin-<pluginId>-module-<name>`: 프론트엔드 플러그인 패키지와 관련된 선택적 모듈.
- `<prefix>-plugin-<pluginId>-backend`: 플러그인의 주 백엔드 코드.
- `<prefix>-plugin-<pluginId>-backend-module-<name>`: 백엔드 플러그인 패키지와 관련된 선택적 모듈.
- `<prefix>-plugin-<pluginId>-react`: 플러그인 자체와 서드파티 프론트엔드 플러그인·모듈이 함께 의존할 수 있는 공유 위젯, 훅 등.
- `<prefix>-plugin-<pluginId>-node`: 플러그인 백엔드 자체와 서드파티 백엔드 플러그인·모듈이 함께 의존할 수 있는 백엔드용 유틸리티.
- `<prefix>-plugin-<pluginId>-common`: 위의 모든 패키지와 서드파티 플러그인·모듈이 의존할 수 있는, 플랫폼에 구애받지 않는 모델, 클라이언트, 유틸리티를 담은 아이소모픽 패키지.

예를 들어 `poetry` 플러그인의 프론트엔드 패키지는 `@example/backstage-plugin-poetry`, 같은 플러그인의 백엔드 패키지는 `@example/backstage-plugin-poetry-backend`라고 할 수 있다.

프로젝트에 속하지 않은 기존 패키지용 모듈을 만든다면, 같은 접두사에 그 모듈이 속한 패키지의 플러그인 ID를 붙여 쓴다. 예를 들어 `@backstage/plugin-catalog-backend`용 poetry 프로바이더 모듈을 만든다면 `@example/backstage-plugin-catalog-backend-module-poetry-provider`라고 할 수 있다.

### `repository`

[NPM](https://docs.npmjs.com/cli/v10/configuring-npm/package-json#repository)이 정의한 패키지 소스 코드의 위치다.

이 필드는 `backstage-cli repo fix --publish` 명령으로 생성할 수 있다. 워크스페이스 루트의 `package.json`에 `repository` 필드가 명시되어 있기만 하면 된다.

### `engines`

[NPM](https://docs.npmjs.com/cli/v10/configuring-npm/package-json#engines)이 정의한, 패키지가 지원하는 런타임 버전이다. 패키지 매니저는 이 값으로 지원하지 않는 Node.js 버전에서의 설치를 경고하거나 거부한다.

보통 패키지마다 이 필드를 설정할 필요는 없다. Node.js에서 실행되는 패키지는 게시용으로 패킹할 때, 자체 `engines`를 선언하지 않았다면 워크스페이스 루트 `package.json`의 `engines` 필드를 상속한다. `frontend`, `web-library`, `frontend-plugin`, `frontend-plugin-module` 역할의 프론트엔드 패키지는 상속하지 않는다. `engines` 필드가 없는 패키지를 게시하려면 이 필드를 빈 객체로 설정한다. 상속한 `node` 엔진에서 가장 높은 메이저 버전의 캐럿 범위는 상한이 없는 범위로 넓어진다. 예를 들어 루트의 `node` 엔진이 `^24.15.0 || ^26.13.0`이면 `^24.15.0 || >=26.13.0`으로 게시된다. 이렇게 하면 지원하는 각 릴리스 라인의 최소 버전은 강제하면서 앞으로 나올 Node.js 릴리스는 거부하지 않는다. 가장 높은 메이저 버전의 범위가 캐럿 범위가 아니면(예: 이미 상한이 없는 범위인 경우) `node` 엔진은 그대로 게시된다. 워크스페이스 루트에 `engines` 필드가 없으면 아무것도 추가하지 않는다.

### `main`

[NPM](https://docs.npmjs.com/cli/v10/configuring-npm/package-json#main)이 정의한 패키지의 주 진입점이다. 표준 Backstage 설정에서는 로컬 개발용 진입점, 보통 `src/index.ts`를 가리켜야 한다. 이 필드는 `module`, `types` 같은 다른 진입점 필드와 함께 배포용으로 패키징할 때 다시 쓰인다. 이 과정은 [게시](./cli/02-build-system.md#publishing) 절에서 자세히 볼 수 있고, [백엔드 프로덕션 빌드](./cli/02-build-system.md#backend-production)에도 사용된다.

### `exports`

[Node.js](https://nodejs.org/api/packages.html#exports)가 정의한 패키지의 exports다. 이 필드는 패키지의 진입점을 정의하는 데 쓴다. 다른 진입점 필드와 마찬가지로 exports도 로컬 개발용 진입점을 가리켜야 하며, 배포용으로 패키징할 때 다시 쓰인다. 자세한 내용은 [서브패스 export](./cli/02-build-system.md#subpath-exports) 절을 참고한다.

### `typesVersions`

이 필드는 [TypeScript](https://www.typescriptlang.org/docs/handbook/declaration-files/publishing.html#version-selection-with-typesversions)가 정의한, 패키지의 버전별 타입 진입점을 지정하는 데 쓰며 `exports` 필드에 대응하는 역할을 한다. TypeScript는 `exports` 필드의 타입 선언도 지원하지만, 그러려면 `tsconfig.json`의 `moduleResolution` 옵션이 `node16`이나 `bundler`여야 한다. Backstage 생태계는 현재 이 설정을 지원하지 않는다.

이 필드는 `backstage-cli repo fix` 명령으로 생성할 수 있다. 먼저 `exports` 필드가 소스 파일을 가리키도록 채우면 이를 바탕으로 `typesVersions`를 생성한다.

### `sideEffects`

이 필드는 패키지를 프론트엔드 빌드에 번들링할 때 트리 셰이킹으로 사용하지 않는 코드를 제거해도 안전한지 선언한다. 예를 들어 [WebPack](https://github.com/backstage/backstage/blob/8d5cdb5d536cc8eb444da4b57dca4e36716f4535/plugins/auth-backend-module-google-provider/config.d.ts#L22)이 정의한다.

이 필드는 `backstage-cli repo fix` 명령으로 생성할 수 있다. Backstage 프론트엔드 패키지는 일반적으로 부수 효과가 없어야 하므로 모든 프론트엔드 패키지에 기본값 `false`로 설정된다. 패키지에 부수 효과가 있다면 이 필드를 명시적으로 `true`로 설정할 수 있다.

### `scripts`

[NPM](https://docs.npmjs.com/cli/v10/configuring-npm/package-json#scripts)이 정의한 패키지 스크립트다. Backstage CLI는 표준 스크립트 모음을 제공하며, 자세한 내용은 [빌드 시스템](./cli/02-build-system.md) 절에서 볼 수 있다. 전체 스크립트 목록은 다음과 같다.

```js
"scripts": {
  "start": "backstage-cli package start",
  "build": "backstage-cli package build",
  "lint": "backstage-cli package lint",
  "test": "backstage-cli package test",
  "clean": "backstage-cli package clean",
  "prepack": "backstage-cli package prepack",
  "postpack": "backstage-cli package postpack"
}
```

### `configSchema`

[설정 정의하기](../conf/defining.md) 절에서 설명한 패키지의 Backstage 설정 스키마다.

### `backstage`

이 필드는 Backstage 고유 메타데이터 필드의 모음이다. 모든 Backstage 패키지에 필요하며, 이 필드를 정의한 패키지는 모두 Backstage 생태계에 속한 것으로 본다. 이 모음의 하위 필드는 모두 아래에 정의되어 있다.

### `backstage.role`

이 필드는 Backstage 생태계에서 패키지의 역할을 정의한다. 빌드 과정과 런타임 동작에 모두 영향을 줄 수 있으며, 패키지를 쓰는 쪽에 의도한 사용 방식을 알려 준다. 이 필드는 [패키지 역할](./cli/02-build-system.md#package-roles) 절에서 자세히 볼 수 있다.

### `backstage.pluginId`

플러그인에 속한 모든 패키지는 이 필드를 플러그인 ID로 설정해야 한다. 패키지 구현에서 `createPlugin`, `createBackendPlugin`, `createBackendModule` 함수에 전달하는 ID와 같다. [name](#name) 절에서 설명한 ID와도 같다.

이 필드는 `backstage-cli repo fix --publish` 명령으로 생성할 수 있다. 플러그인 ID는 패키지 [이름](#name)과 [역할](#backstagerole)에서 추론한다. 패키지 이름에 `plugin-*`가 있어도 실제로는 플러그인에 속하지 않는다면 이 필드를 명시적으로 `null`로 설정할 수 있다.

이 필드가 있는지는 패키지를 게시용으로 준비하는 `backstage-cli package prepack` 명령이 확인한다. 이 요구 사항은 [게시 패키지의 메타데이터](#metadata-for-published-packages) 절에서 자세히 볼 수 있다.

### `backstage.features`

이 필드는 패키지가 내보내는 Backstage 기능을 어디서 찾을 수 있는지 선언한다. `exports` 필드와 비슷하게, 기능 export 경로를 기능 유형에 대응시킨 맵이다.

```js title="Example usage of the backstage.features field"
{
  "name": "@backstage/plugin-catalog",
  "backstage": {
    "features": {
      "./alpha": "@backstage/FrontendPlugin"
    }
  }
}
```

이 필드는 패키지를 게시할 때 `backstage-cli package prepack` 명령이 자동으로 생성하므로 리포지터리에 커밋할 필요가 없다.

직접 만든 도구로 패키지를 게시한다면 다음 기능 유형을 사용해 이 필드를 수동으로 채워야 한다.

- `@backstage/BackendFeature`
- `@backstage/FrontendPlugin`
- `@backstage/FrontendModule`
- `@backstage/FrontendFeatureLoader`

기능 유형은 [백엔드 시스템](../backend-system/architecture/01-index.md)과 [프론트엔드 시스템](../frontend-system/architecture/00-index.md) 문서에서 자세히 볼 수 있다.

### `backstage.pluginPackages`

플러그인에 속한 모든 패키지는 이 필드를 같은 플러그인에 직접 속한 모든 패키지의 목록으로 설정해야 한다. 여기에는 프론트엔드와 백엔드 플러그인 패키지와 관련 라이브러리가 포함되며 모듈은 포함되지 않는다.

이 필드는 `backstage-cli repo fix --publish` 명령으로 생성할 수 있다. 워크스페이스에서 [플러그인 ID](#backstagepluginid)가 같은 모든 패키지를 나열한다.

이 필드가 있는지는 패키지를 게시용으로 준비하는 `backstage-cli package prepack` 명령이 확인한다. 이 요구 사항은 [게시 패키지의 메타데이터](#metadata-for-published-packages) 절에서 자세히 볼 수 있다.

```js title="Example usage of the backstage.pluginPackages field"
{
  "name": "@backstage/plugin-catalog",
  "backstage": {
    "role": "frontend-plugin",
    "pluginId": "catalog",
    "pluginPackages": [
      "@backstage/plugin-catalog",
      "@backstage/plugin-catalog-backend",
      "@backstage/plugin-catalog-common",
      "@backstage/plugin-catalog-node",
      "@backstage/plugin-catalog-react"
    ]
  }
  ...
}
```

### `backstage.pluginPackage`

플러그인의 모든 모듈 패키지는 이 필드를 그 모듈이 속한 플러그인 패키지의 [이름](#name)으로 설정해야 한다.

이 필드는 `backstage-cli repo fix --publish` 명령으로 생성할 수 있다. 같은 워크스페이스에서 [플러그인 ID](#backstagepluginid)가 일치하는 패키지를 찾고, `catalog`, `auth`, `scaffolder` 같은 코어 기능 플러그인 ID의 패키지 이름도 알고 있다. 패키지 이름을 추론할 수 없으면 직접 지정해야 한다.

이 필드가 있는지는 패키지를 게시용으로 준비하는 `backstage-cli package prepack` 명령이 확인한다. 이 요구 사항은 [게시 패키지의 메타데이터](#metadata-for-published-packages) 절에서 자세히 볼 수 있다.

```js title="Example usage of the backstage.pluginPackage field"
{
  "name": "@backstage/plugin-catalog-backend-module-github",
  "backstage": {
    "role": "backend-plugin-module",
    "pluginId": "catalog",
    "pluginPackage": "@backstage/plugin-catalog-backend"
  }
  ...
}
```

### `backstage.peerModules`

플러그인 패키지에서 이 선택 필드는 플러그인 간 통합을 위해 이 플러그인과 함께 설치해야 하는 모듈을 선언한다. 피어 모듈의 대상 플러그인이 Backstage 설치에 있다면 보통 그 피어 모듈도 설치해야 한다.

예를 들어 `@backstage/plugin-scaffolder-backend`를 쓴다면 스캐폴더 엔티티 템플릿의 카탈로그 지원을 켜기 위해 `@backstage/plugin-catalog-backend-module-scaffolder-entity-model`도 설치해야 한다. 스캐폴더 플러그인은 이 관계를 `peerModules`로 선언한다.

이 필드는 특정 모듈을 정확히 지정할 수 있도록 전체 패키지 이름을 사용한다. 이 필드는 플러그인 패키지(`backend-plugin` 또는 `frontend-plugin` 역할)에서만 쓸 수 있다.

```js title="Example usage of the backstage.peerModules field"
{
  "name": "@backstage/plugin-scaffolder-backend",
  "backstage": {
    "role": "backend-plugin",
    "pluginId": "scaffolder",
    "peerModules": [
      "@backstage/plugin-catalog-backend-module-scaffolder-entity-model"
    ]
  }
  ...
}
```

플러그인 하나가 피어 모듈을 여러 개 선언할 수 있다.

```js title="Example of multiple peer modules"
{
  "name": "@example/plugin-catalog-backend",
  "backstage": {
    "role": "backend-plugin",
    "pluginId": "catalog",
    "peerModules": [
      "@example/plugin-search-backend-module-catalog",
      "@example/plugin-explore-backend-module-catalog"
    ]
  }
  ...
}
```

### `backstage.moved`

이 필드는 패키지의 이름이 바뀌어 새 위치로 옮겨졌음을 나타낸다. Backstage CLI가 이 필드를 인식하며, 버전 올리기 명령이 자동으로 새 패키지를 쓰도록 바꾼다. 이 필드의 값은 새 패키지 이름이어야 한다.

```js title="Example usage of the backstage.moved field"
{
  "name": "@backstage/plugin-azure-devops",
  "backstage": {
    "moved": "@backstage-community/plugin-azure-devops"
  }
  ...
}
```

### `backstage.inline`

`true`로 설정하면 이 모노레포 패키지는 비공개이며, 의존성으로 취급하지 않고 이를 의존하는 패키지에 인라인으로 포함해야 함을 나타낸다. 사실상 인라인 패키지에서 가져오는 코드를 모두 사용하는 패키지마다 한 번씩 복사한다는 뜻이다.

이 플래그는 Backstage CLI의 빌드 방식, `@backstage/eslint-plugin`이 패키지 의존성을 린트하는 방식, `@backstage/repo-tools`가 패키지를 다루는 방식 등 Backstage 도구의 여러 부분에 영향을 준다.

`backstage.inline` 필드는 주로 메인 Backstage 리포지터리에서 Backstage 코어 프레임워크를 구현하는 데 도움을 주려는 것이지만 다른 프로젝트에서도 쓸 수 있다.

인라인 패키지는 게시하면 안 되므로, 이 플래그를 설정하려면 최상위 `private` 필드도 설정해야 한다.

```js title="Example usage of the backstage.moved field"
{
  "name": "@internal/utils",
  "backstage": {
    "inline": true
  }
  ...
}
```

<a id="metadata-for-published-packages"></a>

## 게시 패키지의 메타데이터

Backstage CLI로 패키지를 게시할 때는 패키지가 Backstage 생태계에 맞게 올바르게 설정되었는지 여러 메타데이터 검사를 수행한다. 이 검사는 패키지를 게시용으로 준비하는 `backstage-cli package prepack` 명령이 수행한다. 이 검사는 `backstage-cli repo fix --publish` 명령으로 따로 확인할 수도 있으며, 필요한 메타데이터는 대부분 자동으로 생성할 수 있다. 그러므로 Backstage 패키지를 게시하는 모든 프로젝트에서는 `fix` 명령 실행을 워크플로의 일부로 삼는 것이 중요하다.

이를 설정하려면 워크스페이스의 루트 `package.json`에 다음 스크립트를 추가하기를 권장한다.

```js
{
  "scripts": {
    "fix": "backstage-cli repo fix --publish"
  }
}
```

이렇게 하면 리포지터리에서 작업하는 누구나 `yarn fix`를 실행해 워크스페이스의 모든 패키지를 검사하고 갱신할 수 있다.

또한 CI 파이프라인에 처리되지 않은 수정이 없는지 확인하는 검사를 추가해야 한다. `--check` 플래그를 붙여 명령을 호출하면 되며, GitHub Actions에서는 다음과 같다.

```yaml
- name: check for missing repo fixes
  run: yarn fix --check
```

마지막으로 Husky나 다른 pre-commit 훅을 쓴다면, 커밋하기 전에 fix 명령을 실행하는 훅을 설정할 수도 있다.

```js
{
  "lint-staged": {
    "package.json": [
      "yarn fix"
    ]
  }
}
```
