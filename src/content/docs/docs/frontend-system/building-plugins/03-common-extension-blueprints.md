---
title: 자주 쓰는 익스텐션 블루프린트
slug: docs/frontend-system/building-plugins/common-extension-blueprints
description: 프론트엔드 시스템과 핵심 기능이 제공하는 익스텐션 블루프린트
---

이 절에서는 Backstage 프론트엔드 플러그인을 만들 때 사용할 수 있는 여러 [익스텐션 블루프린트](../architecture/23-extension-blueprints.md)를 다룬다.

## `@backstage/frontend-plugin-api`의 익스텐션 블루프린트

Backstage 프론트엔드 프레임워크가 직접 제공하는 [익스텐션 블루프린트](../architecture/23-extension-blueprints.md)다.

### Api - [참조](https://backstage.io/api/stable/variables/_backstage_frontend-plugin-api.index.ApiBlueprint.html)

API 익스텐션은 앱에 [유틸리티 API 팩토리](../utility-apis/01-index.md)를 추가하거나 오버라이드할 때 사용한다. 플러그인은 내부 API와 공유 API 모두에 이 익스텐션을 흔히 사용한다. 프레임워크가 제공하는 내장 API 익스텐션도 많으며, 이를 오버라이드할 수 있다.

### Page - [참조](https://backstage.io/api/stable/variables/_backstage_frontend-plugin-api.index.PageBlueprint.html)

페이지 익스텐션은 앱의 특정 라우트에 콘텐츠를 제공한다. 기본적으로 페이지는 루트 라우트를 렌더링하는 앱 라우트 익스텐션에 붙는다. 페이지는 플러그인의 `title`과 `icon`을 기본값으로 자동 상속하며, 페이지마다 `PageBlueprint` 파라미터로 오버라이드할 수 있다.

페이지에서 하위 페이지를 사용하려면 `loader` 파라미터를 생략해 하위 페이지를 탭으로 렌더링하는 내장 기본 구현을 쓰거나, 하위 페이지 입력을 명시적으로 처리하는 사용자 정의 `loader`를 제공한다.

기존 페이지는 암묵적인 React Router v6 매치를 유지한다. 페이지를 마이그레이션하거나 다른 라우팅 라이브러리를 선택하려면 페이지의 지연 로드 컴포넌트 안에서 해당 어댑터를 렌더링한다. 자세한 내용은 [페이지 라우터 선택](10-page-routers.md)을 참고한다.

### SubPage - [참조](https://backstage.io/api/stable/variables/_backstage_frontend-plugin-api.index.SubPageBlueprint.html)

하위 페이지 익스텐션은 부모 페이지 안에 탭 형태의 콘텐츠를 만든다. 페이지 익스텐션의 `pages` 입력에 붙으며 페이지 헤더에 탭으로 렌더링된다. 각 하위 페이지에는 `path`(부모 페이지 기준 상대 경로), 탭에 표시할 `title`, 선택 사항인 `icon`이 있다. 콘텐츠는 `loader` 함수로 지연 로드된다.

하위 페이지는 지연 로드 컴포넌트 안에서 자체 라우터 어댑터를 선언하며, 이 어댑터의 범위는 해당 하위 페이지로 한정된다. 형제 탭은 서로 다른 라이브러리를 고를 수도 있고, 아무것도 쓰지 않을 수도 있다.

### PluginHeaderAction - [참조](https://backstage.io/api/stable/variables/_backstage_frontend-plugin-api.index.PluginHeaderActionBlueprint.html)

플러그인 헤더 액션 익스텐션은 페이지 헤더에 나타나는 플러그인 범위의 액션을 제공한다. 이 액션은 자신을 제공하는 플러그인으로 범위가 자동 한정되며, 그 플러그인에 속한 모든 페이지의 헤더에 나타난다. 액션은 React 엘리먼트를 반환하는 `loader` 함수로 지연 로드된다.

### Plugin Wrapper - [참조](https://backstage.io/api/stable/variables/_backstage_frontend-plugin-api.index.PluginWrapperBlueprint.html)

플러그인 래퍼를 사용하면 플러그인의 일부로 렌더링되는 모든 엘리먼트를 감싸는 컴포넌트를 설치할 수 있다. 쿼리 클라이언트처럼 전역 프로바이더를 추가해야 할 때 유용하다. 제공한 래퍼는 감싸는 플러그인 엘리먼트마다 별도 엘리먼트로 렌더링된다. 따라서 래퍼 인스턴스끼리 상태를 공유하려면 [유틸리티 API](../utility-apis/01-index.md) 같은 중앙 저장소를 사용해야 한다.

