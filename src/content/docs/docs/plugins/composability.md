---
title: 컴포저빌리티 시스템
description: Backstage 플러그인 컴포저빌리티 API 문서.
---

:::caution[레거시 문서]

이 페이지는 `createRoutableExtension`, `createComponentExtension`, `RouteRef`, `ExternalRouteRef`, 컴포넌트 데이터를 포함해 **기존 프론트엔드 시스템**의 컴포저빌리티 시스템을 설명한다. 새 프론트엔드 시스템은 [익스텐션](../frontend-system/architecture/20-extensions.md), [익스텐션 블루프린트](../frontend-system/architecture/23-extension-blueprints.md), [라우트](../frontend-system/architecture/36-routes.md)를 참고한다.

:::

## 요약

이 페이지는 수많은 플러그인의 콘텐츠를 하나의 Backstage 애플리케이션으로 모으는 컴포저빌리티 시스템을 설명한다.

컴포저빌리티 시스템의 핵심 원칙은 플러그인 사이의 경계와 연결이 분명해야 한다는 것이다. 플러그인 안에서 발생한 크래시는 격리하되 플러그인 사이의 이동은 허용해야 한다. 플러그인은 필요할 때만 로드되어야 하고, 다른 플러그인이 그 위에 기능을 쌓을 수 있도록 익스텐션 포인트를 제공할 수 있어야 한다. 컴포저빌리티 시스템은 앱 우선 관점으로 설계했다. 플러그인과 코어 API의 단순성과 명확성보다 앱의 단순성과 명확성을 우선한다.

컴포저빌리티 시스템은 단일 API 표면이 아니다. 패턴, 프리미티브, API의 모음이다. 중심에는 플러그인이 앱에서 쓰도록 내보내는 **익스텐션** 개념이 있다. 앱 구조를 더 선언적으로 유지하게 해 주는 컴포넌트 데이터라는 프리미티브도 있다. 페이지 사이를 유연하게 라우팅하게 해 주는 `RouteRef`도 있으며, 서로 다른 오픈 소스 플러그인을 함께 쓸 때 특히 중요하다.

## 개념

이 절에서는 컴포저빌리티 시스템을 뒷받침하는 모든 개념을 간단히 살펴본다.

### 컴포넌트 데이터

컴포넌트 데이터는 React 컴포넌트에 새로운 데이터 차원을 제공하려고 도입한 컴포저빌리티 프리미티브다. 데이터는 키를 사용해 React 컴포넌트에 붙이고, 그 컴포넌트로 만든 모든 JSX 엘리먼트에서 같은 키로 읽을 수 있다. 다음 예시를 보자.

```tsx
const MyComponent = () => <h1>This is my component</h1>;
attachComponentData(MyComponent, 'my.data', 5);

const element = <MyComponent />;
const myData = getComponentData(element, 'my.data');
// myData === 5
```

컴포넌트 데이터의 목적은 엘리먼트를 렌더링하기 전에 확인할 수 있는 데이터를 심는 방법을 제공하는 것이다. 엘리먼트 검사는 React 라이브러리에서 꽤 흔한 패턴으로, 예를 들어 `react-router`와 `material-ui`는 렌더링 전에 자식 엘리먼트의 속성을 파악하려고 이 패턴을 쓴다. 다만 이런 라이브러리는 보통 엘리먼트 타입과 props만 검사한다. 컴포넌트 데이터는 더 구조화된 접근을 제공하고, 한 데이터의 여러 버전을 동시에 쓰고 해석할 수 있어 발전시키기 쉽다.

컴포넌트 데이터의 유스케이스 하나는 앱의 엘리먼트를 통한 라우트와 플러그인 디스커버리를 지원하는 것이다. 이를 통해 어떤 플러그인을 쓰는지, 앱의 모든 최상위 플러그인 라우트가 무엇인지를 앱의 React 엘리먼트 트리가 알려 주는 기준(source of truth)이 되게 한다. 컴포넌트 데이터는 이런 유스케이스에만 국한되지 않으며, 새로운 추상화를 만드는 프리미티브로도 쓸 수 있다.

### 익스텐션

