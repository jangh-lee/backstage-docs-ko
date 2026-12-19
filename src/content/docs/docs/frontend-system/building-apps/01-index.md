---
title: 프론트엔드 앱 만들기
slug: docs/frontend-system/building-apps
description: 새 프론트엔드 시스템으로 프론트엔드 앱 만들기
sidebar:
  label: 개요
---

자신의 Backstage 프로젝트를 빠르게 준비하려면 Backstage 앱을 만들면 된다.

Backstage 앱은 자신의 환경에서 Backstage를 실행하는 데 필요한 모든 것이 들어 있는 모노레포 구성이다.

<a id="creating-a-new-app"></a>

## 새 앱 만들기

새 Backstage 앱을 만들 때는 `@backstage/create-app` 명령줄 도구를 쓰는 것을 권장하며, 이 패키지는 `npx`로 실행하는 것이 가장 쉽다.

:::note
create-app CLI에는 지원되는 Node.js 릴리스가 필요하다. 자세한 내용은 [사전 요구 사항 문서](../../getting-started/index.md)를 참고한다.
:::

```sh
# 아래 명령은 현재 폴더 안에 Backstage 앱을 만든다.
# 앱 폴더 이름은 프롬프트에서 입력한 이름이 된다.
npx @backstage/create-app@latest
```

이 명령은 새 프론트엔드 시스템을 쓰는 Backstage 앱을 만들며, 새 프론트엔드 시스템은 아래 절에서 자세히 설명한다.

<a id="the-app-instance"></a>

## 앱 인스턴스

프론트엔드 앱의 시작점은 `createApp` 함수이며, 이 함수는 옵션 객체 하나를 유일한 파라미터로 받는다. 이 함수는 `@backstage/frontend-defaults`에서 import하며, 앱을 만드는 데 쓰는 공통 API도 대부분 이 패키지에 있다.

최소한의 앱은 다음과 같이 만든다.

```tsx title="in src/index.ts"
import ReactDOM from 'react-dom/client';
import { createApp } from '@backstage/frontend-defaults';
import catalogPlugin from '@backstage/plugin-catalog/alpha';
import '@backstage/ui/css/styles.css';

// 앱 인스턴스를 만든다
const app = createApp({
  // 플러그인 같은 사용자 정의 기능을 명시적으로 설치할 수 있지만, 보통은
  // `app-config.yaml`에서 `app.packages`를 사용자 정의하지 않는 한 자동으로 발견된다.
  features: [catalogPlugin],
});

// 앱 전체를 렌더링하는 React 요소를 만든다
const root = app.createRoot();

// 다른 React 앱과 마찬가지로 루트 요소가 필요하다. 서버 사이드 렌더링은 쓰지 않는다.
const rootEl = document.getElementById('root')!;

ReactDOM.createRoot(rootEl).render(root);
```

`createRoot`는 React가 렌더링하는 루트 요소를 반환한다는 점에 유의한다. 위 예제는 catalog 플러그인을 설치하고, `createApp` 함수에 `features` 배열 말고는 옵션을 넘기지 않으므로 앱의 기본 설정을 사용한다.

