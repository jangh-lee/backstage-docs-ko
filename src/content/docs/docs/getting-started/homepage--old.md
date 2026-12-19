---
title: Backstage 홈페이지 설정과 사용자 정의 (기존 프론트엔드 시스템)
description: Backstage 홈페이지를 설정하고 사용자 정의하는 방법을 설명한다
---

::::note
이 문서는 아직 기존 프론트엔드 시스템을 쓰는 Backstage 앱을 위한 것이다. 앱이 새 프론트엔드 시스템을 쓴다면 [현재 홈페이지 가이드](./homepage.md)를 읽는다.
::::

## 홈페이지

좋은 Backstage 홈페이지는 플랫폼의 접근성을 크게 높일 수 있다. 사용자가 필요한 것을 모두 홈페이지에서 찾고, Backstage의 직접 URL을 기억할 필요가 없도록 만들어야 한다. [Home 플러그인](https://github.com/backstage/backstage/tree/master/plugins/home)은 Backstage 홈페이지를 구성하는 시스템을 제공해, 관련 정보를 보여 주고 흔한 작업의 편리한 바로 가기를 마련한다. 이 시스템은 구성 가능성을 염두에 두고 설계되었다. 누구나 어떤 컴포넌트로든 기여해 어떤 홈페이지에든 넣을 수 있는 열린 생태계를 목표로 한다.

앱 통합 담당자에게 이 시스템은 조직의 요구에 맞는 홈페이지를 자유롭게 설계할 수 있도록 구성형으로 만들어져 있다. 홈페이지에 들어갈 구성 요소를 기여하려는 컴포넌트 개발자에게는 여러 부분을 묶어 내보내는 편리한 인터페이스가 있으며, 오류 경계(error boundary)와 지연 로딩은 내부에서 처리된다.

이 튜토리얼을 마치면 다음을 얻는다.

- 소프트웨어 카탈로그 대신 전용 홈페이지가 있는 Backstage 앱.
- 홈페이지의 구성 가능성에 대한 이해와, 조직에 맞게 사용자 정의를 시작하는 방법.

### 사전 요구 사항

시작하기 전에 다음을 확인한다.

- [`@backstage/create-app`](./index.md#creating-and-running-a-backstage-application)으로 독립 실행형 Backstage 앱을 직접 만들었고, [backstage](https://github.com/backstage/backstage) 리포지터리의 포크를 쓰고 있지 않다.
- 기존 홈페이지가 없고, Backstage를 열면 기본적으로 소프트웨어 카탈로그로 리디렉션된다.

이제 home 플러그인을 설치하고 Backstage 앱에 간단한 홈페이지를 만들어 보자.

## 설정

### 1. 플러그인 설치

```bash title="From your Backstage root directory"
yarn --cwd packages/app add @backstage/plugin-home
```

### 2. 새 HomePage 컴포넌트 만들기

`packages/app` 디렉터리 안에 새 홈페이지 컴포넌트가 들어갈 파일을 만든다. `packages/app/src/components/home/HomePage.tsx`를 만들고 다음 초기 코드를 넣는다.

```tsx
export const HomePage = () => (
  /* We will shortly compose a pretty homepage here. */
  <h1>Welcome to Backstage!</h1>
);
```

### 3. 루트 `/` 라우트의 라우터 수정

아직 홈페이지가 없다면 카탈로그 홈페이지를 홈페이지로 쓰도록 리디렉션이 설정되어 있을 가능성이 높다.

`packages/app/src/App.tsx`에서 다음을 찾는다.

```tsx title="packages/app/src/App.tsx"
const routes = (
  <FlatRoutes>
    <Navigate key="/" to="catalog" />
    {/* ... */}
  </FlatRoutes>
);
```

`<Navigate>` 줄을 바꿔서 앞 단계에서 만든 새 컴포넌트를 새 홈페이지로 쓰자.

```tsx title="packages/app/src/App.tsx"
/* highlight-add-start */
import { HomepageCompositionRoot } from '@backstage/plugin-home';
import { HomePage } from './components/home/HomePage';
/* highlight-add-end */

const routes = (
  <FlatRoutes>
    {/* highlight-remove-next-line */}
    <Navigate key="/" to="catalog" />
    {/* highlight-add-start */}
    <Route path="/" element={<HomepageCompositionRoot />}>
      <HomePage />
    </Route>
    {/* highlight-add-end */}
    {/* ... */}
  </FlatRoutes>
);
```

### 4. 사이드바 항목 수정

Backstage 사이드바의 "Home" 라우트가 새 홈페이지를 가리키도록 수정하자. 카탈로그를 빠르게 여는 사이드바 항목도 추가한다.

| 변경 전                                                                           | 변경 후                                                                     |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| ![카탈로그가 없는 사이드바](../assets/getting-started/sidebar-without-catalog.png) | ![카탈로그가 있는 사이드바](../assets/getting-started/sidebar-with-catalog.png) |

Backstage 사이드바 코드는 [`packages/app-legacy/src/components/Root/Root.tsx`](https://github.com/backstage/backstage/blob/master/packages/app-legacy/src/components/Root/Root.tsx)에 있을 가능성이 높다.

다음과 같이 수정하자.

```tsx title="packages/app/src/components/Root/Root.tsx"
/* highlight-add-next-line */
import CategoryIcon from '@material-ui/icons/Category';

export const Root = ({ children }: PropsWithChildren<{}>) => (
  <SidebarPage>
    <Sidebar>
      <SidebarLogo />
      {/* ... */}
      <SidebarGroup label="Menu" icon={<MenuIcon />}>
        {/* Global nav, not org-specific */}
        {/* highlight-remove-next-line */}
        <SidebarItem icon={HomeIcon} to="catalog" text="Home" />
        {/* highlight-add-start */}
        <SidebarItem icon={HomeIcon} to="/" text="Home" />
        <SidebarItem icon={CategoryIcon} to="catalog" text="Catalog" />
        {/* highlight-add-end */}
        <SidebarItem icon={ExtensionIcon} to="api-docs" text="APIs" />
        <SidebarItem icon={LibraryBooks} to="docs" text="Docs" />
        <SidebarItem icon={LayersIcon} to="explore" text="Explore" />
        <SidebarItem icon={CreateComponentIcon} to="create" text="Create..." />
        {/* End global nav */}
        <SidebarDivider />
        {/* ... */}
      </SidebarGroup>
    </Sidebar>
  </SidebarPage>
);
```

이제 끝났다. _(조금 심심하지만)_ 홈페이지가 생겼을 것이다.

<!-- todo: Needs zoomable plugin -->

![빈 홈페이지 스크린샷](../assets/getting-started/simple-homepage.png)

다음 단계에서는 이 홈페이지를 흥미롭고 쓸모 있게 만든다.

#### 기본 템플릿 사용하기

홈페이지를 설정할 때 쓸 기본 홈페이지 템플릿([storybook 링크](https://backstage.io/storybook/?path=/story/plugins-home-templates--default-template))이 있다. Backstage 홈페이지 템플릿을 더 알아보려면 [블로그 발표 글](https://backstage.io/blog/2022/01/25/backstage-homepage-templates)을 참고한다.

<!-- TODO for later: detailed instructions for using one of these templates. -->

#### 홈페이지 구성하기

홈페이지를 구성하는 일은 일반 React 컴포넌트를 만드는 것과 다르지 않다. 즉 앱 통합 담당자는 원하는 콘텐츠를 자유롭게 넣을 수 있다. 다만 홈페이지를 염두에 두고 개발된 컴포넌트도 있다. 홈페이지를 구성할 때 쓸 컴포넌트를 찾는다면 storybook의 [홈페이지 컴포넌트 모음](https://backstage.io/storybook?path=/story/plugins-home-components)을 살펴본다. 필요에 맞는 컴포넌트가 없는데 기여하고 싶다면 [기여 문서](https://github.com/backstage/backstage/blob/master/plugins/home/README.md#contributing)를 확인한다.

> 제공되는 홈페이지 템플릿을 쓰고 싶다면 storybook의 "Home" 플러그인 아래에서 [템플릿](https://backstage.io/storybook/?path=/story/plugins-home-templates)을 찾을 수 있다. 템플릿을 기여하고 싶다면
> [기여 문서](https://github.com/backstage/backstage/blob/master/plugins/home/README.md#contributing)를 참고한다

```tsx
import Grid from '@material-ui/core/Grid';
import { HomePageCompanyLogo } from '@backstage/plugin-home';

export const HomePage = () => (
  <Grid container spacing={3}>
    <Grid item xs={12} md={4}>
      <HomePageCompanyLogo />
    </Grid>
  </Grid>
);
```
