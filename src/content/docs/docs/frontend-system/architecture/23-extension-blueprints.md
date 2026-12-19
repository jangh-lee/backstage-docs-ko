---
title: 프론트엔드 익스텐션 블루프린트
slug: docs/frontend-system/architecture/extension-blueprints
description: 프론트엔드 익스텐션
sidebar:
  label: 익스텐션 블루프린트
---

`createExtension` 함수와 관련 API는 저수준이면서 꽤 고급에 속하는 구성 요소로 여겨지며, 플러그인과 기능을 만들 때 보통 쓰는 방법은 아니다. 대신 코어 API와 플러그인은 특정 용도의 익스텐션을 쉽게 만들 수 있게 하는 익스텐션 블루프린트를 제공한다. 블루프린트는 블루프린트마다 정의한 여러 파라미터를 받고, 받은 파라미터로 새 익스텐션을 만든다. 새 블루프린트는 `createExtensionBlueprint` 함수로 만들며, 관례상 `<Kind>Blueprint`라는 심볼로 내보낸다. 어떤 플러그인이나 패키지에서 쓸 수 있는 블루프린트가 궁금하다면 패키지 API에서 `*Blueprint` 내보내기를 찾아보자. 플러그인의 경우 보통 `*-react` 패키지에 있다.

## 블루프린트로 익스텐션 만들기

모든 익스텐션 블루프린트는 새 익스텐션을 만드는 데 쓸 수 있는 `make` 메서드를 제공한다. 기본 블루프린트가 필요한 기능을 모두 제공할 때 새 익스텐션을 간단히 만드는 방법이다. 필요한 블루프린트 파라미터만 지정하면 되지만, 익스텐션의 `name`, `attachTo`, `disabled`, `if` 조건식 같은 추가 옵션도 지정할 수 있다.

다음은 블루프린트의 `make` 메서드로 새 익스텐션을 만드는 간단한 예다.

```tsx
const myPageExtension = PageBlueprint.make({
  params: {
    path: '/my-page',
    loader: () => import('./components/MyPage').then(m => <m.MyPage />),
  },
});
```

반환된 `myPageExtension`은 플러그인에서 바로 쓸 수 있는 익스텐션이다. 저수준 `createExtension` 함수가 반환하는 것과 같은 타입의 객체다.

<a id="creating-an-extension-from-a-blueprint-with-overrides"></a>

### 오버라이드와 함께 블루프린트로 익스텐션 만들기

모든 익스텐션 블루프린트는 `makeWithOverrides` 메서드도 제공한다. 블루프린트로 만든 익스텐션에 통합 지점을 추가로 제공하고 싶을 때 유용하다. 예를 들어 입력이나 설정 스키마를 추가로 정의하거나, 기존 설정을 이용해 블루프린트에 넘길 파라미터를 동적으로 계산하고 싶을 수 있다.

다음은 블루프린트의 `makeWithOverrides` 메서드로 새 익스텐션을 만드는 예다.

```tsx
import { z } from 'zod';

const myPageExtension = PageBlueprint.makeWithOverrides({
  // 익스텐션의 설정 옵션을 추가로 정의한다.
  configSchema: {
    layout: z.enum(['grid', 'rows']).default('grid'),
  },
  // 익스텐션의 입력을 추가로 정의한다.
  inputs: {
    content: createExtensionInput([coreExtensionData.reactElement], {
      singleton: true,
      optional: true,
    }),
  },
  // 원래 블루프린트 팩토리가 첫 번째 인자로 전달된다.
  // 관례상 이름은 `originalFactory`이지만 다른 이름을 써도 된다.
  factory(originalFactory, { config, inputs }) {
    // 블루프린트 파라미터를 첫 번째 인자로 넘겨 원래 팩토리를 호출하고
    // 그 결과를 그대로 반환한다.
    return originalFactory({
      path: '/my-page',
      loader: () =>
        import('./components/MyPage').then(m => (
          // 이제 블루프린트 파라미터를 지정할 때 설정 값과 입력 같은
          // 팩토리 컨텍스트의 값에 접근할 수 있다.
          <m.MyPage
            layout={config.layout}
            content={inputs.content?.get(coreExtensionData.reactElement)}
          />
        )),
    });
  },
});
```

