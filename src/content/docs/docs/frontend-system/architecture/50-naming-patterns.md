---
title: 프론트엔드 시스템 이름 짓기 패턴
slug: docs/frontend-system/architecture/naming-patterns
description: 프론트엔드 시스템의 이름 짓기 패턴
sidebar:
  label: 이름 짓기 패턴
---

프론트엔드 시스템 안에서 지켜야 할 이름 짓기 패턴이다. 이 패턴을 따르면 패키지 전반에서 export와 ID를 일관되게 유지할 수 있고, export와 ID의 용도와 의도를 이해하기도 쉬워진다.

원칙적으로 모든 이름은 카멜 케이스로 써야 한다. 예외는 플러그인 ID와 익스텐션 ID로, 이들은 케밥 케이스를 써야 한다.

## 플러그인

| 설명 | 패턴         | 예                                    |
| ---- | ------------ | ------------------------------------- |
| ID   | `'<id>'`     | `'catalog'`, `'user-settings'`        |
| 심볼 | `<id>Plugin` | `catalogPlugin`, `userSettingsPlugin` |

예:

```ts
// 이 선언은 테스트에서 내부적으로만 쓴다. 바로 default export로 내보내도 된다.
export const userSettingsPlugin = createFrontendPlugin({
  pluginId: 'user-settings',
  ...
})

// 플러그인 인스턴스는 패키지의 default export여야 한다. 보통 src/index.ts에 둔다
export { userSettingsPlugin as default } from './plugin';
```

플러그인 인스턴스에 이 이름 짓기 패턴을 쓰지만, 이는 패키지 안에서 내부적으로 쓸 때만 해당한다는 점에 유의한다. 플러그인은 항상 플러그인 패키지의 default export로 내보낸다.

## 익스텐션

| 설명         | 패턴                            | 예                                                                  |
| ------------ | ------------------------------- | ------------------------------------------------------------------- |
| 블루프린트   | `<Kind>Blueprint`               | `PageBlueprint`, `EntityCardBlueprint`                              |
| ID           | `[<kind>:]<namespace>[/<name>]` | `'core.nav'`, `'page:user-settings'`, `'entity-card:catalog/about'` |
| 심볼         | `<namespace>[<Name>][<Kind>]`   | `coreNav`, `userSettingsPage`, `catalogAboutEntityCard`             |

새 익스텐션을 만들 때 ID를 직접 지정하는 일은 없다. 대신 ID를 이루는 kind, namespace, name 부분을 간접적으로 또는 직접 지정한다. kind는 항상 익스텐션 블루프린트가 제공하며, 유일한 예외는 `createExtension`을 직접 쓰는 경우다. 플러그인이 제공하는 익스텐션은 기본적으로 namespace가 플러그인 ID로 정해지므로, 보통은 기존 익스텐션을 오버라이드하려는 경우에만 namespace를 명시하면 된다. name도 선택 사항이며, 주로 kind와 namespace가 같은 여러 익스텐션을 구분하는 데 쓴다. 플러그인에서 같은 kind의 익스텐션을 서로 구분할 필요가 없다면 name은 생략해도 된다.

예:

```ts
// 'page' kind의 익스텐션을 만드는 데 쓰는 익스텐션 블루프린트다.
export const PageBlueprint = createExtensionBlueprint({
  kind: 'page',
  // ...
});

// namespace는 플러그인 ID에서 추론되며, 여기서는 'catalog'다
// 이 익스텐션의 최종 ID는 'page:catalog/entity'가 된다
const catalogEntityPage = PageBlueprint.make({
  name: 'entity',
  // ...
});

// catalog 플러그인이 이 kind의 익스텐션을 하나만 제공하므로 name을 생략한다
// 이 익스텐션의 최종 ID는 'search-result-list-item:catalog'가 된다
const catalogSearchResultListItem = SearchResultListItemBlueprint.make({
  // ...
});

// 익스텐션 자체는 export하지 않고 플러그인 인스턴스만 export한다는 점에 유의한다
export const catalogPlugin = createFrontendPlugin({
  pluginId: 'catalog',
  extensions: [catalogEntityPage, catalogSearchResultListItem /* ... */],
});
```