익스텐션은 플러그인이 앱에서 쓰도록 내보내는 것이다. 대부분 React 컴포넌트이지만 실제로는 어떤 JavaScript 값이든 될 수 있다. `create*Extension` 함수로 만들고, 실제로 내보낼 익스텐션을 만들려고 `plugin.provide()`로 감싼다.

익스텐션 타입은 단순하다.

```ts
export type Extension<T> = {
  expose(plugin: BackstagePlugin): T;
};
```

익스텐션의 힘은 여러 주체가 사용 과정에 개입할 수 있다는 데서 나온다. 생성과 플러그인 래핑은 생성 함수를 소유한 쪽이 제어하고, Backstage 코어는 익스텐션을 플러그인 밖으로 노출하는 과정에 개입할 수 있으며, 마지막으로 익스텐션의 사용은 앱이 제어한다.

Backstage 코어 API는 현재 두 종류의 익스텐션 생성 함수, `createComponentExtension`과 `createRoutableExtension`을 제공한다. 컴포넌트 익스텐션은 특별한 요구 사항이 없는 일반 React 컴포넌트로, 예를 들면 엔티티 개요 페이지의 카드다. 컴포넌트는 거의 그대로 내보내지만, 에러 바운더리, 지연 로딩, 플러그인 컨텍스트 같은 기능을 제공하도록 감싼다.

라우터블 익스텐션은 컴포넌트 익스텐션을 기반으로 하며, 최상위 페이지나 엔티티 페이지 탭 콘텐츠처럼 특정 라우트 경로에 렌더링해야 하는 모든 컴포넌트에 쓴다. 라우터블 익스텐션을 만들 때는 `mountPoint`로 `RouteRef`를 제공해야 한다. 마운트 포인트는 외부에서 컴포넌트를 가리키는 핸들이며, 라우터블 컴포넌트로 링크하려는 다른 컴포넌트와 플러그인이 사용한다.

현재 코어 라이브러리에는 익스텐션 생성 함수가 두 개뿐이지만, 앞으로 추가될 수 있다. 일부 플러그인은 `@backstage/plugin-scaffolder`의 `createScaffolderFieldExtension`처럼 자체 익스텐션으로 기능을 확장하는 방법을 제공하기도 한다. 익스텐션은 React에 묶여 있지 않아서, 일반적인 JavaScript 개념을 모델링하는 데 쓸 수 있고, React가 아닌 다른 렌더링 라이브러리와 웹 프레임워크로 연결하는 데도 쓸 수 있다.

### 플러그인 관점에서 본 익스텐션

익스텐션은 플러그인 경계를 넘나드는 주요 수단이자, 플러그인이 앱에서 쓸 구체적인 콘텐츠를 제공하는 방법이다. `Router`나 엔티티 개요 페이지에 표시하는 `*Card`처럼 기존에 컴포넌트를 내보내던 개념을 대체한다.

내보내는 익스텐션은 최상위 `plugin.ts` 파일이나 전용 `extensions.ts`(또는 `.tsx`) 파일에서 만드는 것을 권장한다. 다만 이 파일에 구현의 대부분을 두어서는 안 된다. 익스텐션이 React 컴포넌트라면 실제 컴포넌트를 지연 로딩하는 것을 권장한다. 컴포넌트 익스텐션은 `lazy` 컴포넌트 선언으로 지연 로딩을 기본 지원한다. 예를 들면 다음과 같다.

```ts
export const EntityFooCard = plugin.provide(
  createComponentExtension({
    component: {
      lazy: () => import('./components/FooCard').then(m => m.FooCard),
    },
  }),
);
```

라우터블 익스텐션은 컴포넌트를 제공하는 유일한 방법이므로 지연 로딩을 강제한다.

```ts
export const FooPage = plugin.provide(
  createRoutableExtension({
    name: 'FooPage',
    component: () => import('./components/FooPage').then(m => m.FooPage),
    mountPoint: fooPageRouteRef,
  }),
);
```

### 앱에서 익스텐션 사용

현재 모든 익스텐션은 React 컴포넌트로 모델링한다. 이 익스텐션을 사용하는 방식은 일반 React 컴포넌트와 같지만, 중요한 차이가 하나 있다. 모든 익스텐션은 루트 `AppProvider`에서 시작하는 하나의 React 엘리먼트 트리에 속해야 한다.

예를 들어 다음 앱 코드는 동작하지 **않는다**.