## `@backstage/plugin-app-react`의 익스텐션 블루프린트

### SignInPage - [참조](https://backstage.io/api/stable/variables/_backstage_plugin-app-react.SignInPageBlueprint.html)

로그인 페이지 익스텐션의 목적은 하나, 사용자 정의 로그인 페이지를 구현하는 것이다. 이 익스텐션은 항상 앱 루트 익스텐션에 붙으며, 사용자가 로그인할 때까지 앱의 나머지 부분보다 먼저 렌더링된다.

### SwappableComponent - [참조](https://backstage.io/api/stable/variables/_backstage_plugin-app-react.SwappableComponentBlueprint.html)

교체 가능 컴포넌트(swappable component)는 앱과 플러그인의 컴포넌트 구현을 대체하는 데 쓰는 익스텐션이다.

### Theme - [참조](https://backstage.io/api/stable/variables/_backstage_plugin-app-react.ThemeBlueprint.html)

테마 익스텐션은 앱에 사용자 정의 테마를 제공한다. 이 익스텐션은 항상 앱 익스텐션에 붙는다. 앱에는 테마 익스텐션을 몇 개든 동시에 설치할 수 있으며, 사용자가 어떤 테마를 쓸지 고른다.

### Icons - [참조](https://backstage.io/api/stable/variables/_backstage_plugin-app-react.IconBundleBlueprint.html)

아이콘 번들 익스텐션으로 앱의 아이콘을 교체하거나 새 아이콘을 제공할 수 있다. 위 블루프린트로 앱에 설치할 새 익스텐션 인스턴스를 만들 수 있다.

### Translation - [참조](https://backstage.io/api/stable/variables/_backstage_plugin-app-react.TranslationBlueprint.html)

번역 익스텐션은 앱에 사용자 정의 번역 메시지를 제공한다. 기본 영어 메시지를 사용자 정의 메시지로 오버라이드하는 데에도, 다른 언어의 번역을 제공하는 데에도 쓸 수 있다.

### NavContent - [참조](https://backstage.io/api/stable/variables/_backstage_plugin-app-react.NavContentBlueprint.html)

내비게이션 콘텐츠 익스텐션을 사용하면 내비게이션 바 전체를 자신의 컴포넌트로 교체할 수 있다. 이 익스텐션은 항상 앱 내비게이션 익스텐션에 붙는다.

사용자 정의 컴포넌트는 `navItems` prop을 받는다. 이 prop은 특정 항목을 원하는 위치에 배치할 수 있도록 `take(id)`와 `rest()` 메서드를 제공하는 컬렉션이다. 내비게이션 항목은 페이지 익스텐션에서 자동으로 발견되며, 메타데이터(제목, 아이콘)는 페이지 설정, 내비게이션 항목 익스텐션, 플러그인 기본값에서 가져온다. 익스텐션 ID로 특정 항목을 가져오려면 `navItems.take('page:home')`을, 남은 항목을 모두 가져오려면 `navItems.rest()`를 사용한다.

### AppRootWrapper - [참조](https://backstage.io/api/stable/variables/_backstage_plugin-app-react.AppRootWrapperBlueprint.html)

앱 루트 래퍼 익스텐션은 앱 루트 전체를 감싸는 React 컴포넌트를 설치한다. 앱의 모든 플러그인에 필요한 쿼리 클라이언트 같은 전역 프로바이더에 사용한다. 예전에 사용자 정의 루트 라우터 컴포넌트에 함께 묶던 프로바이더를 대체한다.

## 카탈로그 익스텐션 블루프린트

카탈로그 플러그인이 제공하는 [익스텐션 블루프린트](../architecture/23-extension-blueprints.md)다.

### EntityCard - [예시](https://github.com/backstage/backstage/blob/75e79518eafc6e6eb55585f166667418419662de/plugins/org/src/alpha.tsx#L27-L36)

카탈로그 플러그인의 엔티티 페이지에 표시할 엔티티 카드를 만든다. `EntityCardBlueprint`로 익스포트된다.