## 익스텐션 데이터

| 설명             | 패턴                                  | 예                                                                            |
| ---------------- | ------------------------------------- | ----------------------------------------------------------------------------- |
| 인터페이스       | `<Name>ExtensionData`                 | `SearchResultItemExtensionData`                                               |
| 독립형 참조      | `<name>ExtensionDataRef`              | `searchResultItemExtensionDataRef`                                            |
| 독립형 ID        | `<namespace>.<name>`                  | `'search.search-result-item'`                                                 |
| 그룹형 참조      | `<group>ExtensionData.<name>`         | `coreExtensionData.reactElement`, `catalogFilterExtensionData.functionFilter` |
| 그룹형 ID        | `<group>.<name>`                      | `'core.react-element'`, `'catalog-filter.function-filter'`                    |
| 생성자 참조      | `create<Kind>Extension.<name>DataRef` | `createGraphiQLEndpointExtension.endpointDataRef`                             |
| 생성자 ID        | `<namespace>.<kind>.<name>`           | `'graphiql.graphiql-endpoint.endpoint'`                                       |

익스텐션 데이터 참조는 쓰임새에 따라 몇 가지 방법으로 정의할 수 있으며, 아래에서 모두 다룬다.

#### 독립형 익스텐션 데이터

익스텐션 데이터를 정의하는 가장 간단한 방법은 독립형 참조다. 특정 종류의 익스텐션과 밀접하게 묶이지 않은 참조 하나를 export하려는 경우에 유용하다. 다만 참조마다 export가 하나씩 늘어나므로, 가능하면 나머지 두 방법을 쓰는 편이 좋다.

```ts
// 별도의 이름 있는 타입 선언은 맞춤형 복합 익스텐션 데이터 타입에만 필요하다
export interface SearchResultItemExtensionData {
  /* ... */
}

export const searchResultItemExtensionDataRef =
  createExtensionDataRef<SearchResultItemExtensionData>().with({
    id: 'search.search-result-item',
  });
```

#### 그룹형 익스텐션 데이터

독립형과 비슷하지만, 범용으로 쓸 여러 익스텐션 데이터를 묶어서 export하려는 경우에 쓴다. 따로따로 export하지 않아도 되고, 관련된 익스텐션 데이터 참조를 찾기도 쉬워진다. 그룹 이름은 보통 export하는 패키지의 namespace, 대개 플러그인 ID와 같아야 한다. 그룹을 더 구체적으로 나눠야 한다면 namespace를 접두사로 붙여야 한다.

```ts
export const coreExtensionData = {
  reactElement: createExtensionDataRef<ReactElement>().with({
    id: 'core.react-element',
  }),
  routePath: createExtensionDataRef<string>().with({
    id: 'core.route-path',
  }),
};
```

#### 익스텐션 생성자 익스텐션 데이터

특정 익스텐션 생성자만 만들어 내는 데이터라면 이 방법으로 정의하는 것이 편리하다. 추가 export가 필요 없고, 이 데이터가 특정 종류의 익스텐션에 속한다는 점을 분명히 드러낸다.

```ts
export function createGraphiQLEndpointExtension(options) {
  /* ... */
}

// TypeScript namespace를 써서 익스텐션 데이터 참조를 익스텐션 생성자와 병합한다
export namespace createGraphiQLEndpointExtension {
  export const endpointDataRef = createExtensionDataRef</* ... */>().with({
    id: 'graphiql.graphiql-endpoint.endpoint',
  });
}
```

## 익스텐션 입력

익스텐션 입력에는 모든 입력 유형에 대한 이름 짓기 패턴이 있지는 않지만, 알아보기 쉬운 입력 이름을 쓰도록 권장하는 몇 가지 유스케이스가 있다.

| 이름       | 설명                                                                                                                       |
| ---------- | -------------------------------------------------------------------------------------------------------------------------- |
| `children` | `coreExtensionData.reactElement` 데이터만 받는 익스텐션 입력. React의 `children` 속성과 같은 방식으로 쓴다. |
