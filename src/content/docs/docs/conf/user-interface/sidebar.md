---
title: 사이드바 사용자 정의
description: 사이드바의 모양과 느낌을 사용자 정의하는 방법을 알아본다.
sidebar:
  label: 사이드바
---

앞에서 본 것처럼 Backstage 앱은 여러 방법으로 사용자 정의할 수 있다. 이 절에서는 사이드바를 사용자 정의하는 방법을 보여 준다.

## 사이드바 하위 메뉴

이 예제에서는 사이드바에 하위 메뉴를 추가해 확장하는 방법을 보여 준다.

1. 사이드바 코드가 있는 `packages/app/src/components/Root`의 `Root.tsx` 파일을 연다.
2. 그런 다음 `useApp`을 가져오는 다음 import를 추가한다.

   ```tsx title="packages/app/src/components/Root/Root.tsx"
   import { useApp } from '@backstage/core-plugin-api';
   ```

3. 이어서 `@backstage/core-components` import를 다음과 같이 고친다.

   ```tsx title="packages/app/src/components/Root/Root.tsx"
   import {
     Sidebar,
     sidebarConfig,
     SidebarDivider,
     SidebarGroup,
     SidebarItem,
     SidebarPage,
     SidebarScrollWrapper,
     SidebarSpace,
     useSidebarOpenState,
     Link,
     /* highlight-add-start */
     GroupIcon,
     SidebarSubmenu,
     SidebarSubmenuItem,
     /* highlight-add-end */
   } from '@backstage/core-components';
   ```

4. 마지막으로 `<SidebarItem icon={HomeIcon} to="catalog" text="Home" />`를 다음 코드로 바꾼다.

   ```tsx title="packages/app/src/components/Root/Root.tsx"
   <SidebarItem icon={HomeIcon} to="catalog" text="Home">
     <SidebarSubmenu title="Catalog">
       <SidebarSubmenuItem
         title="Domains"
         to="catalog?filters[kind]=domain"
         icon={useApp().getSystemIcon('kind:domain')}
       />
       <SidebarSubmenuItem
         title="Systems"
         to="catalog?filters[kind]=system"
         icon={useApp().getSystemIcon('kind:system')}
       />
       <SidebarSubmenuItem
         title="Components"
         to="catalog?filters[kind]=component"
         icon={useApp().getSystemIcon('kind:component')}
       />
       <SidebarSubmenuItem
         title="APIs"
         to="catalog?filters[kind]=api"
         icon={useApp().getSystemIcon('kind:api')}
       />
       <SidebarDivider />
       <SidebarSubmenuItem
         title="Resources"
         to="catalog?filters[kind]=resource"
         icon={useApp().getSystemIcon('kind:resource')}
       />
       <SidebarDivider />
       <SidebarSubmenuItem
         title="Groups"
         to="catalog?filters[kind]=group"
         icon={useApp().getSystemIcon('kind:group')}
       />
       <SidebarSubmenuItem
         title="Users"
         to="catalog?filters[kind]=user"
         icon={useApp().getSystemIcon('kind:user')}
       />
     </SidebarSubmenu>
   </SidebarItem>
   ```

이제 Backstage 앱을 시작하고 사이드바의 Home 항목에 마우스를 올리면 카탈로그의 여러 `kind`로 가는 링크가 담긴 하위 메뉴가 나타난다. 다음과 같은 모습이다.

![사이드바 하위 메뉴 예시](./../../assets/getting-started/sidebar-submenu-example.png)

더 많은 사용 방법은 [Storybook 사이드바 예제](https://backstage.io/storybook/?path=/story/layout-sidebar--sample-scalable-sidebar)에서 볼 수 있다.
