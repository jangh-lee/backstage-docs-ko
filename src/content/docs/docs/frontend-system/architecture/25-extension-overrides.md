---
title: 프론트엔드 익스텐션 오버라이드
slug: docs/frontend-system/architecture/extension-overrides
description: 프론트엔드 익스텐션 오버라이드
sidebar:
  label: 익스텐션 오버라이드
---

## 소개

프론트엔드 시스템에서 중요한 사용자 정의 지점 중 하나는 기존 익스텐션을 오버라이드하는 기능이다. 익스텐션 로직을 조금 손보는 것부터 익스텐션을 사용자 정의 구현으로 완전히 교체하는 것까지 어디에든 쓸 수 있다. 익스텐션이 스스로 설정 가능하도록 만드는 것을 권장하지만, 원하는 동작을 얻으려면 익스텐션을 오버라이드해야 하는 상황도 많다. 플러그인을 만들 때는 익스텐션 오버라이드 기능을 염두에 두어야 한다. 이 기능은 플러그인의 큰 부분을 다시 구현하지 않고도 더 깊이 사용자 정의할 수 있게 하는 강력한 도구가 될 수 있다.

일반적으로 대부분의 기능은 사용자 정의 수단을 충분히 갖추고 있어서, 사용자가 흔한 목적을 이루려고 익스텐션 오버라이드까지 쓸 필요가 없어야 한다. 잘 만든 기능은 대개 [설정](../../conf/index.md) 항목이 있거나, 적절한 곳에서 익스텐션 입력으로 확장성을 제공한다. 검색 플러그인이 그 예다. 검색 플러그인에서는 결과 표시 방식을 조금 바꾸려고 결과 페이지 전체를 교체하는 대신 결과 렌더러를 입력으로 제공할 수 있다. 도입 조직은 익스텐션 오버라이드의 필요성과 규모를 줄이기 위해 가능하면 이런 수단을 활용해야 한다.

익스텐션 오버라이드로 기존 `if` 조건식을 교체하거나 제거할 수도 있다. 이는 `.override(...)`로 익스텐션을 직접 오버라이드할 때와 `plugin.withOverrides(...)`로 플러그인 수준에서 오버라이드할 때 모두 적용된다. 프론트엔드 모듈도 같은 익스텐션 오버라이드 메커니즘으로 오버라이드한 익스텐션의 조건을 조정하거나 지울 수 있다.

## 익스텐션 오버라이드하기

[익스텐션 블루프린트](./23-extension-blueprints.md)로 만든 것을 포함해 `createExtension`으로 만든 모든 익스텐션에는 `override` 메서드가 있다. `override` 메서드는 기존 익스텐션을 변경하지 않고 **새 익스텐션을 만든다**. 이 새 익스텐션은 기존 익스텐션과 나란히 설치되면 우선권을 가져 기존 익스텐션을 오버라이드하도록 만들어진다. `override` 메서드가 새 익스텐션 인스턴스를 만들기는 하지만, 기본 템플릿 하나로 새 익스텐션을 여러 개 만드는 용도는 아니다. 그런 유스케이스에는 [익스텐션 블루프린트](./23-extension-blueprints.md)를 써야 한다.

다음은 익스텐션에서 `.override(...)` 메서드를 호출하는 예다.

```tsx
const myOverrideExtension = myExtension.override({
  factory(originalFactory) {
    return originalFactory();
  },
});
```

이 오버라이드는 아무 일도 하지 않는다. 익스텐션의 동작을 바꾸지 않고 원래 익스텐션 팩토리의 출력을 그대로 넘길 뿐이다. [익스텐션 블루프린트](./23-extension-blueprints.md)에 익숙하다면 원래 팩토리 함수에 접근하는 이 팩토리 오버라이드 패턴을 알아볼 것이다. 실제로 유일한 차이는 원래 팩토리에 파라미터를 넘길 필요가 없다는 점이다. 대신 첫 번째 파라미터는 선택적인 팩토리 컨텍스트 오버라이드이며, 이는 다음 절들에서 오버라이드 패턴을 하나씩 살펴보며 다룬다.

## 원래 팩토리 출력 오버라이드하기

익스텐션을 오버라이드할 때 기존 출력을 그대로 넘길 수도 있고, 직접 만든 출력으로 교체할 수도 있다. 익스텐션 팩토리는 선언된 출력마다 값을 하나만 반환할 수 있다는 규칙이 있지만, 오버라이드 팩토리는 예외다. 오버라이드 팩토리는 항상 익스텐션 데이터 참조마다 **마지막**으로 제공된 값을 쓴다. 따라서 원래 팩토리의 출력을 넘기면서 직접 만든 출력도 제공할 수 있다. 예를 들면 다음과 같다.