```tsx
const AppRoutes = () => (
  <Routes>
    <Route path="/foo" element={<FooPage />} />
    <Route path="/bar" element={<BarPage />} />
  </Routes>
);

const App = () => (
  <AppProvider>
    <AppRouter>
      <Root>
        <AppRoutes />
      </Root>
    </AppRouter>
  </AppProvider>
);
```

하지만 이 경우는 고치기 쉽다. 다음과 같이 앱 안에 중간 컴포넌트를 만들지 않으면 된다.

```tsx
const appRoutes = (
  <Routes>
    <Route path="/foo" element={<FooPage />} />
    <Route path="/bar" element={<BarPage />} />
  </Routes>
);

const App = () => (
  <AppProvider>
    <AppRouter>
      <Root>{appRoutes}</Root>
    </AppRouter>
  </AppProvider>
);
```

### 명명 패턴

플러그인을 만들 때 따라야 할 명명 패턴이 몇 가지 있다. 이 패턴은 내보내는 대상의 의도와 사용법을 분명히 해 준다.

| 설명                    | 패턴             | 예시                                                 |
| ----------------------- | ---------------- | ---------------------------------------------------- |
| 최상위 페이지           | `*Page`          | `CatalogIndexPage`, `SettingsPage`, `LighthousePage` |
| 엔티티 탭 콘텐츠        | `Entity*Content` | `EntityJenkinsContent`, `EntityKubernetesContent`    |
| 엔티티 개요 카드        | `Entity*Card`    | `EntitySentryCard`, `EntityPagerDutyCard`            |
| 엔티티 조건             | `is*Available`   | `isPagerDutyAvailable`, `isJenkinsAvailable`         |
| 플러그인 인스턴스       | `*Plugin`        | `jenkinsPlugin`, `catalogPlugin`                     |
| 유틸리티 API 참조       | `*ApiRef`        | `configApiRef`, `catalogApiRef`                      |

### 라우팅 시스템

Backstage의 라우팅 시스템은 컴포저빌리티 시스템에 크게 의존한다. 앱의 라우팅 대상을 `RouteRef`로 나타내며, 이는 런타임에 구체적인 `path`에 바인딩된다. 이렇게 한 단계 간접 참조를 두면, 서로 라우팅하는 방법을 모르는 여러 플러그인을 함께 쓰는 데 도움이 된다.

각 `RouteRef`의 구체적인 `path`는 앱의 엘리먼트 트리를 기반으로 찾는다. 다음 예시를 보자.

```tsx
const appRoutes = (
  <Routes>
    <Route path="/foo" element={<FooPage />} />
    <Route path="/bar" element={<BarPage />} />
  </Routes>
);
```

`FooPage`와 `BarPage`는 각각 `fooPlugin`과 `barPlugin`이 내보내는 라우터블 익스텐션이라고 가정한다. `FooPage`는 라우터블 익스텐션이므로 마운트 포인트로 `RouteRef`가 지정돼 있으며, 이를 `fooPageRouteRef`라고 부르겠다.

위 예시에서 `fooPageRouteRef`는 `'/foo'` 라우트와 연결된다. `FooPage`로 라우팅하려면 `useRouteRef` 훅으로 해당 페이지의 구체적인 링크를 만들 수 있다. `useRouteRef` 훅은 `RouteRef` 하나만 파라미터로 받고, URL을 만들려고 호출하는 함수를 반환한다. 예를 들면 다음과 같다.

```tsx
const MyComponent = () => {
  const fooRoute = useRouteRef(fooPageRouteRef);
  return <a href={fooRoute()}>Link to Foo</a>;
};
```

이제 `BarPage`에서 `FooPage`로 링크하려 한다고 하자. `barPlugin`에서 `fooPageRouteRef`를 직접 참조하고 싶지는 않다. `fooPlugin`에 대한 불필요한 의존성이 생기기 때문이다. 또 링크를 플러그인이 직접 정하게 되어, 앱이 플러그인을 서로 연결하는 유연성도 줄어든다. 이를 해결하려고 `ExternalRouteRef`를 쓴다. `ExternalRouteRef`는 일반 라우트 참조처럼 `useRouteRef`에 전달해 구체적인 URL을 만들 수 있다. 하지만 라우터블 컴포넌트의 마운트 포인트로는 쓸 수 없으며, 앱의 라우트 바인딩으로 대상 라우트와 연결해야 한다.