`makeWithOverrides`를 쓰면 블루프린트 파라미터를 직접 넘기지 않는다. 대신 원래 블루프린트 팩토리를 첫 번째 인자로, 익스텐션 팩토리 컨텍스트를 두 번째 인자로 받는 `factory` 함수를 지정한다. 그런 다음 블루프린트 파라미터로 원래 블루프린트 팩토리를 호출하고, 그 결과를 우리 팩토리의 반환 값으로 넘긴다. 이 패턴으로 블루프린트 파라미터를 넘기면 `make` 메서드를 쓸 때보다 훨씬 많은 정보에 접근할 수 있지만, 그만큼 더 복잡해진다.

원래 팩토리 함수의 첫 번째 인자로 블루프린트 파라미터를 넘긴다는 점 말고는 `makeWithOverrides` 메서드는 [익스텐션 오버라이드](./25-extension-overrides.md)와 똑같이 동작한다. 입력 추가 정의, 출력 오버라이드 등을 포함해 같은 옵션과 규칙이 모두 적용된다. 동작 방식에 대한 자세한 설명과 예제는 [익스텐션 오버라이드](./25-extension-overrides.md) 문서를 참고한다. 그 절의 패턴은 `makeWithOverrides` 메서드로 익스텐션을 만들 때도 적용된다.

### 고급 파라미터 타입을 쓰는 블루프린트로 익스텐션 만들기

어떤 블루프린트는 "고급 파라미터 타입"이라는 것으로 정의되어 있을 수 있다. 이는 블루프린트 파라미터의 타입 추론과 변환을 가능하게 하는 기능이며, 파라미터를 넘기는 방식이 조금 다르다. 파라미터를 직접 넘기지 않고 `defineParams => defineParams(<params>)` 형태의 콜백 함수로 넘긴다.

고급 파라미터 타입을 쓰는 블루프린트의 예로 `ApiBlueprint` 블루프린트가 있다. 이를 이용해 `AlertApi`의 간단한 구현을 만들면 다음과 같다.

```ts
const alertApiBlueprint = ApiBlueprint.make({
  params: defineParams =>
    defineParams({
      api: alertApiRef,
      deps: {},
      factory: () => new MyAlertApi(),
    }),
});
```

이 방식은 `makeWithOverrides`에서도 동작하며, 이때는 define 콜백을 원래 팩토리의 첫 번째 인자로 넘긴다.

```ts
const alertApiBlueprint = ApiBlueprint.makeWithOverrides({
  factory(originalFactory, { config }) {
    return originalFactory(defineParams =>
      defineParams({
        api: alertApiRef,
        deps: {},
        factory: () => new MyAlertApi(config),
      }),
    );
  },
});
```

<a id="creating-an-extension-blueprint"></a>

## 익스텐션 블루프린트 만들기

새 익스텐션 블루프린트를 만들려면 `createExtensionBlueprint` 함수를 쓴다. 겉보기에는 `createExtension`과 매우 비슷하지만 몇 가지 중요한 차이가 있다. 첫째, `kind` 옵션을 반드시 지정해야 하며, 이것이 블루프린트로 만든 모든 익스텐션의 kind가 된다. 좋은 익스텐션 kind를 고르는 방법은 [명명 패턴 절](./50-naming-patterns.md)을 참고한다. 둘째, `factory` 함수의 시그니처가 바뀌어 첫 번째 파라미터가 블루프린트 파라미터, 두 번째 파라미터가 팩토리 컨텍스트가 된다. 마지막으로 `createExtensionBlueprint`는 익스텐션을 반환하지 않고 `make` 메서드 등이 있는 블루프린트 객체를 반환하며, 이 객체는 위에서 설명한 대로 쓴다.

다음은 새 익스텐션 블루프린트를 만드는 예다.

```tsx
export interface MyWidgetBlueprintParams {
  title: string;
  element: JSX.Element;
}

export const MyWidgetBlueprint = createExtensionBlueprint({
  kind: 'my-widget',
  attachTo: { id: 'page:my-plugin', input: 'widgets' },
  configSchema: {
    title: z.string().optional(),
  },
  output: [coreExtensionData.reactElement],
  factory(params: MyWidgetBlueprintParams, { config }) {
    return [
      // 이 패턴도 유효하지만, 대신 데이터를 조각별로 따로 반환하고
      // 싶은 경우가 많다. 이는 아래에서 더 다룬다.
      coreExtensionData.reactElement(
        <MyWidgetContainer title={config.title ?? params.title}>
          {params.element}
        </MyWidgetContainer>,
      ),
    ];
  },
});
```

물론 꽤 뼈대만 있는 예제 블루프린트지만, 그래도 실제로 쓸 만한 예다. 블루프린트는 아주 단순해도 된다. 익스텐션 kind, 연결 지점, 출력을 블루프린트에 캡슐화하는 것만으로도 이미 가치가 크다.

