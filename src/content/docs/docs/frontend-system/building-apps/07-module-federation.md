---
title: 모듈 페더레이션
slug: docs/frontend-system/building-apps/module-federation
description: Backstage에서 모듈 페더레이션 사용하기
---

## 소개

모듈 페더레이션(module federation)은 따로 빌드한 JavaScript 애플리케이션끼리 런타임에 코드와 의존성을 공유하게 해 주는 기능이다. Backstage의 모듈 페더레이션 지원으로 다음을 할 수 있다.

- 런타임에 원격 모듈을 불러오는 **모듈 페더레이션 호스트**로 프론트엔드 애플리케이션을 빌드한다
- 플러그인 하나 또는 여러 플러그인 묶음을 동적으로 불러올 수 있는 **모듈 페더레이션 리모트**로 패키징한다
- 호스트와 리모트 사이에 의존성을 효율적으로 공유해 코드 중복을 피한다

이 가이드는 Backstage에서 모듈 페더레이션 호스트와 리모트를 설정하고 빌드하는 방법, 그리고 표준 Module Federation Runtime API로 런타임에 모듈 페더레이션을 초기화하는 방법을 설명한다.

## 개요

### 모듈 페더레이션 호스트와 리모트

모듈 페더레이션 용어로는 다음과 같다.

- **호스트**: 원격 모듈을 불러와 사용하는 주 프론트엔드 애플리케이션. Backstage에서는 앱 패키지(보통 `packages/app`)다.
- **리모트**: 따로 빌드되어 런타임에 호스트가 불러올 수 있는 모듈. Backstage에서는 보통 모듈 페더레이션 리모트로 빌드한 플러그인 패키지다.

### 공유 의존성

모듈 페더레이션에서 중요한 부분은 **공유 의존성**이다. 호스트가 원격 모듈을 불러올 때, 싱글턴 의존성이 인스턴스를 하나만 갖도록 둘이 공통 의존성(React, React Router, Material-UI 등)을 공유해야 한다.

Backstage는 React, React Router, Material-UI 같은 흔한 패키지에 대한 기본 공유 의존성 목록을 제공한다. 빌드할 때 `version` 필드는 `package.json` 파일에서 자동으로 결정된다.

## 모듈 페더레이션 호스트 빌드

모듈 페더레이션 호스트는 주 프론트엔드 애플리케이션이다. Backstage 프론트엔드 애플리케이션에는 기본적으로 모듈 페더레이션 공유 의존성의 기본 목록이 들어 있다.

프론트엔드 애플리케이션을 빌드하고 번들링할 때 CLI는 자동으로 다음을 한다.

1. 모노레포 의존성을 기준으로 공유 의존성의 버전을 결정한다
2. 결정된 런타임 공유 의존성 목록을 담은 진입점을 프론트엔드 애플리케이션 번들에 추가한다

<a id="building-module-federation-remotes"></a>

## 모듈 페더레이션 리모트 빌드

플러그인 패키지를 모듈 페더레이션 리모트로 빌드하면 호스트 애플리케이션이 동적으로 불러올 수 있다.

### CLI 사용

플러그인을 모듈 페더레이션 리모트로 빌드하려면 `package build` 명령에 `--module-federation` 옵션을 쓴다.

```bash
cd plugins/my-plugin
yarn build --module-federation
```

### 빌드 결과물

플러그인을 모듈 페더레이션 리모트로 빌드할 때 CLI는 다음을 한다.

1. 모노레포 의존성을 기준으로 공유 의존성의 버전을 결정한다(Rspack/Webpack 모듈 페더레이션 플러그인이 자동으로 처리한다)
2. `dist` 폴더에 다음을 포함한 번들 애셋을 만든다
   - 모듈 페더레이션 매니페스트를 담은 `mf-manifest.json` 파일
   - 원격 모듈의 주 진입점인 `remoteEntry.js` 파일

## 런타임 사용

Backstage 앱에서 모듈 페더레이션을 쓰려면 공유 의존성 설정으로 Module Federation Runtime을 초기화해야 한다.