`barPlugin` 안에서 새 `ExternalRouteRef`를 만들 때는 링크할 수 있는 특정 플러그인 페이지가 아니라 플러그인 안에서의 역할을 나타내는 중립적인 이름을 쓴다. 그러면 최종 대상은 앱이 정한다. 예를 들어 `BarPage`가 헤더에서 외부 페이지로 링크하려 한다면 다음과 비슷하게 `ExternalRouteRef`를 선언할 수 있다.

```ts
const headerLinkRouteRef = createExternalRouteRef({ id: 'header-link' });
```

### 앱에서 외부 라우트 바인딩

외부 라우트의 연결은 앱이 제어한다. 플러그인의 각 `ExternalRouteRef`는 보통 다른 플러그인의 실제 `RouteRef`에 바인딩해야 한다. 바인딩은 앱을 시작할 때 한 번 수행되며, 이후 앱이 실행되는 동안 구체적인 라우트 경로를 확인하는 데 쓰인다.

위의 `BarPage`가 `FooPage`로 링크하는 예시라면, 앱에서 다음과 같이 할 수 있다.

```ts
createApp({
  bindRoutes({ bind }) {
    bind(barPlugin.externalRoutes, {
      headerLink: fooPlugin.routes.root,
    });
  },
});
```

위 바인딩에 따라 `barPlugin` 안에서 `useRouteRef(headerLinkRouteRef)`를 사용하면 `FooPage`가 마운트된 경로로 가는 링크를 만들 수 있다.

앱에서 `RouteRef`를 직접 가져와 쓰지 않고, 플러그인 인스턴스로 플러그인의 라우트에 접근한다는 점에 유의한다. 이는 라우트의 네임스페이스와 발견 용이성을 높이고 각 플러그인 패키지의 개별 export 수를 줄이려고 도입한 새 관례다. 라우트 참조는 다음과 같이 `createPlugin`에 전달한다.

```ts
// foo-plugin에서
export const fooPlugin = createPlugin({
  routes: {
    root: fooPageRouteRef,
  },
  ...
})

// bar-plugin에서
export const barPlugin = createPlugin({
  externalRoutes: {
    headerLink: headerLinkRouteRef,
  },
  ...
})
```

라우트 참조는 거의 항상 플러그인 인스턴스를 만드는 파일과 다른 파일, 예를 들어 최상위 `routes.ts`에서 만드는 것이 좋다. 같은 플러그인의 다른 부분에서 라우트 참조를 쓸 때 순환 import를 피하기 위해서다.

또 라우팅의 이런 간접 참조는, 통합 방식에 유연성을 남겨 둬야 하는 오픈 소스 플러그인에 특히 유용하다. 자신의 Backstage 애플리케이션용으로 내부에서 만드는 플러그인은 직접 import하는 방식을 택하거나 구체적인 라우트를 그대로 쓸 수도 있다. 내부 플러그인에서도 전체 라우팅 시스템을 쓰면 이점이 있다. 라우트를 구조화하는 데 도움이 되고, 아래에서 보듯 라우트 파라미터를 관리하는 데도 도움이 된다.

