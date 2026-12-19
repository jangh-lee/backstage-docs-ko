---
title: 플러그인으로 앱 설정하기(기존 프론트엔드 시스템)
description: 플러그인으로 앱을 설정하는 방법을 다룬 문서
---

::::note
이 문서는 아직 기존 프론트엔드 시스템을 쓰는 Backstage 앱을 위한 문서다.
앱이 새 프론트엔드 시스템을 쓴다면 대신
[현재 가이드](./configure-app-with-plugins.md)를 읽는다.
::::

대상: 개발자

:::note
Backstage 플러그인은 주로 [TypeScript](https://www.typescriptlang.org), [Node.js](https://nodejs.org), [React](https://reactjs.org)로 작성한다. 이 기술을 이해하고 있으면 Backstage를 원하는 대로 바꿔 나갈 때 도움이 된다!
:::

## 요약

Backstage 플러그인은 필요에 맞게 앱을 바꿔 준다. [플러그인 디렉터리](https://backstage.io/plugins)에는
CI/CD, 모니터링, 감사 등 흔히 필요한 인프라 기능을 위한
플러그인이 있다.

## 앱에 기존 플러그인 추가하기

다음 단계는 [Backstage 앱을 만들었고](./index.md)
여기에 기존 플러그인을 추가하려 한다고
가정한다.

Backstage용 플러그인은 [커뮤니티 플러그인 리포지터리](https://github.com/backstage/community-plugins)나 [Backstage 플러그인 디렉터리](https://backstage.io/plugins) 등에서 많이 찾을 수 있다.

Backstage 앱에 플러그인을 추가하는 과정은 대개 간단하다. 각 플러그인에는 설치와 설정 방법을 담은 문서가 따로 있는 것이 이상적이다. 이 예시에서는 Backstage 앱에 [Tech Radar 플러그인](https://github.com/backstage/community-plugins/tree/main/workspaces/tech-radar/plugins/tech-radar)을 추가한다.

1. 플러그인의 npm 패키지를 리포지터리에 추가한다.

   ```bash title="From your Backstage root directory"
   yarn --cwd packages/app add @backstage-community/plugin-tech-radar
   ```

   플러그인은 루트 `package.json`이 아니라 `app` 패키지에 추가한다는 점에
   주의한다. Backstage 앱은 [Yarn 워크스페이스](https://classic.yarnpkg.com/en/docs/workspaces/)를 쓰는
   모노레포로 구성된다. 프론트엔드 UI 플러그인은 보통 `app` 폴더에, 백엔드 플러그인은 `backend` 폴더에 추가한다. 위 예시에서는 프론트엔드 플러그인을 추가하므로 `app` 패키지에 추가했다.

2. 이제 앱 라우트를 수정해 Tech Radar가 내보내는 라우터 컴포넌트를 넣는다. 예를 들면 다음과 같다.

   ```tsx title="packages/app/src/App.tsx"
   /* highlight-add-start */
   import { TechRadarPage } from '@backstage-community/plugin-tech-radar';
   /* highlight-add-end */

   const routes = (
     <FlatRoutes>
       /* highlight-add-start */
       <Route
         path="/tech-radar"
         element={<TechRadarPage width={1500} height={800} />}
       />
       /* highlight-add-end */
     </FlatRoutes>
   );
   ```

   이것은 하나의 예시일 뿐이다. Tech Radar 플러그인 추가를 이어 가려면 [여기](https://github.com/backstage/community-plugins/tree/main/workspaces/tech-radar/plugins/tech-radar)를 참고한다. Backstage 인스턴스마다 필요에 따라 여러 페이지, 탭 등에
   콘텐츠나 카드를 통합할 수 있다는 점을 기억한다. 또한 이 예시처럼 단독으로
   쓰도록 설계된 플러그인도 있지만, 특정 소프트웨어 카탈로그 엔티티에 주석을 달거나
   이를 지원하려고 만든 플러그인도 있다. 이런 플러그인은 앱의 다른 곳에 추가한다.

### 사이드바에 플러그인 페이지 추가하기

[@backstage/create-app](./index.md)으로 만든 표준 Backstage 앱에서는
사이드바를 `packages/app/src/components/Root/Root.tsx`에서 관리한다.
이 파일은 앱의 `Sidebar` 요소 전체를 내보낸다. 새 `SidebarItem` 요소를 추가해
항목을 늘릴 수 있다.

예를 들어 `api-docs` 플러그인을 설치했다면 그에 맞는 `SidebarItem`은
다음과 같을 수 있다.

```tsx title="packages/app/src/components/Root/Root.tsx"
// Material UI에서 아이콘을 가져온다
import ExtensionIcon from '@material-ui/icons/Extension';

// ... AppSidebar 컴포넌트 안에서
<SidebarItem icon={ExtensionIcon} to="api-docs" text="APIs" />;
```

직접 만든 SVG를 아이콘 컴포넌트로 바로 쓸 수도 있다. 크기를 Material UI
[SvgIcon](https://material-ui.com/api/svg-icon/)의 기본값인 24x24px에 맞추고,
다음과 같이 SVG 요소를 `SvgIcon` 컴포넌트로 감싸기만 하면
된다.

```tsx
import SvgIcon, { SvgIconProps } from '@material-ui/core/SvgIcon';

export const ExampleIcon = (props: SvgIconProps) => (
  <SvgIcon {...props}>
    <g>
      <path ... />
      <path ... />
    </g>
  </SvgIcon>
);
```

모바일 기기에서는 `Sidebar`가 화면 아래쪽에 표시된다. 사용 경험을 바꾸려면
`SidebarItems`를 `SidebarGroup`으로 묶거나(예시 1) 링크가 있는 `SidebarGroup`을
만들 수 있다(예시 2). 모든 `SidebarGroup`은 하단 내비게이션에 아이콘과 함께
표시된다.

```tsx
// 예시 1
<SidebarGroup icon={<MenuIcon />} label="Menu">
  ...
  <SidebarItem icon={ExtensionIcon} to="api-docs" text="APIs" />
  ...
<SidebarGroup />
```

```tsx
// 예시 2
<SidebarGroup label="Search" icon={<SearchIcon />} to="/search">
  ...
  <SidebarItem icon={ExtensionIcon} to="api-docs" text="APIs" />
  ...
<SidebarGroup />
```

`SidebarGroup`을 지정하지 않으면 기본 메뉴가 `Sidebar` 내용을
표시한다.
