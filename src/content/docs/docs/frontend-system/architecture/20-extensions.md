---
title: 프론트엔드 익스텐션
slug: docs/frontend-system/architecture/extensions
description: 프론트엔드 익스텐션
sidebar:
  label: 익스텐션
---

[앞 절](./10-app.md)에서 설명했듯이 Backstage 앱은 익스텐션 트리로 구성된다. 이 절에서는 익스텐션이 무엇인지, 익스텐션을 만들고 사용하는 방법, 직접 확장성 패턴을 만드는 방법을 더 자세히 살펴본다.

<a id="extension-structure"></a>

## 익스텐션 구조

각 익스텐션에는 동작 방식과 다른 익스텐션 및 앱의 나머지 부분과 상호 작용하는 방식을 정하는 여러 속성이 있다. 이 중 일부는 고정되어 있고, 나머지는 통합 담당자가 사용자 정의할 수 있다. 아래 다이어그램은 익스텐션의 구조를 보여 준다.

![프론트엔드 익스텐션 구조 다이어그램](../../assets/frontend-system/architecture-extension.drawio.svg)

### ID

익스텐션의 ID는 익스텐션을 고유하게 식별하는 데 쓰이며, 이상적으로는 Backstage 생태계 전체에서 고유해야 한다. 프론트엔드 앱 인스턴스 하나에는 ID 하나당 익스텐션이 하나만 있을 수 있다. 같은 ID로 익스텐션을 여러 개 설치하면 오류가 나거나 익스텐션 하나가 나머지를 오버라이드한다. ID는 다른 익스텐션이나 설정에서 익스텐션을 참조할 때도 쓰이고, 개발자 도구와 분석(analytics) 같은 곳에서도 쓰인다.

