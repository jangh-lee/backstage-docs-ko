---
title: 기능 플래그
slug: docs/frontend-system/building-plugins/feature-flags
description: 플러그인과 앱에서 기능 플래그를 정의하고 사용하는 방법
---

Backstage에서는 플러그인 안에서, 또는 애플리케이션을 만들 때 기능 플래그를 정의할 수 있다. 이를 이용하면 플러그인의 일부를 기능 플래그를 켠 개별 사용자에게만 제한할 수 있다.

이 페이지에서는 기능 플래그를 정의하고, 설정하고, 읽는 과정을 설명한다. 소프트웨어 템플릿에서 기능 플래그를 사용하는 방법을 찾는다면 [템플릿 작성](https://backstage.io/docs/features/software-templates/writing-templates#remove-sections-or-fields-based-on-feature-flags)을 참고한다.

## 기능 플래그 정의

### 플러그인에서

기능 플래그는 `createFrontendPlugin`의 `featureFlags` 옵션으로 선언한다.

```ts title="src/plugin.ts"
import { createFrontendPlugin } from '@backstage/frontend-plugin-api';

export const examplePlugin = createFrontendPlugin({
  pluginId: 'example',
  featureFlags: [
    {
      name: 'show-example-feature',
      description: 'Enables the new beta dashboard view',
    },
  ],
  extensions: [
    // ...
  ],
});
```

`description` 속성은 선택 사항이다. 제공하지 않으면 기본 메시지 "Registered in {pluginId} plugin"이 표시된다.

### 애플리케이션에서

애플리케이션에서 기능 플래그를 정의하려면 `createApp()` 함수 호출의
`featureFlags` 배열에 기능 플래그를 추가한다.

```ts title="packages/app/src/App.tsx"
import { createApp } from '@backstage/frontend-defaults';

const app = createApp({
  // ...
  featureFlags: [
    {
      name: 'tech-radar',
      description: 'Enables the tech radar plugin',
    },
  ],
  // ...
});
```

## 기능 플래그 활성화

기능 플래그는 기본적으로 꺼져 있으며, 개별 사용자가 Backstage 인터페이스에서 바꿀 수 있다. `Settings` > `Feature Flags` 페이지로 이동해 설정한다.

사용자의 선택은 사용자 브라우저의 로컬 스토리지에 저장된다. 기능 플래그를 바꾼 뒤 변경 사항을 보려면 페이지를 새로 고쳐야 할 수도 있다.

## 기능 플래그 상태 평가

[FeatureFlagsApi](https://backstage.io/api/stable/interfaces/_backstage_frontend-plugin-api.index.FeatureFlagsApi.html)로 기능 플래그를 조회할 수 있다.

```tsx
import { useApi, featureFlagsApiRef } from '@backstage/frontend-plugin-api';

function MyComponent() {
  const featureFlagsApi = useApi(featureFlagsApiRef);

  if (featureFlagsApi.isActive('show-example-feature')) {
    return <NewFeatureComponent />;
  }
  return <PreviousFeatureComponent />;
}
```
