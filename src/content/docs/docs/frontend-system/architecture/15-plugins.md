---
title: 프론트엔드 플러그인
slug: docs/frontend-system/architecture/plugins
description: 프론트엔드 플러그인
sidebar:
  label: 플러그인
---

## 소개

프론트엔드 플러그인은 Backstage와 프론트엔드 시스템의 기본 구성 요소다. 프론트엔드 플러그인은 새 페이지, 내비게이션 요소, API처럼 Backstage 앱에 필요한 기능을 캡슐화해 제공하고, 소프트웨어 카탈로그의 엔티티 페이지 카드와 콘텐츠, 검색 플러그인의 결과 목록 항목처럼 다른 플러그인을 위한 익스텐션과 기능도 제공한다.

각 플러그인은 보통 별도 NPM 패키지로 배포되며, 공개 패키지일 수도 있고 로컬 워크스페이스 안에만 있을 수도 있다. 플러그인 인스턴스는 항상 패키지의 `default` 내보내기여야 하며, 주 진입점이나 `/alpha` 하위 경로 내보내기 중 하나로 내보낸다. 각 플러그인 패키지는 플러그인 인스턴스를 하나만 내보낼 수 있다. 로컬 워크스페이스에서는 원한다면 다른 구조를 써도 되지만, 이는 비표준 레이아웃으로 여겨지므로 공개 패키지에서는 피해야 한다.

## 플러그인 만들기

프론트엔드 플러그인 인스턴스는 `@backstage/frontend-plugin-api` 패키지가 제공하는 `createFrontendPlugin` 함수로 만든다. 이 함수는 플러그인에 필요한 모든 설정을 담은 옵션 객체 하나를 받는다. 특히 플러그인의 [익스텐션](./20-extensions.md)을 제공하고 싶을 것이다. 앱에 새 기능을 제공하는 방법이 바로 익스텐션이기 때문이다.

```tsx
// 새 익스텐션을 만든다. 자세한 내용은 "익스텐션 블루프린트" 문서를 참고한다
const myPage = PageBlueprint.make({
  params: {
    path: '/my-page',
    loader: () => import('./MyPage').then(m => <m.MyPage />),
  },
});

export default createFrontendPlugin({
  pluginId: 'my-plugin',
  title: 'My Plugin',
  icon: MyPluginIcon,
  extensions: [myPage],
});
```

### `pluginId` 옵션

각 플러그인에는 ID가 있어야 하며, 이 ID는 Backstage 시스템 전체에서 플러그인을 고유하게 식별하는 데 쓰인다. ID가 NPM 생태계 전체에서 전역으로 고유할 필요는 없지만, 일반적으로는 그렇게 되도록 노력하는 것이 좋다. Backstage 앱 하나에 같은 ID의 플러그인을 여러 개 설치할 수는 없다.

