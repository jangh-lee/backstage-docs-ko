---
title: 기능 플래그
description: 기능 플래그를 정의하고 설정하고 읽는 과정을 설명한다.
---

:::caution[레거시 문서]

이 페이지는 **기존 프론트엔드 시스템** API(`@backstage/core-plugin-api`의 `createPlugin`, `@backstage/app-defaults`의 `createApp`)를 쓰는 기능 플래그를 설명한다. 새 프론트엔드 시스템 버전은 [기능 플래그](../frontend-system/building-plugins/09-feature-flags.md)를 참고한다. `FeatureFlagged` 컴포넌트와 `featureFlagsApiRef`는 두 시스템에서 같은 방식으로 동작한다.

:::

Backstage에서는 플러그인 안에서 또는 애플리케이션을 만들 때 기능 플래그를 정의할 수 있다. 이를 이용해 기능 플래그를 켠 개별 사용자에게만 플러그인의 일부를 제공하도록 제한할 수 있다.

이 페이지는 기능 플래그를 정의하고 설정하고 읽는 과정을 설명한다. 소프트웨어 템플릿에서 기능 플래그를 쓰려면 [템플릿 작성](https://backstage.io/docs/features/software-templates/writing-templates#remove-sections-or-fields-based-on-feature-flags)을 참고한다.

## 기능 플래그 정의

### 플러그인에서

플러그인에서 기능 플래그를 정의하려면 `featureFlags` 배열에 기능 플래그 이름을 넣는다.

```ts title="src/plugin.ts"
import { createPlugin } from '@backstage/core-plugin-api';

export const examplePlugin = createPlugin({
  // ...
  featureFlags: [
    {
      name: 'show-example-feature',
      description: 'Enables the new beta dashboard view',
    },
  ],
  // ...
});
```

`description` 프로퍼티는 선택 사항이다. 지정하지 않으면 기본 메시지인 "Registered in {pluginId} plugin"이 표시된다.

### 애플리케이션에서

애플리케이션에서 기능 플래그를 정의하려면 `createApp()` 함수 호출의 `featureFlags` 배열에 기능 플래그를 추가한다.

```ts title="packages/app/src/App.tsx"
import { createApp } from '@backstage/app-defaults';

const app = createApp({
  // ...
  featureFlags: [
    {
      // 플러그인에서 쓰는 기능 플래그에는 pluginId가 필요하다.
      // 플러그인이 아니라 애플리케이션에서 쓰는 기능 플래그는 pluginId를 비워 둘 수 있다.
      pluginId: '',
      name: 'tech-radar',
      description: 'Enables the tech radar plugin',
    },
  ],
  // ...
});
```

## 기능 플래그 활성화

기능 플래그의 기본값은 꺼짐이며, 사용자가 Backstage 화면에서 직접 바꿀 수 있다. `Settings` > `Feature Flags` 페이지로 이동해 설정한다.

사용자의 선택은 사용자의 브라우저 로컬 스토리지에 저장된다. 기능 플래그를 전환한 뒤에는 변경 사항을 보려면 페이지를 새로 고쳐야 할 수 있다.

## FeatureFlagged 컴포넌트

기능 플래그의 상태에 따라 콘텐츠를 제어하는 가장 쉬운 방법은 [FeatureFlagged](https://backstage.io/api/stable/functions/_backstage_core-app-api.FeatureFlagged.html) 컴포넌트를 쓰는 것이다.

```ts
import { FeatureFlagged } from '@backstage/core-app-api';

...

<FeatureFlagged with="show-example-feature">
  <NewFeatureComponent />
</FeatureFlagged>

<FeatureFlagged without="show-example-feature">
  <PreviousFeatureComponent />
</FeatureFlagged>
```

## 기능 플래그 상태 평가

[FeatureFlags Api](https://backstage.io/api/stable/interfaces/_backstage_core-plugin-api.index.FeatureFlagsApi.html)로 기능 플래그를 조회할 수도 있다.

```ts
import { useApi, featureFlagsApiRef } from '@backstage/core-plugin-api';

const featureFlagsApi = useApi(featureFlagsApiRef);
const isOn = featureFlagsApi.isActive('show-example-feature');
```
