---
title: 소프트웨어 카탈로그에 통합
description: 플러그인을 소프트웨어 카탈로그에 통합하는 방법
---

:::caution[레거시 문서]

이 페이지는 **기존 프론트엔드 시스템** 패턴(`EntitySwitch`, `EntityLayout`, `EntityLayout.Route`)으로 플러그인을 소프트웨어 카탈로그에 통합하는 방법을 설명한다. 새 프론트엔드 시스템에서는 `EntityCardBlueprint`와 `EntityContentBlueprint`로 엔티티 페이지 통합을 구현한다. [공통 익스텐션 블루프린트](../frontend-system/building-plugins/03-common-extension-blueprints.md)를 참고한다.

:::

> 고급 유스케이스이며 현재 실험적 기능이다. API는 시간이 지나면서 바뀔 수 있다.

## 단계

1. [플러그인 생성](#플러그인-생성)
1. [플러그인 안에서 엔티티 읽기](#플러그인-안에서-엔티티-읽기)
1. [플러그인을 가져와 엔티티 페이지에 포함하기](#플러그인을-가져와-엔티티-페이지에-포함하기)

### 플러그인 생성

독립 플러그인과 [같은 과정](create-a-plugin.md)을 따른다. 플러그인에 해당하는 별도 패키지가 폴더 하나에 있어야 한다.

예시:

```shell-session
$ yarn new
# `frontend-plugin` 선택
> ? Enter an ID for the plugin [required] my-plugin
> ? Enter the owner(s) of the plugin. If specified, this will be added to CODEOWNERS for the plugin path. [optional]

Creating the plugin...
```

### 플러그인 안에서 엔티티 읽기

Backstage API [`useEntity`](https://backstage.io/api/stable/functions/_backstage_plugin-catalog-react.index.useEntity.html)로 현재 선택한 엔티티에 접근할 수 있다. 예를 들면 다음과 같다.

```tsx
import { useEntity } from '@backstage/plugin-catalog-react';

export const MyPluginEntityContent = () => {
  const entity = useEntity();

  // 엔티티 데이터로 필요한 작업을 한다...
};
```

`useEntity`는 내부적으로 [React `Context`](https://18.react.dev/learn/passing-data-deeply-with-context)를 사용한다. 엔티티 컨텍스트는 플러그인이 포함될 엔티티 페이지가 제공한다.

### 플러그인을 가져와 엔티티 페이지에 포함하기

먼저 엔티티 페이지에서 플러그인을 import해야 한다. 엔티티 페이지는 Backstage 앱의 루트 패키지 기준 `packages/app/src/components/Catalog/EntityPage.tsx`에 있다.

```tsx
import { MyPluginEntityContent } from '@backstage/plugin-my-plugin';
```

엔티티 보기에 컴포넌트를 추가하려면 `packages/app/src/components/Catalog/EntityPage.tsx`를 수정해야 한다. 플러그인의 필요에 따라 특정 종류의 [엔티티](https://backstage.io/docs/features/software-catalog/descriptor-format)만 대상으로 할 수도 있다. 각 종류에는 렌더링을 위한 자체 엘리먼트가 있다. 이 기능은 `EntitySwitch` 컴포넌트가 처리한다.

```tsx
export const entityPage = (
  <EntitySwitch>
    <EntitySwitch.Case if={isKind('component')} children={componentPage} />
    <EntitySwitch.Case if={isKind('api')} children={apiPage} />
    <EntitySwitch.Case if={isKind('group')} children={groupPage} />
    <EntitySwitch.Case if={isKind('user')} children={userPage} />
    <EntitySwitch.Case if={isKind('system')} children={systemPage} />
    <EntitySwitch.Case if={isKind('domain')} children={domainPage} />

    <EntitySwitch.Case>{defaultEntityPage}</EntitySwitch.Case>
  </EntitySwitch>
);
```

이제 컴포넌트를 표시할 특정 페이지를 수정해야 한다. 소프트웨어 카탈로그 모델을 확장한다면 `EntitySwitch`에 새 case를 추가해야 한다. 기존 컴포넌트 유형에 플러그인을 추가한다면 기존 페이지를 수정한다. 예를 들어 `systemPage`에 플러그인을 추가하려면 다음과 같이 `EntityLayout.Route`를 추가해 새 탭을 만든다.

```tsx
const systemPage = (
  <EntityLayout>
    <EntityLayout.Route path="/" title="Overview">
      <Grid container spacing={3} alignItems="stretch">
        <Grid item md={6}>
          <EntityAboutCard />
        </Grid>
        <Grid item md={6}>
          <EntityHasComponentsCard variant="gridItem" />
        </Grid>
        <Grid item md={6}>
          <EntityHasApisCard variant="gridItem" />
        </Grid>
        <Grid item md={6}>
          <EntityHasResourcesCard variant="gridItem" />
        </Grid>
      </Grid>
    </EntityLayout.Route>
    <EntityLayout.Route path="/diagram" title="Diagram">
      <EntityCatalogGraphCard variant="gridItem" height={400} />
    </EntityLayout.Route>

    {/* Adding a new tab to the system view */}
    <EntityLayout.Route path="/your-custom-route" title="CustomTitle">
      <MyPluginEntityContent />
    </EntityLayout.Route>
  </EntityLayout>
);
```