`makeWithOverrides`로 블루프린트에서 익스텐션을 만들 때는 `createExtensionBlueprint`에 지정한 옵션 대부분을 오버라이드할 수 있다. 이 오버라이드는 [익스텐션 오버라이드](./25-extension-overrides.md)와 같은 방식으로 동작하며, 오버라이드 동작 방식에 대한 자세한 내용은 그 문서를 참고한다.

### 고급 파라미터 타입을 쓰는 익스텐션 블루프린트 만들기

블루프린트 파라미터를 정의할 때 추론된 타입 파라미터를 쓰고 싶은 경우가 있다. 이때는 "고급 파라미터 타입"이라는 것을 써야 한다. 이는 블루프린트 파라미터의 타입 추론과 변환을 가능하게 하는 기능이며, 파라미터 타입을 정의하는 방식이 조금 다르다. 팩토리 함수에서 파라미터 타입을 정의하지 않고, 대신 별도의 `defineParams` 옵션을 지정한다. 이 옵션은 파라미터를 단일 인자로 받는 함수이며, `createExtensionBlueprintParams` 함수로 감싼 파라미터를 반환해야 한다.

다음은 파라미터에 추론된 타입을 쓰는 블루프린트를 정의하는 예다.

```ts
export interface MyWidgetBlueprintParams<T> {
  defaultOptions: T;
  elementFactory(options: T): JSX.Element;
}

export const MyWidgetBlueprint = createExtensionBlueprint({
  kind: 'my-widget',
  attachTo: { id: 'page:my-plugin', input: 'widgets' },
  output: [coreExtensionData.reactElement],
  defineParams<T>(params: MyWidgetBlueprintParams<T>) {
    return createExtensionBlueprintParams(params);
  },
  // 여기서는 더 이상 파라미터 타입을 정의하지 않는다. defineParams 함수에서 추론된다
  factory(params) {
    return [
      coreExtensionData.reactElement(
        <MyWidgetRenderer
          defaultOptions={params.defaultOptions}
          elementFactory={params.elementFactory}
        />,
      ),
    ];
  },
});
```

"그냥 팩토리 함수에 타입 파라미터를 정의하면 안 되나?"라는 의문이 들 수 있는데, 이는 TypeScript 타입 시스템의 한계다. 기술적으로는 블루프린트 정의에서 이를 지원할 수 있지만, 그 로직을 블루프린트의 `.make`와 `.makeWithOverrides` 메서드까지 이어 갈 방법이 없다.

### 블루프린트 전용 익스텐션 데이터 참조

블루프린트 전용 [익스텐션 데이터 참조](./20-extensions.md#extension-data-references)를 정의해 제공하고 싶은 경우가 있다. 예를 들어 위 예제에서는 `title`을 `MyWidgetContainer` 컴포넌트 안에 캡슐화하지 않고 데이터로 전달하고 싶을 수 있다. 그러면 부모 익스텐션이 예제 위젯 익스텐션을 렌더링하는 방식을 더 유연하게 정할 수 있다.

이렇게 하려면 위젯 제목을 위한 새 익스텐션 데이터 참조를 만든다. 이 참조는 블루프린트를 만들 때 `dataRefs` 옵션으로 제공하며, 그러면 `MyWidgetBlueprint.dataRefs.widgetTitle`로 쓸 수 있다.

```tsx
export interface MyWidgetBlueprintParams {
  title: string;
  element: JSX.Element;
}

const widgetTitleRef = createExtensionDataRef<string>().with({
  id: 'my-plugin.widget.title',
});

export const MyWidgetBlueprint = createExtensionBlueprint({
  kind: 'my-widget',
  attachTo: { id: 'page:my-plugin', input: 'widgets' },
  configSchema: {
    title: z.string().optional(),
  },
  output: [widgetTitleRef, coreExtensionData.reactElement],
  factory(params: MyWidgetBlueprintParams, { config }) {
    return [
      widgetTitleRef(config.title ?? params.title),
      coreExtensionData.reactElement(params.element),
    ];
  },
  dataRefs: {
    widgetTitle: widgetTitleRef,
  },
});
```

### 라이브러리의 익스텐션 블루프린트

플러그인을 게시한다면 익스텐션 생성기는 항상 플러그인 패키지가 아니라 프론트엔드 라이브러리 패키지(예: `*-react`)에서 내보내야 한다.