플러그인 ID는 일반적으로 패키지 이름의 일부여야 하며 케밥 케이스(kebab-case)를 쓴다. 자세한 내용은 [프론트엔드 명명 패턴 절](./50-naming-patterns.md)과 [패키지 메타데이터 절](../../tooling/package-metadata.md#name)을 모두 참고한다.

### `title` 옵션

페이지 헤더와 내비게이션에 쓰이는 플러그인의 표시 제목이다. 지정하지 않으면 플러그인 ID를 대신 쓴다.

```tsx
export default createFrontendPlugin({
  pluginId: 'my-plugin',
  title: 'My Plugin',
  extensions: [...],
});
```

### `icon` 옵션

페이지 헤더와 내비게이션에 쓰이는 플러그인의 표시 아이콘이다. 타입은 `@backstage/frontend-plugin-api`의 `IconElement`(`JSX.Element | null`)다. 아이콘 크기는 정확히 24x24 픽셀이어야 한다.

```tsx
export default createFrontendPlugin({
  pluginId: 'my-plugin',
  icon: <MyPluginIcon />,
  extensions: [...],
});
```

### `extensions` 옵션

플러그인이 앱에 제공하는 [익스텐션](./20-extensions.md)이다. 이 익스텐션들은 플러그인 인스턴스의 `getExtension` 메서드에 익스텐션 ID를 넘겨 이미 접근할 수 있으므로, 플러그인 패키지에서 따로 내보내지 않아야 한다.

플러그인에 제공한 익스텐션은 기본적으로 `namespace`가 플러그인 ID로 설정된다. 예를 들어 별도 이름 옵션 없이 `PageBlueprint`로 익스텐션을 만들어 ID가 `my-plugin`인 플러그인으로 설치하면 최종 익스텐션 ID는 `page:my-plugin`이 된다. 이 동작 방식은 [익스텐션 구조 문서](./20-extensions.md#extension-structure)에서 자세히 볼 수 있다.

### `routes`와 `externalRoutes` 옵션

플러그인이 앱에 노출하는 라우트다. `routes` 옵션은 플러그인이 제공하는 모든 대상 라우트, 즉 다른 플러그인이 링크하는 라우트를 선언한다. 반면 `externalRoutes` 옵션은 모든 나가는 라우트, 즉 플러그인이 링크하는 라우트를 선언하며, 이를 다른 플러그인의 `routes`에 바인딩할 수 있다. 플러그인 간 내비게이션을 설정하는 방법은 [라우트 문서](./36-routes.md)를 참고한다.

### `featureFlags` 옵션

플러그인이 앱에 제공하는 기능 플래그 선언 목록이다. 이 옵션을 쓰면 기능 플래그가 올바르게 등록되어 앱에서 켜고 끌 수 있다. 기능 플래그를 읽으려면 `featureFlagsApiRef`로 접근할 수 있는 기능 플래그 [유틸리티 API](../architecture/33-utility-apis.md)를 쓴다.

<a id="if-option"></a>

### `if` 옵션

`if` 옵션을 쓰면 플러그인 인스턴스가 제공하는 모든 익스텐션에 공통 조건을 적용할 수 있다. 개별 익스텐션마다 같은 조건식을 반복하지 않고 플러그인 전체를 기능 플래그나 권한으로 제한하고 싶을 때 유용하다.

```tsx
export default createFrontendPlugin({
  pluginId: 'my-plugin',
  if: { featureFlags: { $contains: 'my-plugin-enabled' } },
  extensions: [...],
});
```

이 조건식은 그 플러그인 인스턴스의 모든 익스텐션에 적용된다. 익스텐션에 이미 자체 `if` 조건식이 있으면 두 조건식은 논리 `AND`로 결합된다.

<a id="info-option"></a>

### `info` 옵션

이 옵션은 사용자와 관리자에게 유용할 수 있는 플러그인 정보의 여러 출처에 대한 로더를 제공하는 데 쓰인다. 쓸 수 있는 로더는 `packageJson`과 `manifest` 두 가지이며, 플러그인은 필요에 따라 하나나 둘 다 쓸 수 있다. 플러그인을 앱에 설치하면 그 결과 정보를 플러그인 인스턴스의 `info()` 메서드로 얻을 수 있지만, 제공된 출처에서 정보를 어떻게 도출할지는 앱마다 정한다.

자체 패키지 안에 구현된 모든 플러그인은 `info.packageJson` 로더를 **반드시** 써야 하며, 이 로더는 플러그인 패키지의 `package.json` 파일을 불러와야 한다. 일반적인 사용법은 다음과 같다.

```ts
export default createFrontendPlugin({
  pluginId: 'my-plugin',
  info: {
    packageJson: () => import('../package.json'),
  },
  extensions: [...],
});
```

`info.manifest` 로더는 불투명(opaque) 플러그인 매니페스트를 가리키는 데 쓰인다. 이 로더는 단일 조직 안에서 쓰기 위한 플러그인**만** 써야 한다. 공개 패키지 레지스트리에 게시하는 플러그인은 이 로더를 쓰면 **안 된다**. 이 로더는 플러그인과 관련된 내부 메타데이터를 추가할 때 유용하며, 이 매니페스트를 어떻게 파싱하고 쓸지는 Backstage 앱이 정한다. `@backstage/frontend-defaults`의 `createApp`으로 만든 앱의 기본 매니페스트 파서는 기본 `catalog-info.yaml` 형식과 `metadata.links`, `spec.owner` 같은 내장 필드를 파싱할 수 있다.

일반적인 사용법은 다음과 같다.

```ts
export default createFrontendPlugin({
  pluginId: '...',
  info: {
    manifest: () => import('../catalog-info.yaml'),
  },
});
```

## 앱에 플러그인 설치하기

플러그인 인스턴스는 프론트엔드 기능으로 취급되며, 어떤 Backstage 프론트엔드 앱에든 바로 설치할 수 있다. 앱에 새 기능을 설치하는 여러 방법은 [앱 문서](./10-app.md)를 참고한다.

<a id="overriding-a-plugin"></a>

## 플러그인 오버라이드하기

플러그인이 항상 원하는 대로 동작하지는 않을 수 있다. 특정 익스텐션을 제거하거나, 조금 꾸미거나, 직접 만든 것으로 교체하거나, 그냥 새 익스텐션을 추가하고 싶을 수 있다. 구체적인 유스케이스가 무엇이든 `plugin.withOverrides` 메서드로 원하는 변경을 적용한 플러그인의 새 복사본을 만들 수 있다. 이때 플러그인이 제공하는 원래 익스텐션에도 접근할 수 있고, [익스텐션 오버라이드](./25-extension-overrides.md) API로 개별 익스텐션을 변경할 수 있다.

```tsx
import plugin from '@backstage/plugin-catalog';
import { PageBlueprint } from '@backstage/frontend-plugin-api';
import { RiLayoutGridLine } from '@remixicon/react';

export default plugin.withOverrides({
  // 이 오버라이드는 원래 익스텐션과 병합된다
  extensions: [
    // 카탈로그 인덱스 페이지를 사용자 정의 아이콘과 구현으로 오버라이드한다
    plugin.getExtension('page:catalog').override({
      factory: origFactory =>
        origFactory({
          icon: <RiLayoutGridLine />,
          loader: () =>
            import('./CustomCatalogIndexPage').then(m => <m.Page />),
        }),
    }),
  ],
});
```

플러그인 오버라이드를 앱 패키지에 둘 수도 있지만, 오버라이드가 복잡하거나 오버라이드의 소유권을 따로 두고 싶다면 별도 패키지로 분리하는 것이 좋을 때가 많다. 예를 들어 `@backstage/plugin-catalog` 플러그인을 오버라이드한다면, 워크스페이스의 `plugins/catalog`에 `@internal/plugin-catalog`라는 새 패키지를 만들어 오버라이드한 플러그인 인스턴스를 내보낼 수 있다.
