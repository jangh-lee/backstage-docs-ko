---
title: 앱 내장 익스텐션
slug: docs/frontend-system/building-apps/built-in-extensions
description: 내장 익스텐션 설정 또는 오버라이드
sidebar:
  label: 내장 익스텐션
---

내장 익스텐션은 Backstage 앱을 만들 때 항상 설치되는 기본 앱 익스텐션이다.

## 내장 익스텐션 비활성화

모든 내장 익스텐션은 다른 익스텐션을 비활성화하는 방법과 똑같이 비활성화할 수 있다.

```yaml title="app-config.yaml"
extensions:
  # 내장 앱 루트 알림 요소를 비활성화한다
  - app-root-element:app/alert-display: false
```

:::caution
내장 익스텐션을 비활성화할 때는 주의한다. 그 익스텐션이 있다는 전제로 동작하는 다른 익스텐션이 있을 수 있다. 예를 들어 내장 "alert display" 익스텐션은 [AlertApi](https://backstage.io/api/stable/types/_backstage_core-plugin-api.index.AlertApi.html)로 받은 메시지를 표시한다. 이 익스텐션을 비활성화하면, `AlertApi`의 메시지를 표시하는 다른 익스텐션을 설치하지 않는 한 애플리케이션에 더 이상 이 메시지가 표시되지 않는다.
:::

## 내장 익스텐션 오버라이드

설정이나 입력을 통한 맞춤 설정으로 Backstage 인스턴스의 유스케이스를 충족할 수 없다면 언제든 내장 익스텐션을 오버라이드할 수 있다. 애플리케이션 익스텐션을 오버라이드하는 방법은 [이](../architecture/25-extension-overrides.md) 문서를 참고한다.

:::caution
내장 익스텐션을 제대로 오버라이드하려면 지켜야 할 구현 요구 사항이 있을 수 있다는 점에 유의한다. 예를 들어 같은 API를 써야 하고 입력이나 설정을 제거하면 안 된다. 그렇지 않으면 같은 최소 동작을 기대하는 시스템의 다른 부분에 부작용이 생길 수 있다.
:::

## 기본 내장 익스텐션

### 앱

익스텐션 트리에 가장 먼저 연결되는 익스텐션이다. 애플리케이션의 루트 요소와 그 밖의 프론트엔드 프레임워크 입력을 받는 역할을 한다.

#### 입력

| 이름         | 설명                       | 타입                                                                                                                                                     | 선택 사항 | 기본값                                                    | 블루프린트                                                                                                                            |
| ------------ | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| root         | 앱 루트 요소.              | [coreExtensionData.reactElement](https://backstage.io/docs/reference/frontend-plugin-api.coreextensiondata)                                              | false     | [`App/Root`](#app-root) 익스텐션의 출력.                  | 사용할 수 있는 블루프린트가 없다. [`App/Root`](#app-root) 익스텐션을 설정하거나 오버라이드한다.                                       |
| apis         | 앱 API 팩토리.             | [ApiBlueprint.dataRefs.factory](https://backstage.io/api/stable/variables/_backstage_frontend-plugin-api.index.ApiBlueprint.html)                        | false     | [기본 API](#default-apis-extensions) 참고.                | [ApiBlueprint](https://backstage.io/api/stable/variables/_backstage_frontend-plugin-api.index.ApiBlueprint.html)                      |
| themes       | 앱 테마 목록.              | [ThemeBlueprint.dataRefs.theme](https://backstage.io/api/stable/variables/_backstage_plugin-app-react.ThemeBlueprint.html)                               | false     | [기본 테마](#default-theme-extensions) 참고.              | [ThemeBlueprint](https://backstage.io/api/stable/variables/_backstage_plugin-app-react.ThemeBlueprint.html)                           |
| components   | 앱 컴포넌트 목록.          | [SwappableComponentBlueprint.dataRefs.component](https://backstage.io/api/stable/variables/_backstage_plugin-app-react.SwappableComponentBlueprint.html) | false     | [기본 컴포넌트](#default-components-extensions) 참고.     | [SwappableComponentBlueprint](https://backstage.io/api/stable/variables/_backstage_plugin-app-react.SwappableComponentBlueprint.html) |
| translations | 앱 번역 목록.              | [TranslationBlueprint.dataRefs.translation](https://backstage.io/api/stable/variables/_backstage_plugin-app-react.TranslationBlueprint.html)             | false     | -                                                         | [TranslationBlueprint](https://backstage.io/api/stable/variables/_backstage_plugin-app-react.TranslationBlueprint.html)               |
| icons        | 앱 아이콘 목록.            | [IconBundleBlueprint.dataRefs.icons](https://backstage.io/api/stable/variables/_backstage_plugin-app-react.IconBundleBlueprint.html)                     | true      | -                                                         | [IconBundleBlueprint](https://backstage.io/api/stable/variables/_backstage_plugin-app-react.IconBundleBlueprint.html)                 |

<a id="default-theme-extensions"></a>

#### 기본 테마 익스텐션

`App` 익스텐션에 기본 테마 입력을 제공하는 익스텐션이다.

| kind  | namespace | name  |        id         |
| :---: | :-------: | :---: | :---------------: |
| theme |    app    | light | `theme:app/light` |
| theme |    app    | dark  | `theme:app/dark`  |

<a id="default-components-extensions"></a>

#### 기본 컴포넌트 익스텐션

`App` 익스텐션에 기본 컴포넌트 입력을 제공하는 익스텐션이다.

|    kind    | namespace |           name            |                     id                     |
| :--------: | :-------: | :-----------------------: | :----------------------------------------: |
| components |    app    |       core-progress       |       `components:app/core-progress`       |
| components |    app    | core-not-found-error-page | `components:app/core-not-found-error-page` |
| components |    app    |    core-error-display     |    `components:app/core-error-display`     |

<a id="default-apis-extensions"></a>

#### 기본 API 익스텐션

`App` 익스텐션에 기본 API 입력을 제공하는 익스텐션이다.

| kind |         namespace          | name |                id                |
| :--: | :------------------------: | :--: | :------------------------------: |
| api  |       core.discovery       |  -   |       `api:core.discovery`       |
| api  |         core.alert         |  -   |         `api:core.alert`         |
| api  |       core.analytics       |  -   |       `api:core.analytics`       |
| api  |         core.error         |  -   |         `api:core.error`         |
| api  |        core.storage        |  -   |        `api:core.storage`        |
| api  |         core.fetch         |  -   |         `api:core.fetch`         |
| api  |     core.oauthrequest      |  -   |     `api:core.oauthrequest`      |
| api  |      core.auth.google      |  -   |      `api:core.auth.google`      |
| api  |    core.auth.microsoft     |  -   |    `api:core.auth.microsoft`     |
| api  |      core.auth.github      |  -   |      `api:core.auth.github`      |
| api  |       core.auth.okta       |  -   |       `api:core.auth.okta`       |
| api  |      core.auth.gitlab      |  -   |      `api:core.auth.gitlab`      |
| api  |     core.auth.onelogin     |  -   |     `api:core.auth.onelogin`     |
| api  |    core.auth.bitbucket     |  -   |    `api:core.auth.bitbucket`     |
| api  | core.auth.bitbucket-server |  -   | `api:core.auth.bitbucket-server` |
| api  |    core.auth.atlassian     |  -   |    `api:core.auth.atlassian`     |
| api  |   plugin.permission.api    |  -   |   `api:plugin.permission.api`    |

<a id="app-root"></a>

### 앱 루트

앱 루트 요소를 만드는 익스텐션으로, 로그인 페이지와 레이아웃 같은 루트 수준 컴포넌트를 렌더링한다.

#### 입력

| 이름       | 설명                                                                     | 요구 사항                                                                                                                       | 선택 사항 | 기본값                                                                                                                                                       | 블루프린트                                                                                                                    |
| ---------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| signInPage | 앱 로그인 페이지를 렌더링해야 하는 React 컴포넌트.                       | 사용자가 성공적으로 인가되면 `onSignInSuccess` 프롭을 호출해야 한다. 그렇지 않으면 사용자가 애플리케이션 홈 페이지로 제대로 리디렉션되지 않는다. | true      | 기본 `AppRoot` 익스텐션은 이 입력에 기본 컴포넌트를 쓰지 않는다. 로그인 페이지가 설치되어 있지 않으면 사용자 인증 확인을 건너뛰고 항상 모든 라우트를 렌더링한다. | [SignInPageBlueprint](https://backstage.io/api/stable/variables/_backstage_plugin-app-react.SignInPageBlueprint.html)         |
| children   | 앱 사이드바와 메인 콘텐츠를 특정 레이아웃으로 렌더링하는 React 컴포넌트. | -                                                                                                                               | true      | [`App/Layout`](#app-layout) 익스텐션의 출력.                                                                                                                 | 사용할 수 있는 블루프린트가 없다. [`App/Layout`](#app-layout) 익스텐션을 설정하거나 오버라이드한다.                           |
| elements   | 공유 팝업처럼 앱 레이아웃 밖에서 렌더링할 React 요소.                    | -                                                                                                                               | false     | [기본 요소](#default-app-root-elements-extensions) 참고.                                                                                                     | [AppRootElementBlueprint](https://backstage.io/docs/reference/frontend-plugin-api.approotelementblueprint)                    |
| wrappers   | 루트 요소를 감싸야 하는 React 컴포넌트.                                  | -                                                                                                                               | true      | -                                                                                                                                                            | [AppRootWrapperBlueprint](https://backstage.io/api/stable/variables/_backstage_plugin-app-react.AppRootWrapperBlueprint.html) |

:::note
앱 루트는 라우터 입력을 받지 않는다. 앱이 브라우저 히스토리를 소유하고 이를
`AppHistoryApi`로 노출한다. 기존 페이지는 마이그레이션하는 동안 암묵적인 React Router v6
라우팅을 유지한다. 이 폴백을 쓰면 개발 경고로 알려 준다. 페이지는 지연 로드되는 컴포넌트
안에서 [페이지 라우터](../building-plugins/10-page-routers.md)를 렌더링할 수 있다.
[앱 히스토리와 프레임워크 라우팅](../architecture/37-app-history.md)을 참고한다.
:::

<a id="default-app-root-elements-extensions"></a>

#### 기본 앱 루트 요소 익스텐션

##### 알림 표시(Alert Display)

[`AlertApi`](https://backstage.io/api/stable/types/_backstage_core-plugin-api.index.AlertApi.html)로 게시된 메시지를 표시하는 앱 루트 요소 익스텐션이다.

|       kind       | namespace |     name      |                  id                  |
| :--------------: | :-------: | :-----------: | :----------------------------------: |
| app-root-element |    app    | alert-display | `app-root-element:app/alert-display` |

###### 설정

| 키                   | 타입   | 기본값 | 설명                                             |
| -------------------- | ------ | ------ | ------------------------------------------------ |
| `transientTimeoutMs` | number | 5000   | 일시적인 알림이 화면에 보이는 시간(밀리초).      |

메시지는 화면 아래쪽 가운데에 토스트로 나타난다. 이 익스텐션의 설정에 `anchorOrigin` 설정이 있으면 제거한다. 이 설정은 더 이상 지원되지 않으며, 토스트 위치에도 아무 영향이 없었다.

###### 익스텐션 오버라이드 또는 비활성화

알림을 표시하고 싶지 않다면 이 익스텐션을 비활성화하고, 사용할 수 있는 설정으로 필요를 충족할 수 없다면 이 익스텐션을 오버라이드한다.

:::caution
내장 "alert display" 익스텐션은 [AlertApi](https://backstage.io/api/stable/types/_backstage_core-plugin-api.index.AlertApi.html)로 받은 메시지를 표시한다. 이 익스텐션을 비활성화하면, `AlertApi`의 메시지를 표시하는 다른 익스텐션을 설치하지 않는 한 애플리케이션에 더 이상 이 메시지가 표시되지 않는다.
:::

##### OAuth 요청 대화 상자

OAuth 요청 대화 상자를 렌더링하는 앱 루트 요소 익스텐션으로, [oauthRequestApi](https://backstage.io/api/stable/types/_backstage_core-plugin-api.index.OAuthRequestApi.html)를 기반으로 한다.

|       kind       | namespace |         name         |                     id                      |
| :--------------: | :-------: | :------------------: | :-----------------------------------------: |
| app-root-element |    app    | oauth-request-dialog | `app-root-element:app/oauth-request-dialog` |

<a id="app-layout"></a>

### 앱 레이아웃

앱의 사이드바와 콘텐츠를 특정 레이아웃으로 렌더링한다.

| kind | namespace |  name  |      id      |
| :--: | :-------: | :----: | :----------: |
|  -   |    app    | layout | `app/layout` |

#### 입력

| 이름    | 설명                                     | 타입                                                                                                                                    | 선택 사항 | 기본값 | 블루프린트                                 |
| ------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------ | ------------------------------------------ |
| nav     | 앱 사이드바를 렌더링하는 React 요소.     | [coreExtensionData.reactElement](https://backstage.io/api/stable/variables/_backstage_frontend-plugin-api.index.coreExtensionData.html) | false     | -      | `App/Nav` 익스텐션을 오버라이드한다.       |
| content | 앱 콘텐츠를 렌더링하는 React 요소.       | [coreExtensionData.reactElement](https://backstage.io/api/stable/variables/_backstage_frontend-plugin-api.index.coreExtensionData.html) | false     | -      | `App/Routes` 익스텐션을 오버라이드한다.    |

### 앱 내비게이션

앱 사이드바의 로고와 항목을 렌더링하는 익스텐션이다.

| kind | namespace | name |    id     |
| :--: | :-------: | :--: | :-------: |
|  -   |    app    | nav  | `app/nav` |

#### 입력

| 이름    | 설명                                | 타입                                                                                                                                     | 선택 사항 | 기본값 | 블루프린트                                                                                                            |
| ------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------ | --------------------------------------------------------------------------------------------------------------------- |
| content | 내비게이션 바의 기본 콘텐츠를 오버라이드한다. | [NavContentBlueprint.dataRefs.component](https://backstage.io/api/stable/variables/_backstage_plugin-app-react.NavContentBlueprint.html) | true      | -      | [NavContentBlueprint](https://backstage.io/api/stable/variables/_backstage_plugin-app-react.NavContentBlueprint.html) |

### 앱 라우트

입력으로 받은 라우트마다 라우트 요소를 렌더링하고, `NotFoundErrorPage` 컴포넌트도 렌더링한다.

| kind | namespace |  name  |      id      |
| :--: | :-------: | :----: | :----------: |
|  -   |    app    | routes | `app/routes` |

#### 주의 사항

이 익스텐션을 오버라이드할 때는 주의한다. 제대로 오버라이드하려면 다음 구현 요구 사항을 고려해야 한다.

- 이 익스텐션은 앱의 최상위 라우트를 매칭하고 라우트 참조를 경로로
  해석한다. 페이지 콘텐츠는 렌더링하지 않으므로, 이 익스텐션을 교체해도 페이지나
  하위 페이지가 쓰는 라우터 라이브러리를 바꿀 수는 없다. 페이지는
  `loader` 안에서 [페이지 라우터](../building-plugins/10-page-routers.md)를
  렌더링해 자신의 라우팅 라이브러리를 고른다. 페이지 라우터를 연결할 익스텐션 입력은 없다.
- 설정이나 입력을 제거하지 말고, 선택 사항인 새 옵션으로 직접 확장한다. 그렇지 않으면 이런 입력에 의존하는 `PageBlueprint` 같은 익스텐션에 호환성을 깨는 변경이 생긴다.
- 경로를 동적으로 가져올 때는 반드시 라우트 참조를 쓴다. 그렇지 않으면 도입 조직이 설정으로 경로를 바꿨을 때 라우트가 설정된 경로를 가리키지 않는다.
- 도입 조직은 Components API로 `NotFoundErrorPage` 컴포넌트를 사용자 정의할 수 있다고 기대하므로, 설정되지 않은 라우트에는 이 컴포넌트를 렌더링해야 한다.

#### 설정

| 키          | 타입                             | 기본값 | 설명                                                        |
| ----------- | -------------------------------- | ------ | ----------------------------------------------------------- |
| `redirects` | `{ from: string, to: string }[]` | -      | URL 리디렉션 목록. `from`으로 이동하면 `to`로 리디렉션된다. |

<a id="configuring-redirects"></a>

##### 리디렉션 설정

`app/routes` 익스텐션에 리디렉션을 설정해 사용자를 한 경로에서 다른 경로로 자동으로 보낼 수 있다. 플러그인 페이지를 옮기거나 이름을 바꾼 뒤처럼 앱의 라우트 구조를 바꿀 때 유용하다.

```yaml title="app-config.yaml"
app:
  extensions:
    - app/routes:
        config:
          redirects:
            - from: /old-path
              to: /new-path
            - from: /legacy/page
              to: /updated/page
```

리디렉션은 일반 라우트보다 먼저 매칭되고 [`replace`](https://developer.mozilla.org/en-US/docs/Web/API/History/replaceState) 전략을 쓰므로, 이전 경로는 브라우저 히스토리에 남지 않는다.

#### 입력

| 이름   | 설명               | 타입                                                                                                                         | 선택 사항 | 기본값 | 블루프린트                                                                             |
| ------ | ------------------ | ---------------------------------------------------------------------------------------------------------------------------- | --------- | ------ | -------------------------------------------------------------------------------------- |
| routes | 라우트 객체 목록.  | `{ path: coreExtensionData.routePath, ref: coreExtensionData.routeRef.optional(), element: coreExtensionData.reactElement }` | false     | -      | [PageBlueprint](https://backstage.io/docs/reference/frontend-plugin-api.pageblueprint) |