### 기본 사용법

앱에서 모듈 페더레이션을 초기화하고 원격 모듈을 불러오는 방법은 다음과 같다.

```typescript title="packages/app/src/moduleFederation.ts"
import {
  createInstance,
  ModuleFederation,
} from '@module-federation/enhanced/runtime';
import { loadModuleFederationHostShared } from '@backstage/module-federation-common';

export async function initializeModuleFederation(): Promise<ModuleFederation> {
  return createInstance({
    name: 'app',
    remotes: [
      {
        name: 'my_plugin',
        entry: 'http://localhost:3001/mf-manifest.json',
      },
    ],
    shared: await loadModuleFederationHostShared(),
  });
}

export async function loadRemote(
  instance: ModuleFederation,
  name: string,
): Promise<any> {
  return await instance.loadRemote<any>(name);
}
```

`loadModuleFederationHostShared` 함수는 모든 공유 의존성을 병렬로 불러와 Module Federation Runtime이 요구하는 형식으로 반환한다. 기본적으로 공유 의존성 중 하나라도 불러오지 못하면 예외를 던진다. 대신 `onError` 콜백을 넘겨 오류를 매끄럽게 처리할 수 있다.

```typescript
const shared = await loadModuleFederationHostShared({
  onError: error => console.error(error.message, error.cause),
});
```

### 피처 로더와 통합

표준 Module Federation 런타임 API는 아래 예시처럼 프론트엔드 피처 로더(feature loader)와 잘 맞물린다.

```typescript title="packages/app/src/loader.tsx"
import { createInstance } from '@module-federation/enhanced/runtime';
import { loadModuleFederationHostShared } from '@backstage/module-federation-common';
import { createFrontendFeatureLoader } from '@backstage/frontend-plugin-api';

export const moduleFederationLoader = createFrontendFeatureLoader({
  async loader() {
    const moduleFederationInstance = createInstance({
      name: 'app',
      remotes: [],
      shared: await loadModuleFederationHostShared(),
    });
    moduleFederationInstance.registerRemotes([
      {
        name: 'myFirstRemoteWith2ExposedModules',
        entry:
          'https://someCDN.org/myFirstRemoteWith2ExposedModules/mf-manifest.json',
      },
      {
        name: 'mySecondRemote',
        entry: 'https://someCDN.org/mySecondRemote/mf-manifest.json',
      },
    ]);
    const myFirstRemoteModule1 = await moduleFederationInstance.loadRemote<any>(
      'myFirstRemoteWith2ExposedModules/module1',
    );
    const myFirstRemoteModule2 = await moduleFederationInstance.loadRemote<any>(
      'myFirstRemoteWith2ExposedModules/module2',
    );
    const mySecondRemoteModule = await moduleFederationInstance.loadRemote<any>(
      'mySecondRemote',
    );
    return [
      myFirstRemoteModule1.default,
      myFirstRemoteModule2.default,
      mySecondRemoteModule.default,
    ];
  },
});

const app = createApp({
  features: [moduleFederationLoader],
});

export default app.createRoot();
```

표준 API와 별도로, 모듈 페더레이션 리모트를 더 간단하게 설정하는 방법도 제공할 계획이다.

또한 [`@backstage/frontend-dynamic-feature-loader`](https://github.com/backstage/backstage/blob/master/packages/frontend-dynamic-feature-loader/README.md) 패키지가 제공하는 [`dynamicFrontendFeaturesLoader`](https://github.com/backstage/backstage/blob/master/packages/frontend-dynamic-feature-loader/src/loader.ts)는 모듈 페더레이션 리모트를 동적 프론트엔드 플러그인으로 불러오는 통합 솔루션으로, 모듈 페더레이션 지원을 기반으로 한 피처 로더의 더 완전한 예시다.

## 기본 공유 의존성

기본 공유 의존성은 호스트와 리모트가 같다. 목록은 [`@backstage/module-federation-common`](https://github.com/backstage/backstage/blob/master/packages/module-federation-common/src/defaults.ts) 패키지에서 볼 수 있다.