Backstage 애플리케이션에 기본으로 설치되는 항목은 [내장 익스텐션](#customize-or-override-built-in-extensions) 절에서 확인한다.

전체 앱이 확정되기 전에 앱 트리에 접근해야 하는 고급 부트스트랩 흐름은 [단계별로 앱 준비하기](../architecture/10-app.md#preparing-an-app-in-phases)를 참고한다.

<a id="configure-your-app"></a>

## 앱 설정하기

### 외부 라우트 바인딩

서로 다른 플러그인의 라우트를 연결하려면 이 설정이 필요하다. 설정 파일이나 코드로 할 수 있으며, 방법은 [이](https://backstage.io/docs/frontend-system/architecture/routes#binding-external-route-references) 페이지를 참고한다.

### 플러그인 설치

플러그인은 보통 앱 패키지의 의존성으로 추가하고, 기능 디스커버리(discovery)가 자동으로 감지하게 하는 방식으로 설치한다. 플러그인을 수동으로 설치하는 방법이나 어떤 패키지를 발견할지 제어하는 방법을 포함해 동작 방식은 [플러그인 설치](./05-installing-plugins.md)를 참고한다.

### 익스텐션 개별 설정

`app-config.yaml` 설정 파일에서 익스텐션을 개별적으로 활성화, 비활성화, 설정할 수 있다. 앱 익스텐션을 어떻게 맞춤 설정할 수 있는지 알아보려면 [내장 익스텐션](./03-built-in-extensions.md) 문서를 본다. 플러그인 맞춤 설정은 각 플러그인의 README 파일에 있는 안내를 읽는 것을 권장한다.

<a id="customize-or-override-built-in-extensions"></a>

### 내장 익스텐션 사용자 정의 또는 오버라이드

이전에는 `App.tsx` 코드에서 애플리케이션 라우트, 컴포넌트, API, 사이드바 등을 사용자 정의했다. 이제는 코드를 덜 쓰고 대신 익스텐션을 더 설치해 Backstage 인스턴스를 사용자 정의하는 방식으로 같은 일을 할 수 있게 하려 한다. 애플리케이션을 사용자 정의하고 확장하는 데 쓸 수 있는 일반적인 익스텐션 종류 목록은 [익스텐션 블루프린트](../building-plugins/03-common-extension-blueprints.md) 절을 참고한다.

## 코드로 앱을 더 세밀하게 사용자 정의하기

### 기능 수동 설치

대부분의 플러그인은 [기능 디스커버리](./05-installing-plugins.md#feature-discovery)로 자동 설치된다. 애플리케이션을 빌드할 때 `@backstage/cli`를 쓰지 않거나, 기능을 앱 패키지의 로컬 모듈에 정의해서 패키지가 자동으로 발견되지 않는다면 수동으로 설치해야 한다. 기능을 수동으로 설치하려면 기능을 import해서 `createApp` 함수에 넘겨야 한다.

```tsx title="packages/app/src/App.tsx"
import { createApp } from '@backstage/frontend-defaults';
// 이 플러그인은 앱 안의 로컬 모듈로 만들었다
import { somePlugin } from './plugins';

const app = createApp({
  features: [somePlugin],
});

export default app.createRoot();
```

:::note
features 배열에 오버라이드를 넘길 수도 있다. 자세한 내용은 [익스텐션 오버라이드](../architecture/25-extension-overrides.md) 문서를 참고한다.
:::

### 비동기 피처 로더 사용

`createApp` 함수에 기능을 넘기기 전에 비동기 작업을 해야 한다면, [피처 로더(feature loader)](https://backstage.io/api/stable/functions/_backstage_frontend-plugin-api.index.createFrontendFeatureLoader.html) 객체를 정의해 `features` 옵션에 넘긴다.

```tsx title="packages/app/src/App.tsx"
import { createApp } from '@backstage/frontend-defaults';

const app = createApp({
  features: {
    getLoaderName: () => '<your-custom-features-loader-name>',
    // options 파라미터에 config API 참조가 들어 있다
    load: async _options => {
      // 지연 로드한 플러그인과 오버라이드 배열을 반환한다
      // 모듈 페더레이션에 유용할 수 있다
      return import('./features').then(m => m.default);
    },
  },
});

export default app.createRoot();
```

### 설정 파일 지연 로드

백엔드 서버에서 설정을 로드하고 싶은 경우도 있다. 이때는 `createApp` 함수를 호출할 때 `configLoader` 옵션에 콜백을 넘기면 된다. 이 콜백은 config 객체가 담긴 객체의 프로미스를 반환해야 한다.

```tsx title="packages/app/src/App.tsx"
import { createApp } from '@backstage/frontend-defaults';
import { getConfigFromServer } from './utils';

// 앱 설정을 지연 로드하는 예
const app = createApp({
  // Promise<{ config: ConfigApi }>를 반환한다
  configLoader: async () => {
    // 서버에서 config 객체를 가져오는 비동기 유틸리티 메서드를 호출한다
    const config = await getConfigFromServer();
    // 반환하기 전에 config 객체를 자유롭게 가공해도 된다
    // 흔한 예로 실행 환경에 따라 설정을 조건부로 수정할 수 있다
    return { config };
  },
});

export default app.createRoot();
```

### 익스텐션 팩토리 미들웨어

`advanced.extensionFactoryMiddleware` 옵션을 쓰면 익스텐션이 인스턴스화될 때
익스텐션 데이터를 검사하거나 수정할 수 있다. 이 옵션은 미들웨어 함수 하나나
미들웨어 함수 배열을 받는다.

예를 들어 앱 시작 문제를 해결하는 동안 각 익스텐션의 출력을 로그로 남길 수 있다.

```tsx title="packages/app/src/App.tsx"
import { createApp } from '@backstage/frontend-defaults';

const app = createApp({
  advanced: {
    extensionFactoryMiddleware(originalFactory, { node }) {
      const output = originalFactory();
      console.debug(`Extension '${node.spec.id}' output:`, [...output]);
      return output;
    },
  },
});

export default app.createRoot();
```

미들웨어는 `originalFactory()`를 호출해 익스텐션을 인스턴스화하고 그 출력을 반환한다.
이 예제는 익스텐션이 앱에 제공하는 내용을 바꾸지 않고 데이터만 로그로 남긴다.