익스텐션을 만들 때 ID를 직접 지정하지는 않는다. 대신 ID를 이루는 kind, 네임스페이스, 이름을 직접 또는 간접적으로 지정한다. kind는 항상 [익스텐션 블루프린트](./23-extension-blueprints.md)가 정하며, 유일한 예외는 [`createExtension`](#creating-an-extension)을 직접 쓰는 경우다. 플러그인이 제공하는 익스텐션은 기본적으로 네임스페이스가 플러그인 ID로 설정되므로, 기존 익스텐션을 오버라이드하려는 경우에만 네임스페이스를 명시하면 된다. 이름도 선택 사항이며, 주로 kind와 네임스페이스가 같은 익스텐션 여러 개를 구분하는 데 쓰인다. 플러그인에서 같은 kind의 익스텐션을 서로 구분할 필요가 없다면 이름을 생략해도 된다.

익스텐션 ID는 `[<kind>:][<namespace>][/][<name>]` 패턴으로 만들어지며, 구분자 `/`는 네임스페이스와 이름이 모두 정의된 경우에만 들어간다.

### 출력

익스텐션의 출력은 익스텐션이 부모 익스텐션에 제공하는 데이터이며, 결국 앱에 기여하는 부분이다. 출력 자체는 임의 값의 모음이며, TypeScript 타입으로 표현할 수 있는 것이면 무엇이든 된다. 다만 개별 출력 값은 각각 익스텐션 데이터 참조라는 공유 참조와 연결되어야 한다. 익스텐션의 개별 출력 값에 접근할 때도 같은 참조를 써야 한다.

### 입력

익스텐션의 입력은 자식 익스텐션에게서 받은 데이터를 정의한다. 익스텐션 하나에는 입력 이름으로 구분되는 여러 입력이 있을 수 있다. 입력마다 기대하는 데이터 집합이 있으며, 이는 익스텐션 데이터 참조의 모음으로 정의된다. 익스텐션은 각 입력에서 명시적으로 요청한 데이터에만 접근할 수 있다.

### 연결 지점

익스텐션의 연결 지점(attachment point)은 앱 익스텐션 트리에서 익스텐션이 놓일 위치를 정한다. 연결 지점은 부모 익스텐션의 ID와 연결할 입력의 이름으로 정의된다. 익스텐션은 연결 지점을 통해 자기 출력을 부모 익스텐션의 입력으로 공유한다. 익스텐션은 자기 출력과 맞는 입력에만 연결할 수 있으며, 출력에 없는 데이터를 요구하는 입력에 익스텐션을 연결하려 하면 오류가 난다.

연결 지점은 익스텐션에서 설정할 수 있는 속성 중 하나이며, 통합 담당자가 오버라이드할 수 있다. 이때 익스텐션을 호환되지 않는 입력에 연결하지 않도록 주의해야 한다. 또한 익스텐션은 한 번에 입력 하나와 부모 하나에만 연결할 수 있다. 따라서 앱 익스텐션 트리에는 순환이 생길 수 없다. 익스텐션의 조상을 따라가면 루트에서 끝나거나 루트와 분리되어 있기 때문이다.

### 비활성화

앱의 각 익스텐션은 비활성화할 수 있다. 비활성화된 익스텐션은 인스턴스화되지 않으며, 부목 입력에서도 사실상 보이지 않는다. 익스텐션을 만들 때 기본으로 비활성화할지도 지정할 수 있다. 이를 이용하면 예를 들어 앱에 익스텐션을 여러 개 설치해 두고 환경에 따라 그중 하나나 몇 개만 활성화할 수 있다.

익스텐션의 순서는 UI에 나타나는 순서 등에 영향을 줄 수 있어 매우 중요할 때가 있다. 설정으로 익스텐션을 비활성화에서 활성화로 바꾸면 그 익스텐션의 순서가 초기화되어 목록 맨 끝으로 밀려난다. 순서가 중요한 익스텐션은 기본적으로 비활성화해 두고, 설정에서 활성화하는 순서가 앱에서의 순서를 결정하게 하는 것을 일반적으로 권장한다.

### 조건

`if` 조건식(predicate)을 지정해 익스텐션을 조건부로 활성화할 수도 있다. 이는 `createExtension(...)`을 직접 쓸 때와 블루프린트로 익스텐션을 만들 때 모두 쓸 수 있다.

조건식은 Backstage의 다른 곳과 같은 `FilterPredicate` 문법을 쓰지만, 프론트엔드 시스템에서는 `featureFlags`, `permissions` 같은 앱 수준 데이터를 대상으로 평가된다. 예를 들어 다음 페이지는 `experimental-features` 플래그가 활성화된 경우에만 설치된다.

```tsx
const examplePage = PageBlueprint.make({
  params: {
    path: '/example',
    loader: () => import('./ExamplePage').then(m => <m.ExamplePage />),
  },
  if: { featureFlags: { $contains: 'experimental-features' } },
});
```

`$all`, `$any`, `$not` 같은 논리 연산자로 조건을 조합할 수도 있다.

```tsx
const guardedCard = CardBlueprint.make({
  params: {
    title: 'Guarded Card',
    loader: () => import('./GuardedCard').then(m => <m.GuardedCard />),
  },
  if: {
    $all: [
      { featureFlags: { $contains: 'experimental-features' } },
      { permissions: { $contains: 'catalog.entity.create' } },
    ],
  },
});
```

#### 권한 이름 형식

`if` 조건식의 권한 이름에는 권한 확인 시 `action` 속성을 지정하는 `#action` 접미사를 선택적으로 붙일 수 있다. 형식은 `permissionName#action`이다.

```tsx
const actionGatedPage = PageBlueprint.make({
  params: {
    path: '/edit-catalog',
    loader: () => import('./EditCatalogPage').then(m => <m.EditCatalogPage />),
  },
  // 사용자가 catalog.entity.refresh에 'update' 액션을 수행할 수 있을 때만 표시된다
  if: { permissions: { $contains: 'catalog.entity.refresh#update' } },
});
```

접미사가 없으면(예: `catalog.entity.create`) 빈 `attributes` 객체로 권한을 확인하며, 이는 액션이 없는 기본 권한과 일치한다. 접미사가 있으면(예: `catalog.entity.refresh#update`) `#` 앞부분이 권한 이름이 되고 뒷부분은 `attributes.action`으로 권한 API에 전달된다.

조건은 앱이 실행되는 동안 계속 평가되는 것이 아니라 앱 트리를 준비할 때 평가된다. 기반이 되는 기능 플래그나 권한이 바뀌면 익스텐션 트리가 바뀌도록 앱을 다시 준비해야 하며, 실제로는 보통 앱을 다시 불러온다는 뜻이다.

조건에서 참조하는 권한은 앱이 시작될 때 권한 백엔드를 호출해 한 번 확인한다. 이 시점에는 백엔드가 아직 시작 중이라는 등의 이유로 잠깐 사용할 수 없을 수 있으므로, 네트워크 오류나 5xx 응답으로 실패한 확인은 0.5, 1, 2, 4, 8초 뒤에 재시도한다. 총 시간은 요청에 걸리는 시간을 더해 최대 약 15초다. 401이나 403 응답, 파싱할 수 없는 응답 같은 다른 실패는 재시도하지 않는다. 그래도 확인이 실패하면 앱은 `Failed to authorize extension permissions` 오류와 함께 시작에 실패한다.

플러그인이나 모듈도 `if` 조건식을 제공하면 익스텐션 수준 조건식과 논리 `AND`로 결합된다. 자세한 내용은 [플러그인 `if` 옵션](./15-plugins.md#if-option)과 [프론트엔드 모듈](./25-extension-overrides.md#creating-a-frontend-module) 절을 참고한다.

### 설정과 설정 스키마

각 익스텐션은 받아들이는 설정을 기술하는 설정 스키마를 정의할 수 있다. 이 스키마는 통합 담당자가 제공한 설정을 검증하는 데 쓰이고, 기본 설정 값을 채우는 데도 쓰인다. 설정 자체는 통합 담당자가 익스텐션을 사용자 정의하려고 제공한다. 익스텐션의 기본 설정을 따로 제공할 수는 없으며, 대신 설정 스키마의 기본값으로 지정해야 한다. 이렇게 하면 같은 익스텐션에 대한 여러 설정이 병합되지 않고 서로를 완전히 대체하므로 설정 로직이 단순해진다.

### 팩토리

익스텐션 팩토리는 익스텐션 자체의 구현이다. 익스텐션이 받은 입력과 설정을 전달받아, 익스텐션이 정의한 출력을 만들어 내야 하는 함수다. 앱 인스턴스는 시작할 때 앱에 포함된 각 익스텐션의 팩토리 함수를 리프 노드부터 시작해 앱 익스텐션 트리의 루트까지 올라가며 호출한다. 팩토리는 활성 익스텐션에 대해서만 호출된다. 활성 익스텐션은 비활성화되지 않았고 부모도 활성 상태인 익스텐션이다.

익스텐션 팩토리는 앱 초기화 중에 호출되므로 가볍게 유지해야 하며 무거운 작업이나 비동기 작업을 하지 않아야 한다. 예를 들어 출력을 만드는 데 비용이 큰 계산이 필요하다면, 그 계산을 수행하는 콜백을 출력하는 편이 낫다. 그러면 부모 익스텐션이 계산을 나중으로 미룰 수 있어 앱 시작이 막히지 않는다.

<a id="creating-an-extension"></a>

## 익스텐션 만들기

익스텐션은 `@backstage/frontend-plugin-api`의 `createExtension` 함수로 만든다. 최소한 ID, 연결 지점, 출력 정의, 팩토리 함수를 지정해야 한다. 다음은 최소한의 익스텐션을 만드는 예다.

```tsx
const extension = createExtension({
  name: 'my-extension',
  // 연결 지점이다. `id`는 부모 익스텐션의 ID이고,
  // `input`은 연결할 입력의 이름이다.
  attachTo: { id: 'my-parent', input: 'content' },
  // output 옵션은 익스텐션 팩토리에서 허용하는 출력과 필수 출력을 정의한다.
  output: [coreExtensionData.reactElement],
  // 이 팩토리를 호출해 익스텐션을 인스턴스화하고 출력을 만든다.
  factory() {
    return [coreExtensionData.reactElement(<div>Hello World</div>)];
  },
});
```

`createExtension` 함수는 공개 API이고 여러 곳에서 쓰이지만, 플러그인과 기능을 만들 때 보통 쓰는 방법은 아니다. 대신 코어 API와 플러그인이 내보내는 여러 [익스텐션 블루프린트](./23-extension-blueprints.md)를 쓰면 더 구체적인 용도의 익스텐션을 쉽게 만들 수 있다.

<a id="extension-data"></a>

## 익스텐션 데이터

익스텐션 사이의 통신은 한 방향으로, 자식 익스텐션에서 연결 지점을 거쳐 부모로 이루어진다. 자식 익스텐션이 데이터를 출력하면 그 데이터가 부모 익스텐션의 입력으로 전달된다. 이 데이터를 익스텐션 데이터라고 하며, 데이터 하나하나의 형태는 익스텐션 데이터 참조로 기술한다. 이 참조는 익스텐션과 별도로 만들어지며, 여러 종류의 익스텐션에서 공유할 수 있다. 각 참조는 ID와 데이터가 따라야 하는 TypeScript 타입으로 이루어지며, 익스텐션 사이에서 공유할 수 있는 데이터 유형 하나를 나타낸다.

<a id="extension-data-references"></a>

### 익스텐션 데이터 참조

공유 익스텐션 데이터의 유형을 나타내는 새 익스텐션 데이터 참조를 만들려면 `createExtensionDataRef` 함수를 쓴다. 새 참조를 정의할 때는 다음과 같이 ID와 TypeScript 타입을 지정해야 한다.

```ts
export const reactElementExtensionDataRef =
  createExtensionDataRef<React.JSX.Element>().with({
    id: 'my-plugin.reactElement',
  });
```

이렇게 만든 `ExtensionDataRef`로 익스텐션의 출력 속성을 기술할 수 있다. 그러면 익스텐션 팩토리의 반환 값에 타입이 강제된다.

```tsx
const extension = createExtension({
  // ...
  output: [reactElementExtensionDataRef],
  factory() {
    return [reactElementExtensionDataRef(<div>Hello World</div>)];
  },
});
```

### 익스텐션 데이터 고유성

출력에 같은 데이터 참조를 반복하거나 같은 참조에 값을 여러 개 반환하는 것은 **허용되지 않는다**. 같은 참조에 대한 출력이 여러 개이면 서로 충돌해 오류가 난다. 같은 TypeScript 타입의 값을 여러 개 출력하려면 값마다 별도 참조를 만들어야 한다. 따라서 일반적인 "string" 타입처럼 지나치게 범용적인 익스텐션 데이터 참조는 좋지 않다. 대신 공유하려는 데이터 유형마다 별도 참조를 만든다.

```tsx
const extension = createExtension({
  // ...
  output: [
    // ❌ 나쁜 예 - 출력 선언 중복
    reactElementExtensionDataRef,
    reactElementExtensionDataRef,
  ],
  factory() {
    return [
      // ❌ 나쁜 예 - 출력 값 중복
      reactElementExtensionDataRef(<div>Hello</div>),
      reactElementExtensionDataRef(<div>World</div>),
    ];
  },
});
```

### 코어 익스텐션 데이터

기본으로 제공되는 `coreExtensionData`에는 `React.JSX.Element`, `RouteRef` 등 자주 쓰는 `ExtensionDataRef`가 들어 있다. 직접 익스텐션을 만들 때 이를 쓸 수 있다. 예를 들어 위에서 정의한 React 엘리먼트 익스텐션 데이터는 이미 `coreExtensionData.reactElement`로 제공된다.

코어 익스텐션 데이터의 전체 목록과 설명은 [코어 익스텐션 데이터 참조](../building-plugins/04-built-in-data-refs.md)를 참고한다.

### 선택적 익스텐션 데이터

기본적으로 모든 익스텐션 데이터는 필수이며, 익스텐션 팩토리는 출력마다 값을 제공해야 한다. 하지만 `.optional()` 메서드를 호출해 익스텐션 데이터를 선택 사항으로 만들 수 있다. 그러면 팩토리 함수가 출력에 그 값을 반환하지 않아도 된다. `.optional()` 메서드를 호출하면 익스텐션 데이터 참조의 새 복사본이 만들어지며, 기존 참조는 변경되지 않는다.

```tsx
const extension = createExtension({
  // ...
  output: [coreExtensionData.reactElement.optional()],
  factory() {
    return Math.random() > 0.5
      ? [coreExtensionData.reactElement(<div>Hello World</div>)]
      : [];
  },
});
```

## 익스텐션 입력

익스텐션 데이터는 다른 익스텐션의 익스텐션 입력을 통해 위로 전달할 수 있다. 앞에서 본 출력과 비슷하게, 익스텐션 입력이 있는 익스텐션의 예를 만들어 보자.

```tsx
const navigationExtension = createExtension({
  // ...
  inputs: {
    // [1]: 입력
    logo: createExtensionInput([coreExtensionData.reactElement], {
      singleton: true,
      optional: true,
    }),
  },
  factory({ inputs }) {
    return {
      element: (
        <nav>
          {inputs.logo?.get(coreExtensionData.reactElement) ?? (
            <span>Backstage</span>
          )}
        </nav>
      ),
    };
  },
  // ...
});
```

입력(위의 [1] 참고)은 `createExtensionInput`으로 만드는 객체다. 첫 번째 인자는 이 입력으로 받아들이는 익스텐션 데이터의 집합이며, `output` 옵션과 똑같이 동작한다. 두 번째 인자는 선택 사항이며, 입력에 연결되는 익스텐션에 제약을 걸 수 있다. `singleton: true` 옵션을 설정하면 한 번에 익스텐션 하나만 연결할 수 있고, `optional: true` 옵션도 설정하지 않으면 연결된 익스텐션이 정확히 하나 있어야 한다.

익스텐션 입력을 만들 때 쓸 수 있는 또 다른 옵션은 `internal: true`다. 이 옵션은 입력을 정의한 익스텐션과 같은 플러그인의 익스텐션만 받아들이도록 입력을 제한한다. 다른 플러그인의 익스텐션이 내부 입력에 연결하려 하면 무시되고 경고가 보고된다. 확장성을 아무 플러그인에나 열어 두지 않고 플러그인의 오버라이드와 모듈로만 제한하고 싶을 때 유용하다.

그렇다면 출력을 부모 익스텐션의 입력에 어떻게 연결할까? Backstage의 사이드바 같은 내비게이션 컴포넌트를 생각해 보면, 자기 플러그인으로 가는 링크를 이 내비게이션 컴포넌트에 붙이려는 플러그인이 있을 수 있다. 이 경우 플러그인은 익스텐션 `id`와 익스텐션 `input` 이름만 알면 `factory`가 반환한 익스텐션 `output`을 지정한 익스텐션에 연결할 수 있다.

```tsx
const navigationItemExtension = createExtension({
  // ...
  attachTo: { id: 'app/nav', input: 'items' },
  output: [coreExtensionData.reactElement],
  factory() {
    return [coreExtensionData.reactElement(<Link to="/home">Home</Link>)];
  },
});

const navigationExtension = createExtension({
  // ...
  // [2]: 익스텐션 명명 패턴에 따라 익스텐션 `id`는 `app/nav`가 된다
  namespace: 'app',
  name: 'nav',
  output: [coreExtensionData.reactElement],
  inputs: {
    items: createExtensionInput([coreExtensionData.reactElement]),
  },
  factory({ inputs }) {
    return [
      coreExtensionData.reactElement(
        <nav>
          <ul>
            {inputs.items.map(item => {
              return <li>{item.get(coreExtensionData.reactElement)}</li>;
            })}
          </ul>
        </nav>,
      ),
    ];
  },
  // ...
});
```

이 경우 익스텐션 입력 `items`는 배열이며, 각 항목은 이 `id`의 익스텐션 입력에 연결된 익스텐션이다.

입력으로 전달된 데이터뿐 아니라 그 밑의 앱 `node`에도 접근할 수 있다. 예를 들어 연결된 익스텐션의 ID를 알고 싶을 때 유용하다. 하지만 필요한 경우가 아니면 `node`는 쓰지 않는 것이 좋으며, 일반적으로 제공된 데이터만 소비하는 편이 낫다. 위 예제의 `factory` 함수에서는 다음과 같이 `node`에 접근할 수 있다.

```tsx
  // ...
  factory({ inputs }) {
    return [
      coreExtensionData.reactElement(
        <nav>
          <ul>
            {inputs.items.map((item) => {
              const _node: AppNode = item.node;
              return <li>{item.get(coreExtensionData.reactElement)}</li>;
            })}
          </ul>
        </nav>
      ),
    ];
  },
```

## 익스텐션 설정

`app-config.yaml`로 이미 플러그인이나 앱에 설정을 전달할 수 있으며, 예를 들어 앱의 `baseURL`을 정의할 수 있다. 하지만 익스텐션은 플러그인과 독립적일 수 있고 여러 번 초기화될 수 있으므로 이 방식만으로는 한계가 있다. 그래서 설정으로 익스텐션을 하나하나 따로 설정할 수 있게 했다. 익스텐션 설정 스키마는 JSON Schema를 지원하는 [Standard Schema](https://github.com/standard-schema/standard-schema) 인터페이스를 구현한 스키마 라이브러리라면 무엇으로든 만들 수 있으며, 예로 [`zod`](https://zod.dev/) v4(`zod@^4.0.0`)가 있다. 스키마는 TypeScript 타입 검사뿐 아니라 런타임 검증과 강제 변환(coercion)도 제공한다. 앞의 `navigationExtension` 예제에 설정 가능한 제목을 넣고 싶다면 다음과 같이 할 수 있다.

```tsx
import { z } from 'zod';

const navigationExtension = createExtension({
  // ...
  namespace: 'app',
  name: 'nav',
  // [3]: 익스텐션 명명 패턴에 따라 익스텐션 `id`는 `app/nav`가 된다
  configSchema: {
    title: z.string().default('Sidebar Title'),
  },
  factory({ config }) {
    return [
      coreExtensionData.reactElement(
        <nav>
          <span>{config.title}</span>
          <ul>{/* ... */}</ul>
        </nav>,
      ),
    ];
  },
  // ...
});
```

이제 제목 텍스트를 "Sidebar Title"에서 "Backstage"로 바꾸려면 익스텐션의 `id`를 확인한 뒤 `app-config.yaml`에 다음을 추가한다.

```yaml
app:
  # ...
  extensions:
    # ...
    - app/nav:
        config:
          title: 'Backstage'
```

<a id="extension-factory-as-a-generator-function"></a>

## 제너레이터 함수로 만드는 익스텐션 팩토리

지금까지의 예제에서는 모두 익스텐션 팩토리를 출력을 배열로 반환하는 일반 함수로 정의했다. 하지만 팩토리 함수는 익스텐션 데이터 값의 이터러블(iterable)을 반환하기만 하면 된다. 따라서 팩토리 함수를 제너레이터 함수로 정의해 값을 하나씩 yield할 수도 있다. 값을 조건에 따라 출력하고 싶을 때 특히 유용하다.

예를 들어 설정에 따라 출력이 달라지는 익스텐션은 다음과 같이 정의할 수 있다.

```tsx
import { z } from 'zod';

const exampleExtension = createExtension({
  // ...
  configSchema: {
    disableIcon: z.boolean().default(false),
  },
  output: [coreExtensionData.reactElement, iconDataRef.optional()],
  *factory({ config }) {
    yield coreExtensionData.reactElement(<div>Hello World</div>);

    if (!config.disableIcon) {
      yield iconDataRef(<ExampleIcon />);
    }
  },
});
```

## 익스텐션 바운더리

`ExtensionBoundary`는 여러 목적의 React 컨텍스트로 익스텐션을 감싼다.

### Suspense

익스텐션이 렌더링하는 React 엘리먼트는 대부분 익스텐션 바운더리로 감싸야 한다. `Suspense`가 있으면 익스텐션이 로딩 폴백을 보여 주면서 리소스를 비동기로 불러올 수 있다. 또한 현재 Backstage에서 플러그인을 지연 로딩하는 것과 비슷하게 익스텐션 전체를 지연 로딩할 수 있다.

### 오류 바운더리

플러그인과 마찬가지로 익스텐션의 `ErrorBoundary`에는 컴포넌트 안에서 처리되지 않은 오류가 났을 때 보여 줄 폴백 컴포넌트를 넘길 수 있다. 이렇게 하면 오류를 격리해 플러그인의 나머지 부분이 함께 깨지는 것을 막는다.

### 분석

분석 정보는 `AnalyticsContext`로 제공되며, 익스텐션 안에서 발생한 분석 이벤트에 `extensionId`와 `pluginId`를 컨텍스트로 넣어 준다. 또한 `RouteTracker`는 라우터블 익스텐션(routable extension)의 분석 이벤트를 기록해, 이동한 라우트가 수집된 `mountPoint`일 때 어떤 익스텐션 메타데이터가 내비게이션 이벤트와 연결되는지 알려 준다. 익스텐션이 라우터블인지는 출력으로 추론하지만, `ExtensionBoundary`에 `routable` prop을 넘겨 이 동작을 명시적으로 제어할 수도 있다.

익스텐션에서는 `ExtensionBoundary`를 다음과 같이 쓸 수 있다.

```tsx
const routableExtension = createExtension({
  // ...
  factory({ config, inputs, node }) {
    return [
      coreExtensionData.path(config.path),
      coreExtensionData.routeRef(myRouteRef),
      coreExtensionData.reactElement(
        <ExtensionBoundary node={node}>
          <MyExtensionComponent />
        </ExtensionBoundary>,
      ),
    ];
  },
});
```

## 여러 위치에서 익스텐션 공유하기

앱 곳곳의 여러 위치에서 익스텐션을 쓸 수 있게 하려면, 익스텐션을 모아 여러 부모 익스텐션이 소비할 수 있게 하는 유틸리티 API를 쓴다. 이 패턴은 관심사를 더 잘 분리하고 데이터 흐름을 더 명확하게 만든다.

이 패턴에 대한 자세한 설명과 예제는 [여러 위치에서 익스텐션 공유하기](./27-sharing-extensions.md) 가이드를 참고한다.

## 상대 연결 지점

익스텐션이나 [익스텐션 블루프린트](./23-extension-blueprints.md)를 만들 때 현재 플러그인을 기준으로 한 상대 연결 지점을 지정할 수 있다. 이는 공통 계층 구조에 속한 블루프린트 묶음에서 한 블루프린트의 익스텐션이 다른 블루프린트의 익스텐션에 연결될 때 특히 유용하다. 예를 들어 다음 익스텐션 정의 한 쌍은 여러 플러그인에 여러 번 설치될 수 있으며, 설치될 때마다 각자의 계층 구조를 만든다.

```tsx
// 고정 연결 지점이 있는 부모 익스텐션
const parentExtension = createExtension({
  kind: 'section',
  attachTo: { id: 'app/some-fixed-extension', input: 'children' },
  inputs: {
    content: createExtensionInput([coreExtensionData.reactElement], {
      singleton: true,
    }),
  },
  output: [coreExtensionData.reactElement],
  factory({ inputs }) {
    return [
      coreExtensionData.reactElement(
        <section>
          <h1>Section Title</h1>
          {inputs.content.get(coreExtensionData.reactElement)}
        </section>,
      ),
    ];
  },
});

// 상대 연결 지점이 있는 자식 익스텐션
const childExtension = createExtension({
  kind: 'section-content',
  attachTo: { relative: { kind: 'section' }, input: 'content' },
  output: [coreExtensionData.reactElement],
  factory() {
    return [coreExtensionData.reactElement(<p>Section Content</p>)];
  },
});
```

## 익스텐션 입력 참조

상대 연결 지점 개념을 바탕으로, 익스텐션 정의의 `inputs` 속성으로 익스텐션 입력을 직접 참조할 수도 있다. 이 방법은 자식 익스텐션을 연결하는 더 편리하고 타입 안전한 방법이며, 중첩된 익스텐션 계층 구조를 제공하는 블루프린트를 쓸 때 특히 그렇다.

익스텐션 입력 참조는 항상 상대적이다. 즉 같은 플러그인 안의 익스텐션을 참조할 때만 쓸 수 있다.

각 익스텐션 정의는 정의된 모든 입력에 대한 참조를 담은 `inputs` 속성을 노출한다. 자식 익스텐션을 만들 때 이 참조를 `attachTo` 옵션에 바로 넘길 수 있다.

```tsx
const parent = createExtension({
  inputs: {
    children: createExtensionInput([coreExtensionData.reactElement]),
  },
  // 그 밖의 옵션...
});

// 부모의 입력에 연결되는 자식 익스텐션을 만든다
const child = createExtension({
  attachTo: parent.inputs.children, // 입력을 직접 참조한다
  output: [coreExtensionData.reactElement], // 출력은 부모 입력과 맞는지 검증된다
  // 그 밖의 옵션...
});
```

이 참조는 자식 익스텐션을 타입 안전하게 연결하는 방법이다. 부모 입력이 있는지 보장하고, 자식이 부모에 필요한 데이터를 제공하는지도 보장한다.

내부적으로 입력 참조는 상대 연결 지점과 같은 방식으로 해석된다. 익스텐션의 kind, 네임스페이스, 이름으로 최종 연결 대상을 만든다.
