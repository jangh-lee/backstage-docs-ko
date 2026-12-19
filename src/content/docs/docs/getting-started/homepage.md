---
title: Backstage 홈페이지 설정과 사용자 정의
description: Backstage 홈페이지를 설정하고 사용자 정의하는 방법을 설명한다
---

::::note
이 문서는 새 Backstage 앱의 기본값인 새 프론트엔드 시스템을 기준으로 쓰였다. Backstage 앱이 아직 기존 프론트엔드 시스템을 쓴다면 [기존 프론트엔드 시스템용 가이드](./homepage--old.md)를 읽는다.
::::

## 홈페이지

[Home 플러그인](https://github.com/backstage/backstage/tree/master/plugins/home)은 Backstage 앱에 홈페이지를 제공해, 사용자가 URL을 외우지 않고도 필요한 것을 찾을 수 있게 한다. 드래그 앤 드롭 그리드 레이아웃과 내장 위젯 모음이 함께 제공된다. 사용자는 위젯을 추가, 제거, 재배치하고 크기를 바꿀 수 있으며, 레이아웃은 사용자별로 저장된다.

이 가이드에서 다루는 내용은 다음과 같다.

- home 플러그인을 설치해 시작 페이지로 만들기.
- 쓸 수 있는 위젯과 설정 방법.
- 직접 위젯과 레이아웃을 만드는 방법.

### 사전 요구 사항

시작하기 전에 다음을 확인한다.

- [`@backstage/create-app`](./index.md#creating-and-running-a-backstage-application)으로 독립 실행형 Backstage 앱을 직접 만들었고, [backstage](https://github.com/backstage/backstage) 리포지터리의 포크를 쓰고 있지 않다.
- 기존 홈페이지가 없고, Backstage를 열면 기본적으로 소프트웨어 카탈로그로 리디렉션된다.

## 설정

### 1. 플러그인 설치

```bash title="From your Backstage root directory"
yarn --cwd packages/app add @backstage/plugin-home
```

설치하면 플러그인은 기본 기능 디스커버리를 통해 앱에서 사용할 수 있다. 다른 설치 방법은 [플러그인 설치](../frontend-system/building-apps/05-installing-plugins.md)를 참고한다.

### 2. 홈페이지를 루트 라우트로 설정하기

홈페이지는 기본적으로 `/home`에 있다. `/`의 시작 페이지로 만들려면 `app-config.yaml`에 다음을 추가한다.

```yaml title="app-config.yaml"
app:
  extensions:
    - page:home:
        config:
          path: /
```

플러그인이 사이드바에 "Home" 내비게이션 항목을 자동으로 추가한다.

### 3. 방문 추적 활성화하기(선택)

방문 추적은 사용자가 이동한 페이지를 기록한다. Most Visited와 Recently Visited 위젯이 이 데이터를 사용한다. **기본적으로 비활성화**되어 있다.

활성화하면 방문 데이터는 다음 두 곳 중 한 곳에 저장된다.

- 영구 저장소를 갖춘 UserSettings 플러그인이 있다면 UserSettings 저장소(권장). 데이터가 기기 간에 동기화된다.
- 영구 저장소를 쓸 수 없으면 대체 수단으로 브라우저 로컬 스토리지.

활성화하려면 `app-config.yaml`에 다음 익스텐션을 추가한다.

```yaml title="app-config.yaml"
app:
  extensions:
    - api:home/visits: true
    - app-root-element:home/visit-listener: true
```

## 사용할 수 있는 위젯

다음 위젯은 기본으로 제공되며, 홈페이지를 편집할 때 **Add Widget** 대화상자에 나타난다.

### Home 플러그인 위젯

이 위젯은 `@backstage/plugin-home`에서 제공한다.

| 위젯             | 익스텐션 ID                              | 설명                                                                |
| :--------------- | :--------------------------------------- | :------------------------------------------------------------------ |
| Starred Entities | `home-page-widget:home/starred-entities` | 카탈로그에서 즐겨찾기한 엔티티를 보여 준다.                         |
| Toolkit          | `home-page-widget:home/toolkit`          | 설정할 수 있는 링크와 도구 모음.                                    |
| World Clocks     | `home-page-widget:home/world-clock`      | 설정한 시간대의 시계를 표시한다.                                    |
| Most Visited     | `home-page-widget:home/most-visited`     | 가장 자주 방문한 페이지를 보여 준다. 방문 추적이 필요하다.          |
| Recently Visited | `home-page-widget:home/recently-visited` | 최근 방문한 페이지를 보여 준다. 방문 추적이 필요하다.               |
| Random Joke      | `home-page-widget:home/random-joke`      | 무작위 프로그래밍 농담을 보여 준다.                                 |

### 검색 플러그인 위젯

이 위젯은 `@backstage/plugin-search`에서 제공한다.

| 위젯       | 익스텐션 ID                          | 설명                                                |
| :--------- | :----------------------------------- | :-------------------------------------------------- |
| Search Bar | `home-page-widget:search/search-bar` | 제출하면 검색 페이지로 이동하는 검색창.             |

:::note
검색창 위젯을 쓰려면 `@backstage/plugin-search`를 설치해야 한다.
:::

### 스캐폴더 플러그인 위젯

이 위젯은 `@backstage/plugin-scaffolder`에서 제공한다.

| 위젯               | 익스텐션 ID                                      | 설명                                                                                                 |
| :----------------- | :----------------------------------------------- | :--------------------------------------------------------------------------------------------------- |
| Featured Templates | `home-page-widget:scaffolder/featured-templates` | 설정할 수 있는 카탈로그 태그(기본값 `featured`)가 붙은 소프트웨어 템플릿을 보여 준다.                |

:::note
Featured Templates 위젯을 쓰려면 `@backstage/plugin-scaffolder`를 설치해야 한다.
:::

### 커뮤니티 위젯

[Backstage community-plugins 리포지터리](https://github.com/backstage/community-plugins)에는 추가 플러그인이 있으며, 그중 일부는 홈페이지 위젯을 제공한다. 어떤 플러그인이든 `@backstage/plugin-home-react/alpha`의 `HomePageWidgetBlueprint`를 사용해 홈페이지에 위젯을 기여할 수 있다.

## 위젯 설정하기

일부 위젯은 `app-config.yaml`로 설정할 수 있다. 익스텐션 ID로 위젯을 지정한다.

### Toolkit

Toolkit 위젯은 링크를 격자로 보여 준다. 링크와 아이콘을 설정할 수 있다.

```yaml title="app-config.yaml"
app:
  extensions:
    - home-page-widget:home/toolkit:
        config:
          tools:
            - url: https://backstage.io/docs
              label: Docs
              icon: docs
            - url: https://github.com/backstage/backstage
              label: GitHub
              icon: github
            - url: https://backstage.io/plugins
              label: Plugins Directory
              icon: kind:component
```

`icon` 필드는 앱의 아이콘 API로 해석된다. 등록된 모든 아이콘을 쓸 수 있으며, 카탈로그 엔티티 `kind`용 `kind:` 접두사 아이콘도 쓸 수 있다.

### World Clocks

표시할 시간대와 시간 형식을 설정한다.

```yaml title="app-config.yaml"
app:
  extensions:
    - home-page-widget:home/world-clock:
        config:
          customTimeFormat:
            hour12: false
          clockConfigs:
            - label: NYC
              timeZone: America/New_York
            - label: UTC
              timeZone: UTC
            - label: STO
              timeZone: Europe/Stockholm
            - label: TYO
              timeZone: Asia/Tokyo
```

### Featured Templates

Featured Templates 위젯은 `metadata.tags`에 설정 가능한 태그가 들어 있는 카탈로그의 모든 템플릿을 카탈로그가 반환하는 순서대로 보여 준다. 카드를 선택하면 템플릿 폼이 열리고, 비어 있을 때는 템플릿 페이지로 가는 링크가 나타난다. 기본적으로 위젯 제목은 `Featured Templates`이고 `featured` 태그를 찾는다.

```yaml
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: nodejs-service
  title: Node.js Service
  tags:
    - featured
```

제목과 태그는 모두 바꿀 수 있다.

```yaml
app:
  extensions:
    - home-page-widget:scaffolder/featured-templates:
        config:
          title: Golden Paths
          tag: golden-path
```

### 위젯 비활성화하기

**Add Widget** 대화상자에서 위젯을 숨기려면 `false`로 설정한다.

```yaml title="app-config.yaml"
app:
  extensions:
    - home-page-widget:home/random-joke: false
```

## 기본 레이아웃 설정하기

`page:home`의 `defaultConfig` 옵션은 사용자가 아무것도 사용자 정의하지 않았을 때 보게 되는 그리드 레이아웃을 정의한다. 각 항목은 위젯을 그리드의 특정 위치와 크기에 배치한다.

```yaml title="app-config.yaml"
app:
  extensions:
    - page:home:
        config:
          path: /
          defaultConfig:
            - component: HomePageSearchBar
              column: 0
              row: 0
              width: 12
              height: 2
              deletable: false
            - component: HomePageStarredEntities
              column: 0
              row: 2
              width: 4
              height: 4
            - component: HomePageToolkit
              column: 4
              row: 2
              width: 4
              height: 3
            - component: HomePageWorldClock
              column: 8
              row: 2
              width: 4
              height: 3
```

`defaultConfig`의 각 항목은 다음 속성을 받는다.

| 속성        | 타입    | 설명                                                                  |
| :---------- | :------ | :-------------------------------------------------------------------- |
| `component` | string  | 위젯의 컴포넌트 이름(블루프린트의 `name` 파라미터).                   |
| `column`    | number  | 그리드에서의 열 위치(0부터 시작).                                     |
| `row`       | number  | 그리드에서의 행 위치(0부터 시작).                                     |
| `width`     | number  | 그리드 열 단위의 너비. 기본 그리드는 12열이다.                        |
| `height`    | number  | 그리드 행 단위의 높이.                                                |
| `movable`   | boolean | 사용자가 위젯을 옮길 수 있는지 여부. 기본값은 `true`.                 |
| `deletable` | boolean | 사용자가 위젯을 제거할 수 있는지 여부. 기본값은 `true`.               |
| `resizable` | boolean | 사용자가 위젯 크기를 바꿀 수 있는지 여부. 기본값은 `true`.            |

:::tip
편집 모드에서는 각 위젯이 열, 행, 너비, 높이 값을 표시한다. 이 값을 보고 `defaultConfig`에 넣을 알맞은 숫자를 정한다.
:::

## 사용자 정의 위젯 만들기

`@backstage/plugin-home-react/alpha`의 `HomePageWidgetBlueprint`로 직접 위젯을 추가할 수 있다. 위젯을 정의하고 프론트엔드 모듈로 감싼 뒤 앱에 등록한다.

### 기본 위젯

```ts title="packages/app/src/modules/home/homeModule.tsx"
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { HomePageWidgetBlueprint } from '@backstage/plugin-home-react/alpha';

const myWidget = HomePageWidgetBlueprint.make({
  name: 'my-widget',
  params: {
    name: 'MyWidget',
    title: 'My Custom Widget',
    description: 'A short description shown in the Add Widget dialog',
    components: () =>
      import('./MyWidgetComponent').then(m => ({
        Content: m.Content,
      })),
  },
});

export const homeModule = createFrontendModule({
  pluginId: 'home',
  extensions: [myWidget],
});
```

그런 다음 앱에 모듈을 등록한다.

```ts title="packages/app/src/App.tsx"
import { homeModule } from './modules/home';

export default createApp({
  features: [homeModule],
});
```

### 레이아웃 제약이 있는 위젯

위젯이 너무 작거나 너무 커지지 않도록 최소·최대 크기를 설정한다.

```ts
const myWidget = HomePageWidgetBlueprint.make({
  name: 'my-widget',
  params: {
    name: 'MyWidget',
    title: 'My Custom Widget',
    description: 'A widget with size constraints',
    components: () =>
      import('./MyWidgetComponent').then(m => ({
        Content: m.Content,
      })),
    layout: {
      height: { minRows: 4 },
      width: { minColumns: 3 },
    },
  },
});
```

### 사용자 설정이 있는 위젯

위젯은 사용자별 설정을 노출할 수 있다. 설정 스키마는 [react-jsonschema-form](https://rjsf-team.github.io/react-jsonschema-form/docs/) 규칙을 따른다.

```ts
const myWidget = HomePageWidgetBlueprint.make({
  name: 'my-widget',
  params: {
    name: 'MyWidget',
    title: 'My Custom Widget',
    description: 'A widget with user-configurable settings',
    components: () =>
      import('./MyWidgetComponent').then(m => ({
        Content: m.Content,
        Settings: m.Settings,
      })),
    settings: {
      schema: {
        title: 'Widget Settings',
        type: 'object',
        properties: {
          color: {
            title: 'Color',
            type: 'string',
            default: 'blue',
            enum: ['blue', 'red', 'green'],
          },
        },
      },
    },
  },
});
```

## 사용자 정의 홈페이지 레이아웃

기본 그리드가 요구에 맞지 않으면 통째로 바꿀 수 있다. `@backstage/plugin-home-react/alpha`의 `HomePageLayoutBlueprint`로, 설치된 위젯을 받아 원하는 방식으로 렌더링하는 레이아웃 컴포넌트를 만든다.

```ts title="packages/app/src/modules/home/homeModule.tsx"
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import {
  HomePageLayoutBlueprint,
  type HomePageLayoutProps,
} from '@backstage/plugin-home-react/alpha';
import { CustomHomepageGrid } from '@backstage/plugin-home';
import { Content, Header, Page } from '@backstage/core-components';
import { Fragment } from 'react';

const myLayout = HomePageLayoutBlueprint.make({
  params: {
    loader: async () =>
      function MyHomePageLayout({ widgets }: HomePageLayoutProps) {
        return (
          <Page themeId="home">
            <Header title="Welcome" />
            <Content>
              <CustomHomepageGrid>
                {widgets.map((widget, index) => (
                  <Fragment key={widget.name ?? index}>
                    {widget.component}
                  </Fragment>
                ))}
              </CustomHomepageGrid>
            </Content>
          </Page>
        );
      },
  },
});

export const homeModule = createFrontendModule({
  pluginId: 'home',
  extensions: [myLayout],
});
```

사용자 정의 레이아웃이 설치되어 있지 않으면 플러그인은 위젯을 `CustomHomepageGrid` 안에 렌더링하는 내장 기본 레이아웃으로 대체한다.

### 중복 위젯 막기

기본적으로 사용자는 같은 위젯의 인스턴스를 여러 개 추가할 수 있다. `CustomHomepageGrid`로 사용자 정의 레이아웃을 쓴다면 `preventDuplicateWidgets` prop을 넘겨 각 위젯을 인스턴스 하나로 제한할 수 있다. 이 옵션은 사용자 정의 레이아웃이 있어야 하며 app-config 설정으로는 노출되지 않는다.

```tsx
<CustomHomepageGrid preventDuplicateWidgets>
  {widgets.map((widget, index) => (
    <Fragment key={widget.name ?? index}>{widget.component}</Fragment>
  ))}
</CustomHomepageGrid>
```