레거시 엔티티 카드 익스텐션을 새 시스템으로 변환할 때 `@backstage/core-compat-api`의 `convertLegacyEntityCardExtension`은 쓰지 않는 것이 좋다. 대신 `EntityCardBlueprint`를 직접 사용한다. 레거시 변환기는 직접 관리하지 않는 서드파티 플러그인을 맞추는 용도일 뿐이며, 블루프린트를 직접 쓰는 것만큼 좋은 결과를 내지 못한다.

### EntityContent - [예시](https://github.com/backstage/backstage/blob/cd71065a02bed740011daee96a865108a785dff6/plugins/kubernetes/src/alpha/entityContents.tsx#L22-L34)

카탈로그 플러그인의 엔티티 페이지에 표시할 엔티티 콘텐츠를 만든다. `EntityContentBlueprint`로 익스포트된다.

엔티티 콘텐츠는 페이지가 아니라 페이지 콘텐츠다. 따라서 자체 [페이지 라우터](10-page-routers.md) 어댑터를 절대 선언하지 않는다. 엔티티 콘텐츠는 이미 엔티티 페이지가 선언한 어댑터 안에서, 라우트 매치 한 단계 더 깊은 곳에 렌더링된다. 여기에 어댑터를 하나 더 두면 범위가 엔티티 페이지의 마운트로 다시 잡히고 탭의 매치가 사라진다. `EntityCardBlueprint`도 마찬가지다.

다음과 같은 선택 파라미터 `group`, `icon`을 지원한다.

- group: string | false — 콘텐츠를 엔티티 페이지의 탭 그룹(예: "overview", "quality", "deployment" 또는 임의의 사용자 정의 id)과 연결한다. 설치마다 app-config의 `app.extensions[...].config.group`으로 오버라이드하거나 비활성화할 수 있으며, `false`로 지정하면 그룹이 제거된다.
- icon: string — 탭 아이콘을 지정한다. 참고: 문자열을 넘기면 앱의 IconsApi에서 아이콘을 찾는다. 사용하는 아이콘 id를 쓸 수 있도록 앱에 아이콘 번들이 활성화되어 있거나 설치되어 있는지 확인한다(위의 Icons 블루프린트 참조를 본다).

엔티티 페이지 탭에 아이콘을 렌더링하려면 페이지에서도 앱 설정으로 아이콘을 활성화해야 한다. 카탈로그 엔티티 페이지 설정(`page:catalog/entity`로 생성됨)에 `showNavItemIcons: true`를 지정한다. 예시:

```yaml
app:
  extensions:
    # 엔티티 페이지
    - page:catalog/entity:
        config:
          # 탭 아이콘과 그룹 아이콘 활성화
          showNavItemIcons: true
          # 필요하면 기본 그룹과 아이콘 오버라이드
          groups:
            - overview:
                title: Overview
                icon: dashboard
            - documentation:
                title: Docs
                icon: description
```

레거시 엔티티 콘텐츠 익스텐션을 새 시스템으로 변환할 때 `@backstage/core-compat-api`의 `convertLegacyEntityContentExtension`은 쓰지 않는 것이 좋다. 대신 `EntityContentBlueprint`를 직접 사용한다. 레거시 변환기는 직접 관리하지 않는 서드파티 플러그인을 맞추는 용도일 뿐이며, 블루프린트를 직접 쓰는 것만큼 좋은 결과를 내지 못한다.

### EntityContextMenuItem - [예시](https://github.com/backstage/backstage/blob/5d0d2c547c7a67a60c4097334bd2c2ca11fbd6b3/plugins/catalog/src/alpha/contextMenuItems.tsx#L54-L151)

엔티티 컨텍스트 메뉴 안에 메뉴 항목을 만든다.
`EntityContextMenuItemBlueprint`는 `@backstage/plugin-catalog-react`에서 임포트한다.
`useProps` 훅은 항목의 링크나 액션을 반환한다.

## `@backstage/plugin-search-react/alpha`의 익스텐션 블루프린트

검색 플러그인이 제공하는 [익스텐션 블루프린트](../architecture/23-extension-blueprints.md)다.

### SearchResultListItem - [예시](https://github.com/backstage/backstage/blob/8cb9a85596a5417a004811ffa429527b17ce9b72/plugins/catalog/src/alpha/searchResultItems.tsx#L19-L27)

검색 결과 목록에 표시할, 검색 결과 유형별 목록 항목을 만든다. `SearchResultListItemBlueprint`로 익스포트된다.