```tsx
const myOverrideExtension = myExtension.override({
  factory(originalFactory) {
    return [
      ...originalFactory(),
      coreExtensionData.reactElement(<h1>Hello Override</h1>),
    ];
  },
});
```

원래 팩토리의 개별 데이터 값에 접근해 출력을 꾸밀 수도 있다.

```tsx
const myOverrideExtension = myExtension.override({
  factory(originalFactory) {
    const originalOutput = originalFactory();
    const originalElement = originalOutput.get(coreExtensionData.reactElement);

    return [
      ...originalOutput,
      coreExtensionData.reactElement(
        <details>
          <summary>Show original element</summary>
          {originalElement}
        </details>,
      ),
    ];
  },
});
```

[익스텐션 팩토리를 제너레이터 함수로 선언할 수 있는 것](./20-extensions.md#extension-factory-as-a-generator-function)과 마찬가지로 오버라이드 팩토리도 제너레이터 함수로 선언할 수 있다. 제너레이터 함수를 쓰면 위의 첫 번째 예제를 다음과 같이 쓸 수 있다.

```tsx
const myOverrideExtension = myExtension.override({
  *factory(originalFactory) {
    yield* originalFactory();
    yield coreExtensionData.reactElement(<h1>Hello Override</h1>);
  },
});
```

`yield*` 표현식은 주어진 이터러블(iterable)의 모든 값을 제너레이터로 넘긴다는 점에 주목하자. 여기서는 원래 팩토리의 출력을 넘긴다.

## 블루프린트 파라미터 오버라이드하기

원래 [익스텐션 블루프린트](./23-extension-blueprints.md)로 만든 익스텐션을 오버라이드한다면, 처음에 블루프린트에 지정한 파라미터를 오버라이드할 수 있다. 이는 `.override`에 옵션으로 직접 지정하거나, 오버라이드 팩토리에서 원래 팩토리를 호출할 때 지정할 수 있다. 지정한 파라미터 오버라이드는 블루프린트로 익스텐션을 만들 때 지정한 기존 파라미터와 병합된다.

예를 들어 `PageBlueprint`로 만든 다음 익스텐션을 생각해 보자.

```tsx
const exampleExtension = PageBlueprint.make({
  params: {
    loader: () =>
      import('./components/ExamplePage').then(m => <m.ExamplePage />),
    path: '/example',
  },
});
```

`params` 옵션으로 파라미터를 바로 오버라이드할 수 있다.

```tsx
const overrideExtension = exampleExtension.override({
  params: {
    loader: () =>
      import('./components/OverridePage').then(m => <m.OverridePage />),
  },
});
```

오버라이드 팩토리에서 원래 팩토리를 호출할 때 파라미터 오버라이드를 넘길 수도 있다.

```tsx
const overrideExtension = exampleExtension.override({
  factory(originalFactory) {
    return originalFactory({
      params: {
        loader: () =>
          import('./components/OverridePage').then(m => <m.OverridePage />),
      },
    });
  },
});
```

## 선언된 출력 오버라이드하기

익스텐션을 오버라이드할 때 새 출력 선언을 지정할 수 있다. 새 출력 선언은 기존 출력 선언을 **대체**하므로, 원래 출력 중 일부를 넘기고 싶다면 다시 선언해야 한다. 다음 예제는 익스텐션을 오버라이드하면서 출력 선언을 교체하는 방법을 보여 준다.

```tsx
// 원래 익스텐션
const exampleExtension = createExtension({
  name: 'example',
  output: [coreExtensionData.reactElement],
  factory: () => [coreExtensionData.reactElement(<h1>Example</h1>)],
});

// 출력을 추가한 오버라이드 익스텐션
const overrideExtension = exampleExtension.override({
  output: [coreExtensionData.reactElement, coreExtensionData.routePath],
  factory(originalFactory) {
    return [...originalFactory(), coreExtensionData.routePath('/example')];
  },
});
```

출력 선언을 오버라이드할 때 원래 출력을 포함하지 않아도 된다. 다만 그러면 원래 팩토리의 출력을 더 이상 바로 넘길 수 없고, 여전히 익스텐션이 연결된 입력의 계약을 지켜야 한다는 점을 기억하자.

## 선언된 입력 오버라이드하기

익스텐션을 오버라이드할 때 새 입력 선언도 지정할 수 있다. 새 입력은 몇 개든 정의할 수 있지만, 원래 익스텐션이 선언한 기존 입력은 오버라이드할 수 **없다**. 새 입력은 기존 입력과 병합되며, 오버라이드 팩토리는 둘 다에 접근할 수 있다. 다음 예제는 익스텐션을 오버라이드하면서 새 입력 선언을 추가하는 방법을 보여 준다.

```tsx
const myOverrideExtension = myExtension.override({
  inputs: {
    myOverrideInput: createExtensionInput([coreExtensionData.reactElement]),
  },
  factory(originalFactory, { inputs }) {
    const originalOutput = originalFactory();
    const originalElement = originalOutput.get(coreExtensionData.reactElement);

    return [
      ...originalOutput,
      coreExtensionData.reactElement(
        <div>
          <h1>Original element</h1>
          {originalElement}
          <h1>Additional inputs</h1>
          <ul>
            {inputs.myOverrideInput.map(i => (
              <li key={i.node.spec.id}>
                {i.get(coreExtensionData.reactElement)}
              </li>
            ))}
          </ul>
        </div>,
      ),
    ];
  },
});
```

## 설정 스키마 오버라이드하기

설정 스키마 오버라이드는 선언된 입력 오버라이드와 매우 비슷하게 동작한다. 기존 필드와 병합될 새 설정 필드를 정의할 수 있지만, 기존 필드를 다시 선언할 수는 없다. 다음 예제는 익스텐션을 오버라이드하면서 새 설정 필드를 추가하는 방법을 보여 준다.

```tsx
import { z } from 'zod';

const exampleExtension = createExtension({
  configSchema: {
    foo: z.string(),
  },
  // ...
});

const overrideExtension = exampleExtension.override({
  configSchema: {
    bar: z.string(),
  },
  factory(originalFactory, { config }) {
    //
    console.log(`foo=${config.foo} bar=${config.bar}`);
    return originalFactory();
  },
});
```

## 원래 팩토리의 설정 컨텍스트 오버라이드하기

지금까지의 예제에서는 모두 `originalFactory` 콜백을 인자 없이 호출했다. 하지만 원래 팩토리의 첫 번째 파라미터로 원래 팩토리에 전달되는 팩토리 컨텍스트 일부를 오버라이드할 수 있다. 제공된 설정을 오버라이드하거나 입력을 어떤 식으로든 바꾸고 싶을 때 유용하다. 블루프린트의 `factory`를 구현하는 경우에는 오버라이드 팩토리 컨텍스트가 원래 팩토리 함수의 두 번째 파라미터가 된다는 점에 유의한다. 다음은 원래 팩토리의 설정을 오버라이드하는 예다.

```tsx
import { z } from 'zod';

const exampleExtension = createExtension({
  name: 'example',
  configSchema: {
    layout: z.enum(['grid', 'list']).optional(),
  },
  output: [coreExtensionData.reactElement],
  factory: ({ config }) => [
    coreExtensionData.reactElement(
      <MyExtension layout={config.layout ?? 'list'} />,
    ),
  ],
});

const overrideExtension = exampleExtension.override({
  factory(originalFactory, { config }) {
    return originalFactory({
      config: {
        // 기본 레이아웃을 'list'에서 'grid'로 바꾼다
        layout: config.layout ?? 'grid',
      },
    });
  },
});
```

위 예제에서 보듯이 `originalFactory`를 호출할 때 `config` 속성으로 새 설정 객체를 넘길 수 있다. `config` 속성을 넘기면 원래 팩토리에 전달되었을 원래 설정 객체를 완전히 오버라이드한다. 이 객체는 설정 스키마의 출력 타입을 따라야 한다는 점에 유의하자. 직관적이지 않을 수 있는데, 이 시점에는 설정이 이미 Zod로 처리되고 검증되었기 때문이다. 따라서 스키마의 기본값 같은 것은 다시 적용되지 않는다.

## 원래 팩토리의 입력 컨텍스트 오버라이드하기

설정뿐 아니라 원래 팩토리에 전달되는 입력도 오버라이드할 수 있다. 설정을 오버라이드할 때와 마찬가지로 원래 입력이 새 입력으로 완전히 대체되지만, 오버라이드 팩토리에 들어온 입력을 그대로 넘길 수는 있다.

각 입력은 두 가지 방법 중 하나로 오버라이드할 수 있으며, 두 방법을 섞을 수는 없다. 원래 입력을 넘기거나 넘기지 않을 수 있고, 이때 개별 항목을 걸러 내거나 순서를 바꿀 수 있다. 또는 입력에 새 값을 제공해 원래 입력을 대체할 수 있다. 새 값을 제공할 때는 기존 입력을 모두 넘겨야 하고 순서를 바꿀 수 없으며, 기존 입력을 넘길 때는 새 값을 제공할 수 없다.

다음 예제는 각 입력 항목에 제공되는 값을 오버라이드하는 방법을 보여 준다.

```tsx
const exampleExtension = createExtension({
  inputs: {
    items: createExtensionInput([coreExtensionData.reactElement]),
  },
  // ...
});

const overrideExtension = exampleExtension.override({
  factory(originalFactory, { inputs }) {
    return originalFactory({
      inputs: {
        items: inputs.items.map(i => [
          coreExtensionData.reactElement(
            <ItemWrapper>{i.get(coreExtensionData.reactElement)}</ItemWrapper>,
          ),
        ]),
      },
    });
  },
});
```

반면 다음 예제는 원래 입력을 다른 순서로 넘기는 방법을 보여 준다.

```tsx
const exampleExtension = createExtension({
  inputs: {
    content: createExtensionInput([coreExtensionData.reactElement], {
      singleton: true,
      optional: true,
    }),
    items: createExtensionInput([coreExtensionData.reactElement]),
  },
  // ...
});

const overrideExtension = exampleExtension.override({
  factory(originalFactory, { inputs }) {
    return originalFactory({
      inputs: {
        // 원래 입력을 제거하고 싶다면 넘기지 않아도 된다
        content: inputs.content,
        // items 입력을 익스텐션 ID 순으로 정렬한다
        items: inputs.items.toSorted((a, b) =>
          a.node.spec.id.localeCompare(b.node.spec.id),
        ),
      },
    });
  },
});
```

## 앱에 오버라이드 익스텐션 설치하기

Backstage 앱에 익스텐션 오버라이드를 설치할 때, 플러그인의 익스텐션을 오버라이드하거나 추가하는 경우에는 항상 `plugin.withOverrides`를 써야 한다. 자세한 내용은 [플러그인 오버라이드하기](./15-plugins.md#overriding-a-plugin) 절을 참고한다.

이 옵션들을 쓸 때 꼭 익스텐션의 `.override(...)` 메서드로 오버라이드를 만들어야 하는 것은 아니다. `createExtension`이나 블루프린트로 완전히 새로운 익스텐션을 만들 수도 있고, 같은 `kind`, `namespace`, `name`을 써서 같은 익스텐션 ID를 만들어 기존 익스텐션을 오버라이드할 수도 있다.

<a id="creating-a-frontend-module"></a>

### 프론트엔드 모듈 만들기

다음 예제는 검색 플러그인의 검색 페이지를 오버라이드하는 프론트엔드 모듈을 만드는 방법을 보여 준다.

```tsx
import {
  PageBlueprint,
  createFrontendModule,
} from '@backstage/frontend-plugin-api';

const customSearchPage = PageBlueprint.make({
  params: {
    path: '/search',
    loader: () =>
      import('./CustomSearchPage').then(m => <m.CustomSearchPage />),
  },
});

export default createFrontendModule({
  pluginId: 'search',
  extensions: [customSearchPage],
});
```

위 코드가 `@internal/search-page` 패키지에 있다고 하면, 다음과 같이 앱에 설치할 수 있다.

```tsx title="packages/app/src/App.tsx"
import { createApp } from '@backstage/frontend-defaults';
import searchPageModule from '@internal/search-page';

const app = createApp({
  // highlight-next-line
  features: [searchPageModule],
});

export default app.createRoot();
```

프론트엔드 모듈을 만들 때는 `pluginId`를 반드시 정의해야 하며, 모듈이 로드되려면 해당 플러그인도 설치되어 있어야 한다.

프론트엔드 모듈도 `if` 옵션을 지원한다. 플러그인과 마찬가지로 이 조건식은 모듈에서 온 모든 익스텐션에 적용되며, 익스텐션 수준의 `if` 조건식이 있으면 논리 `AND`로 결합된다. 기능 플래그나 권한에 따라 오버라이드 패키지 전체를 활성화하거나 비활성화하고 싶을 때 유용하다.
