---
title: 여러 위치에서 익스텐션 공유하기
slug: docs/frontend-system/architecture/sharing-extensions
description: 유틸리티 API로 앱의 여러 위치에서 익스텐션 공유하기
sidebar:
  label: 익스텐션 공유
---

어떤 플러그인은 앱 곳곳의 여러 위치에서 재사용할 수 있는 확장성을 제공해야 할 수 있다. 예를 들어 이 페이지에서 보여 주는 패턴에서는 플러그인이 위젯을 기여받아 여러 페이지에 렌더링하는 방식으로 확장 가능해진다. 이를 위해 권장하는 패턴은 익스텐션을 모아 플러그인이나 앱 전체에서 쓸 수 있게 하는 유틸리티 API를 쓰는 것이다.

## 개요

이 패턴은 유틸리티 API와 익스텐션 블루프린트를 조합해 다음을 한다.

1. 익스텐션 데이터 타입과 API 인터페이스 정의
2. 익스텐션을 만드는 블루프린트 제공
3. 익스텐션을 입력으로 모으는 유틸리티 API 익스텐션 생성
4. API로 익스텐션 소비

이 방식은 프론트엔드 시스템과 기본적으로 통합되므로, 익스텐션을 설정 가능하게 만들거나 익스텐션 포인트를 더 두는 등의 기능을 추가로 활용할 수 있다.

## 기본 패턴

다음 예제는 여러 페이지에 표시할 수 있는 위젯으로 이 패턴을 보여 준다. 하지만 이 패턴은 유연해서 다음이 필요한 여러 시나리오에 맞게 바꿔 쓸 수 있다.

- 같은 유형의 익스텐션을 여러 페이지나 뷰에서 공유
- 서드파티 플러그인이 결합도 낮은 방식으로 익스텐션을 기여하도록 허용
- 여러 출처의 비슷한 기능을 일관된 방식으로 집계

어떤 유형의 기능을 공유하든 핵심 개념은 같다.

### 1. 익스텐션 데이터 타입과 API 인터페이스 정의

먼저 플러그인의 `-react` 패키지(예: `backstage-plugin-foo-react`)에서 위젯 타입과 API 인터페이스를 정의한다.

```tsx title="in backstage-plugin-foo-react"
import { createApiRef } from '@backstage/frontend-plugin-api';
import { ComponentType } from 'react';

export interface FooWidgetProps {
  title: string;
}

// 각 위젯이 제공하는 데이터를 정의한다. 컴포넌트처럼 큰 기능은 지연 로딩을 쓰는 것이 좋다
export interface FooWidget {
  title: string;
  size: 'small' | 'medium' | 'large';
  loader: () => Promise<ComponentType<FooWidgetProps>>;
}

// API 인터페이스를 정의한다
export interface FooWidgetsApi {
  getWidgets(): FooWidget[];
}

// API 참조를 만든다
export const fooWidgetsApiRef = createApiRef<FooWidgetsApi>({
  id: 'plugin.foo.widgets',
});
```

### 2. 익스텐션을 만드는 블루프린트 제공

다음으로, 역시 `-react` 패키지(예: `backstage-plugin-foo-react`)에서 익스텐션을 만드는 블루프린트를 만든다. 이 블루프린트는 내부 데이터 참조를 만들고 `dataRefs` 속성으로 노출한다. 다른 플러그인이 쓸 수 있도록 이 블루프린트를 내보낸다.

```tsx title="in backstage-plugin-foo-react"
import {
  createExtensionBlueprint,
  createExtensionDataRef,
  ExtensionBoundary,
} from '@backstage/frontend-plugin-api';

const fooWidgetDataRef = createExtensionDataRef<FooWidget>().with({
  id: 'foo.widget',
});

export const FooWidgetBlueprint = createExtensionBlueprint({
  kind: 'foo-widget',
  // 이 블루프린트로 만든 익스텐션을 다음 단계에서 만들 API 익스텐션에 연결한다
  attachTo: { id: 'api:foo/widgets', input: 'widgets' },
  output: [fooWidgetDataRef],
  *factory(params: FooWidget, { node }) {
    yield fooWidgetDataRef({
      title: params.title,
      size: params.size,
      loader: ExtensionBoundary.lazyComponent(node, params.loader),
    });
  },
  dataRefs: {
    widget: fooWidgetDataRef,
  },
});
```

### 3. 익스텐션을 모으는 유틸리티 API 익스텐션 생성

주 플러그인 패키지(예: `backstage-plugin-foo`)에서 위젯을 입력으로 모으는 유틸리티 API 익스텐션을 만든다. 여기서는 `FooWidgetBlueprint.dataRefs.widget`으로 블루프린트의 데이터 참조를 가져온다는 점에 주목하자.

```tsx title="in backstage-plugin-foo"
import {
  ApiBlueprint,
  createExtensionInput,
} from '@backstage/frontend-plugin-api';
import {
  FooWidgetBlueprint,
  fooWidgetsApiRef,
} from 'backstage-plugin-foo-react';

export const FooWidgetsApiExtension = ApiBlueprint.makeWithOverrides({
  name: 'widgets',
  inputs: {
    widgets: createExtensionInput([FooWidgetBlueprint.dataRefs.widget]),
  },
  factory(originalFactory, { inputs }) {
    // 입력에서 모든 위젯을 모아 API 구현에 넘긴다
    const widgets = inputs.widgets.map(w =>
      w.get(FooWidgetBlueprint.dataRefs.widget),
    );

    return originalFactory(defineParams =>
      defineParams({
        api: fooWidgetsApiRef,
        deps: {},
        factory: () => ({
          getWidgets: () => widgets,
        }),
      }),
    );
  },
});
```

이제 다른 플러그인은 `-react` 패키지에서 블루프린트를 가져와, API가 모을 위젯 익스텐션을 만들 수 있다.

```tsx title="in a consuming plugin"
import { FooWidgetBlueprint } from 'backstage-plugin-foo-react';

const barWidgetExtension = FooWidgetBlueprint.make({
  name: 'bar',
  params: {
    title: 'Bar Widget',
    size: 'small',
    loader: () => import('./components/BarWidget').then(m => m.BarWidget),
  },
});

const bazWidgetExtension = FooWidgetBlueprint.make({
  name: 'baz',
  params: {
    title: 'Baz Widget',
    size: 'medium',
    loader: () => import('./components/BazWidget').then(m => m.BazWidget),
  },
});
```

### 4. API로 익스텐션 소비

이제 유틸리티 API를 소비하는 여러 방법 중 아무것으로나 위젯을 소비할 수 있다. 예를 들어 컴포넌트에서는 다음과 같이 위젯에 접근한다.

```tsx title="in backstage-plugin-foo"
import { useApi } from '@backstage/frontend-plugin-api';
import { fooWidgetsApiRef } from 'backstage-plugin-foo-react';
import { Suspense, lazy } from 'react';

export function FooPageContent() {
  const widgetsApi = useApi(fooWidgetsApiRef);
  const widgets = widgetsApi.getWidgets();

  return; // 위젯을 불러와 렌더링한다 ...
}
```

유틸리티 API 소비에 대한 자세한 내용은 [유틸리티 API 소비하기](../utility-apis/03-consuming.md) 페이지를 참고한다.