정적 설정으로 라우트를 바인딩해 앱 코드를 수정하지 않아도 되게 할 수도 있다. 다만 라우트를 바인딩할 때 타입 안전성과 바인딩의 컴파일 타임 검증을 얻을 수 없다. 라우트 바인딩의 정적 설정은 `app-config.yaml`의 `app.routes.bindings` 키 아래에서 한다. [새 프론트엔드 시스템의 라우트 바인딩](../frontend-system/architecture/36-routes.md#binding-external-route-references)과 같은 방식으로 동작하며, 예를 들면 다음과 같다.

```yaml
app:
  routes:
    bindings:
      bar.headerLink: foo.root
```

### 외부 라우트 참조의 기본 대상

Backstage `1.28` 릴리스 이후에는 외부 라우트 참조의 기본 대상을 정의할 수 있다. [새 프론트엔드 시스템의 기본 대상](../frontend-system/architecture/36-routes.md#default-targets-for-external-route-references)과 같은 방식으로 동작하며, 예를 들면 다음과 같다.

```ts
export const createComponentExternalRouteRef = createExternalRouteRef({
  // highlight-next-line
  defaultTarget: 'scaffolder.createComponent',
});
```

### 선택적 외부 라우트

`ExternalRouteRef`를 만들 때 선택적(optional)으로 표시할 수 있다.

```ts
const headerLinkRouteRef = createExternalRouteRef({
  id: 'header-link',
  optional: true,
});
```

선택적으로 표시한 외부 라우트는 앱에서 바인딩하지 않아도 된다. 그러므로 특정 링크를 표시할지 또는 동작을 수행할지 결정하는 스위치로 쓸 수 있다.

선택적 외부 라우트로 `useRouteRef`를 호출하면 반환 시그니처가 `RouteFunc | undefined`로 바뀌므로 다음과 같은 로직을 쓸 수 있다.

```tsx
const MyComponent = () => {
  const headerLink = useRouteRef(headerLinkRouteRef);

  return (
    <header>
      My Header
      {headerLink && <a href={headerLink()}>External Link</a>}
    </header>
  );
};
```

### 파라미터화된 라우트

`RouteRef`에는 이름과 타입이 있는 파라미터를 추가할 수 있다. 파라미터는 생성할 때 선언하며, 앱의 경로에 해당 파라미터가 있어야 하고 `useRouteRef`를 사용할 때 파라미터를 반드시 넘겨야 한다.

다음은 파라미터화된 라우트를 생성하고 사용하는 예시다.

```tsx
// 파라미터화된 라우트 생성
const myRouteRef = createRouteRef({
  id: 'myroute',
  params: ['name']
})

// 앱에서. MyPage는 myRouteRef를 mountPoint로 지정한 라우터블 익스텐션이다
<Route path='/my-page/:name' element={<MyPage />}/>

// 컴포넌트 안에서 사용
const myRoute = useRouteRef(myRouteRef)
return (
  <div>
    <a href={myRoute({name: 'a'})}>A</a>
    <a href={myRoute({name: 'b'})}>B</a>
  </div>
)
```

현재는 파라미터화된 `ExternalRouteRef`를 만들 수 없고, 외부 라우트를 파라미터화된 라우트에 바인딩할 수도 없다. 다만 필요하면 앞으로 추가될 수 있다.

### 서브라우트

마지막으로 만들 수 있는 라우트 참조는 `SubRouteRef`다. 절대 경로 `RouteRef`를 기준으로 고정된 상대 경로의 라우트 참조를 만들 때 쓴다. 라우터블 익스텐션 컴포넌트의 서브 라우트에 마운트된 페이지가 있고, 다른 플러그인이 그 페이지로 라우팅할 수 있게 하려는 경우에 유용하다.

예를 들면 다음과 같다.

```tsx
// routes.ts
const rootRouteRef = createRouteRef({ id: 'root' });
const detailsRouteRef = createSubRouteRef({
  id: 'root-sub',
  parent: rootRouteRef,
  path: '/details',
});

// plugin.ts
export const myPlugin = createPlugin({
  routes: {
    root: rootRouteRef,
    details: detailsRouteRef,
  },
});

export const MyPage = myPlugin.provide(
  createRoutableExtension({
    name: 'MyPage',
    component: () => import('./components/MyPage').then(m => m.MyPage),
    mountPoint: rootRouteRef,
  }),
);

// components/MyPage.tsx
const MyPage = () => (
  <Routes>
    {/* myPlugin.routes.root will take the user to this page */}
    <Route path="/" element={<IndexPage />} />

    {/* myPlugin.routes.details will take the user to this page */}
    <Route path="/details" element={<DetailsPage />} />
  </Routes>
);
```

### 카탈로그 컴포넌트

앱의 카탈로그 엔티티 페이지를 구조화하고 상황별로 렌더링할 콘텐츠를 고르도록 `@backstage/catalog` 플러그인은 `EntitySwitch` 컴포넌트를 제공한다. `EntitySwitch.Case` 자식 목록에서 렌더링할 엘리먼트를 최대 하나 선택하는 방식으로 동작한다.

예를 들어 kind가 `"Template"`인 모든 엔티티는 `MyTemplate` 컴포넌트로, 나머지 모든 엔티티는 `MyOther` 컴포넌트로 렌더링하려면 다음과 같이 한다.

```tsx
<EntitySwitch>
  <EntitySwitch.Case if={isKind('template')}>
    <MyTemplate />
  </EntitySwitch.Case>

  <EntitySwitch.Case>
    <MyOther />
  </EntitySwitch.Case>
</EntitySwitch>

// 원하면 더 짧게 쓸 수 있다:
<EntitySwitch>
  <EntitySwitch.Case if={isKind('template')} children={<MyTemplate />}/>
  <EntitySwitch.Case children={<MyOther />}/>
</EntitySwitch>
```

`EntitySwitch` 컴포넌트는 선택한 엔티티를 `if` prop의 함수에 넘겼을 때 `true`를 반환하는 첫 번째 `EntitySwitch.Case`의 자식을 렌더링한다. 어느 case에도 맞지 않으면 아무 자식도 렌더링하지 않고, `if` 필터 함수를 지정하지 않은 case는 항상 일치한다. `if` 프로퍼티는 `(entity: Entity) => boolean` 타입의 단순한 함수다. 예를 들어 `isKind`는 다음과 같이 구현할 수 있다.

```ts
function isKind(kind: string) {
  return (entity: Entity) => entity.kind.toLowerCase() === kind.toLowerCase();
}
```

`@backstage/catalog` 플러그인은 `isKind`, `isComponentType`, `isResourceType`, `isEntityWith`, `isNamespace`라는 내장 조건을 몇 가지 제공한다.

`EntitySwitch` 컴포넌트 외에도 카탈로그 플러그인은 새 `EntityLayout` 컴포넌트를 내보낸다. `EntityPageLayout` 컴포넌트를 조금 고쳐 대체한 것이며, 아래 앱 마이그레이션 절에서 더 자세히 소개한다.

**참고**: 이 문서의 나머지는 기존 애플리케이션을 위에서 설명한 새 컴포저빌리티 시스템으로 마이그레이션하는 방법을 다룬다.

## 기존 플러그인 포팅

기존 플러그인을 새 컴포저빌리티 시스템으로 포팅하는 상위 단계는 다음과 같다.

- `createPlugin` 안에서 `router.addRoute`나 `router.registerRoute`를 쓰던 부분을 제거하고, 대신 페이지 컴포넌트를 라우터블 익스텐션으로 내보낸다.
- `Router` export는 라우터블 익스텐션으로 바꾼다.
- 카탈로그 개요 카드 같은 일반 컴포넌트 export는 컴포넌트 익스텐션으로 바꾼다.
- `RouteRef`를 더 이상 내보내지 않고 `createPlugin`에 전달한다.
- `RouteRef`를 props로 받거나 다른 플러그인에서 import하지 않는다. 대신 `ExternalRouteRef`를 만들어 대체하고 `createPlugin`에 전달한다.
- 그 밖에 내보내는 심볼은 아래 명명 패턴 표에 따라 이름을 바꾼다.

기존 export와 설정을 제거하는 것은 어떤 플러그인에서든 호환성을 깨는 변경이다. 하위 호환성이 필요하다면, 새로 추가하는 동안 기존 코드를 deprecated로 표시하고 나중에 제거한다.

### 명명 패턴

import 별칭을 피하고 의도를 분명히 하려고 export 명명 패턴을 많이 바꿨다. 아래 표를 참고해 새 이름을 정한다.

| 설명                 | 기존 패턴                    | 새 패턴           | 예시                                                 |
| -------------------- | ---------------------------- | ----------------- | ---------------------------------------------------- |
| 최상위 페이지        | `Router`                     | `\*Page`          | `CatalogIndexPage`, `SettingsPage`, `LighthousePage` |
| 엔티티 탭 콘텐츠     | `Router`                     | `Entity\*Content` | `EntityJenkinsContent`, `EntityKubernetesContent`    |
| 엔티티 개요 카드     | `\*Card`                     | `Entity\*Card`    | `EntitySentryCard`, `EntityPagerDutyCard`            |
| 엔티티 조건          | `isPluginApplicableToEntity` | `is\*Available`   | `isPagerDutyAvailable`, `isJenkinsAvailable`         |
| 플러그인 인스턴스    | `plugin`                     | `\*Plugin`        | `jenkinsPlugin`, `catalogPlugin`                     |
