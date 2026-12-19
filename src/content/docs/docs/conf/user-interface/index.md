---
title: "앱 UI 사용자 정의"
description: 테마와 브랜딩 옵션을 포함해 Backstage 앱의 모양과 느낌을 사용자 정의하는 방법을 알아본다.
sidebar:
  label: 소개
---

Backstage는 라이트 테마와 다크 테마를 기본으로 지원하므로 처음부터 깔끔한 모양과 느낌으로 시작하기 쉽다. 하지만 많은 팀은 여기서 더 나아가 조직 고유의 브랜드, 아이덴티티, 경험을 반영하도록 인터페이스를 다듬고 싶어 한다.

이 절에서는 Backstage 인스턴스의 외관을 사용자 정의하는 여러 방법을 살펴본다. 현재 테마 시스템이 어떻게 구성되어 있는지, 함께 존재하는 두 UI 시스템을 어떻게 다루는지, 시각 언어에 맞는 테마를 어떻게 정의하는지 알아본다.

## 테마 아키텍처 개요

현재 Backstage는 두 UI 시스템을 나란히 지원한다. 원래의 테마와 컴포넌트 모델은 널리 쓰이는 React 기반 프레임워크인 Material UI(MUI)를 바탕으로 한다. 최근 Backstage는 플랫폼의 변화하는 요구에 맞추기 위해 직접 설계한 CSS 우선 시스템인 Backstage UI(BUI)를 도입했다. 현재는 두 시스템을 모두 지원하며, 생태계의 많은 부분이 아직 MUI를 쓰는 반면 새 컴포넌트는 BUI를 채택하고 있다.

<div style="display: flex; gap: 1rem; flex-wrap: wrap; margin-bottom: 1rem;">
  <div style="flex: 1; min-width: 250px; border: 1px solid #ccc; border-radius: 8px; padding: 1rem;">
    <h3 style="margin-top: 0;">MUI(레거시)</h3>
    <ul>
      <li><strong>테마:</strong> <code>UnifiedThemeProvider</code>를 쓰는 JS 기반</li>
      <li><strong>적용 범위:</strong> 기존 플러그인 대부분</li>
      <li><strong>문서:</strong> <a href="https://mui.com/material-ui/" target="_blank">mui.com</a></li>
    </ul>
  </div>
  <div style="flex: 1; min-width: 250px; border: 1px solid #ccc; border-radius: 8px; padding: 1rem;">
    <h3 style="margin-top: 0;">Backstage UI(신규)</h3>
    <ul>
      <li><strong>테마:</strong> CSS 변수와 토큰</li>
      <li><strong>적용 범위:</strong> 늘어나는 중, 새 작업 중심</li>
      <li><strong>문서:</strong> <a href="https://ui.backstage.io" target="_blank">ui.backstage.io</a></li>
    </ul>
  </div>
</div>

:::note
테마 시스템 두 개를 따로 유지하는 것이 이상적이지 않다는 점은 알고 있다. MUI와 Backstage UI는 아키텍처가 근본적으로 달라서 테마 변경을 자동화하거나 특정 컴포넌트에 어느 테마를 고쳐야 하는지 정확히 알기 어려울 수 있다. 컴포넌트 코드를 살펴보고 클래스 이름을 확인하기를 권한다. 클래스 이름이 `bui`로 시작하면 Backstage UI 테마 방식으로 스타일을 지정해야 한다.
:::

## Material UI v5 호환성

새 컴포넌트와 플러그인에는 [Backstage UI](https://ui.backstage.io)를 쓴다. Material UI v5 지원은 기존 플러그인과의 호환성을 위해 유지하는 것이며, Material UI v4 코드를 마이그레이션할 대상으로 두는 것이 아니다.

`@backstage/theme`의 `UnifiedTheme`과 `UnifiedThemeProvider`는 Material UI v4와 v5 테마를 함께 제공하므로, 기존 플러그인은 같은 앱 안에서 어느 버전이든 쓸 수 있다. 앱 테마를 사용자 정의할 때는 `UnifiedThemeProvider`를 유지하고, 호환되는 테마를 만들려면 `createUnifiedTheme`이나 `createUnifiedThemeFromV4`를 쓴다. 일부 Material UI v4 컴포넌트는 다른 컴포넌트를 props로 받는데, 이런 통합에는 여전히 Material UI v4 컴포넌트가 필요하다.

[BUI 테마 변환기](#bui-theme-converter)는 기존 MUI 테마를 입력으로 받아 Backstage UI로 마이그레이션하는 일을 돕는다. 기존 v5 플러그인에서 정적 클래스 이름이 렌더링된 요소와 맞지 않으면 아래의 클래스 이름 접두사 문제 해결 내용을 참고한다.

<a id="creating-custom-themes"></a>

## 사용자 정의 테마 만들기

Backstage UI로 넘어가는 동안에는 테마를 두 곳에서 관리해야 한다. 일부 컴포넌트와 플러그인은 아직 MUI에 의존하고, 다른 것은 Backstage UI를 쓰기 때문이다. 이 작업을 쉽게 하도록 [BUI 테마 변환기](#bui-theme-converter) 플러그인이 기존 MUI 테마에서 BUI CSS 변수를 자동으로 생성해 주므로 Backstage UI 테마를 한발 앞서 시작할 수 있다.

```tsx title="packages/app/src/App.tsx"
/* highlight-add-start */
import { lightTheme, darkTheme } from './themes'; // MUI 테마
import './styles.css'; // Backstage UI(BUI) 테마
/* highlight-add-end */

const app = createApp({
  apis,
  components,
  /* highlight-add-start */
  themes: [
    {
      id: 'light',
      title: 'Light theme',
      variant: 'light',
      icon: <LightIcon />,
      Provider: ({ children }) => (
        <UnifiedThemeProvider theme={lightTheme} children={children} />
      ),
    },
    {
      id: 'dark',
      title: 'Dark theme',
      variant: 'dark',
      icon: <DarkIcon />,
      Provider: ({ children }) => (
        <UnifiedThemeProvider theme={darkTheme} children={children} />
      ),
    },
  ],
  /* highlight-add-end */
});
```

| 이름       | 설명                                                                                                                                                                       |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`       | 테마마다 고유한 `id`가 있다.                                                                                                                                               |
| `title`    | 설정 페이지에서 알맞은 테마를 고를 때 표시된다.                                                                                                                            |
| `variant`  | `light` 또는 `dark` 중 하나다. `mode`라고도 부른다. 앱의 `body`에 이 값을 바탕으로 테마를 설정하는 데이터 속성 `data-theme-mode="light"`를 넣는다.                          |
| `icon`     | 설정 페이지에서 제목을 보완하는 시각 요소로 표시된다.                                                                                                                      |
| `Provider` | MUI로만 레거시 테마를 설정할 때 필요하다. 나중에 BUI로 완전히 바뀌면 필요 없어지지만, 지금은 MUI가 동작하려면 있어야 한다. BUI는 CSS 기반이며 전역 프로바이더에 의존하지 않는다. |

:::note
사용자 정의 테마 목록은 기본 테마를 덮어쓴다. 기본 테마도 계속 쓰려면 [`@backstage/theme`](https://www.npmjs.com/package/@backstage/theme)에서 `themes.light`와 `themes.dark`로 내보내는 테마를 쓰면 된다. 사용자가 원하는 쪽을 고를 수 있도록 `light`와 `dark` 모드를 모두 제공해야 한다.
:::

<a id="create-a-theme-for-backstage-ui-new"></a>

## Backstage UI(신규) 테마 만들기

Backstage UI는 전부 CSS로 만들어졌다. 기본으로 모든 핵심 CSS 변수와 컴포넌트 스타일을 담은 기본 테마를 제공한다. 브랜드에 맞게 Backstage UI를 사용자 정의하려면 새 CSS 파일을 만들어 `packages/app/src/App.tsx`에서 직접 가져와야(import) 한다. 이 파일에 선언한 모든 스타일은 기본 스타일을 덮어쓴다. 파일이 커지면 원하는 방식으로 정리하거나 여러 파일을 가져와도 된다.

Backstage UI는 기본으로 `:root` 아래에서 라이트 모드를 쓰지만, 모드를 나타내는 데이터 속성으로 더 구체적으로 대상을 지정할 수 있다.

```css title="packages/app/src/styles.css"
:root {
  /* :root를 쓰면 라이트·다크 테마 모두에 스타일이 적용된다 */
  .bui-Button {
    background-color: #000;
    color: #fff;
  }
}

[data-theme-mode='light'] {
  /* 라이트 테마 전용 스타일 */
  --bui-bg-app: #f8f8f8;
  --bui-fg-primary: #000;
}

[data-theme-mode='dark'] {
  /* 다크 테마 전용 스타일 */
  --bui-bg-app: #333333;
  --bui-fg-primary: #fff;
}
```

<a id="css-variables"></a>

### CSS 변수

테마 변수 몇 개만 조정해도 Backstage 인스턴스의 모양과 느낌을 브랜드 아이덴티티에 맞게 쉽게 바꿀 수 있다. 모든 색은 이 변수로 정의되므로 라이트 모드와 다크 모드 모두에 자연스럽게 맞춰진다.

브랜드 경험을 빠르게 갖추려면 핵심 CSS 변수 몇 가지부터 시작하기를 권한다. 아래에는 사용할 수 있는 변수의 전체 목록도 있으므로 필요에 맞게 디자인을 자유롭게 세밀하게 조정할 수 있다.

더 나아가고 싶다면 특정 컴포넌트의 클래스 이름을 대상으로 지정해 고급 사용자 정의를 할 수도 있다.

| 토큰 이름            | 설명                                                                               |
| -------------------- | ---------------------------------------------------------------------------------- |
| `--bui-bg-app`       | 앱의 배경색을 정의한다. 한 번만 쓰인다.                                            |
| `--bui-bg-neutral-1` | `--bui-bg-app` 위에 놓이는 색으로, 주로 `Card`, `Dialog` 등에 쓴다.                |
| `--bui-bg-neutral-2` | 높이 올라온 컴포넌트 안의 콘텐츠에 쓴다. 자주 쓰이는 색은 아니다.                  |
| `--bui-bg-solid`     | 기본 버튼 같은 주요 액션에 쓴다.                                                   |
| `--bui-fg-solid`     | 단색 배경 위의 텍스트나 아이콘에 쓴다.                                             |
| `--bui-fg-primary`   | 기본 텍스트나 아이콘 색이다.                                                       |
| `--bui-fg-secondary` | 보조 텍스트나 아이콘 색이다.                                                       |
| `--bui-fg-danger`    | 오류 상태와 파괴적인 액션에 쓴다.                                                  |
| `--bui-fg-warning`   | 경고 상태와 주의 정보에 쓴다.                                                      |
| `--bui-fg-success`   | 성공 상태와 긍정적인 피드백에 쓴다.                                                |
| `--bui-fg-info`      | 안내 콘텐츠와 중립 상태에 쓴다.                                                    |
| `--bui-border-1`     | 대비가 낮은 구분선에 쓰는 은은한 테두리다.                                         |
| `--bui-border-2`     | `Card`, `Dialog` 같은 표면을 두르는 주 테두리다.                                   |
| `--bui-font-regular` | 앱의 주 글꼴이다.                                                                  |

<details>
  <summary>사용할 수 있는 모든 CSS 변수</summary>

#### 기본 색

| 토큰 이름     | 설명                                                          |
| ------------- | ------------------------------------------------------------- |
| `--bui-black` | 순수한 검은색이다. 라이트 테마와 다크 테마에서 같아야 한다.   |
| `--bui-white` | 순수한 흰색이다. 라이트 테마와 다크 테마에서 같아야 한다.     |

#### 중립 배경색

이 색은 애플리케이션 배경을 이루는 층층이 쌓인 중립 색 단계다. `--bui-bg-app`이 기본 배경색이다. 그 위의 각 단계(1~4)는 한 층씩 올라온 레이어를 나타내며, 상호작용 상태를 위한 호버, 누름, 비활성 변형이 있다.

| 토큰 이름                     | 설명                                                          |
| ----------------------------- | ------------------------------------------------------------- |
| `--bui-bg-app`                | Backstage 인스턴스의 기본 배경색이다.                         |
| `--bui-bg-neutral-1`          | 첫 번째로 올라온 레이어다. 카드, 대화 상자, 패널에 쓴다.      |
| `--bui-bg-neutral-1-hover`    | neutral-1 위 요소의 호버 상태다.                              |
| `--bui-bg-neutral-1-pressed`  | neutral-1 위 요소의 누름 상태다.                              |
| `--bui-bg-neutral-1-disabled` | neutral-1 위 요소의 비활성 상태다.                            |
| `--bui-bg-neutral-2`          | 두 번째로 올라온 레이어다. neutral-1 위의 요소에 쓴다.        |
| `--bui-bg-neutral-2-hover`    | neutral-2 위 요소의 호버 상태다.                              |
| `--bui-bg-neutral-2-pressed`  | neutral-2 위 요소의 누름 상태다.                              |
| `--bui-bg-neutral-2-disabled` | neutral-2 위 요소의 비활성 상태다.                            |
| `--bui-bg-neutral-3`          | 세 번째로 올라온 레이어다. neutral-2 위의 요소에 쓴다.        |
| `--bui-bg-neutral-3-hover`    | neutral-3 위 요소의 호버 상태다.                              |
| `--bui-bg-neutral-3-pressed`  | neutral-3 위 요소의 누름 상태다.                              |
| `--bui-bg-neutral-3-disabled` | neutral-3 위 요소의 비활성 상태다.                            |
| `--bui-bg-neutral-4`          | 네 번째로 올라온 레이어다. neutral-3 위의 요소에 쓴다.        |
| `--bui-bg-neutral-4-hover`    | neutral-4 위 요소의 호버 상태다.                              |
| `--bui-bg-neutral-4-pressed`  | neutral-4 위 요소의 누름 상태다.                              |
| `--bui-bg-neutral-4-disabled` | neutral-4 위 요소의 비활성 상태다.                            |

#### 단색 배경색

| 토큰 이름                 | 설명                                    |
| ------------------------- | --------------------------------------- |
| `--bui-bg-solid`          | 단색 배경색에 쓴다.                     |
| `--bui-bg-solid-hover`    | 호버했을 때의 단색 배경색에 쓴다.       |
| `--bui-bg-solid-pressed`  | 눌렀을 때의 단색 배경색에 쓴다.         |
| `--bui-bg-solid-disabled` | 비활성일 때의 단색 배경색에 쓴다.       |

#### 상태 배경색

| 토큰 이름          | 설명                              |
| ------------------ | --------------------------------- |
| `--bui-bg-danger`  | 오류 정보를 보여 줄 때 쓴다.      |
| `--bui-bg-warning` | 경고 정보를 보여 줄 때 쓴다.      |
| `--bui-bg-success` | 성공 정보를 보여 줄 때 쓴다.      |
| `--bui-bg-info`    | 안내 콘텐츠를 보여 줄 때 쓴다.    |

#### 전경색

전경색은 배경색과 짝을 이루어 쓰도록 만들어졌다. 보통 아이콘, 텍스트, 도형 등에 쓴다. 어떤 전경색을 써야 할지는 이름이 맞는 것을 고르면 된다. 이 색에는 알아보기 쉽도록 `fg` 접두사가 붙는다.

| 토큰 이름                | 설명                                       |
| ------------------------ | ------------------------------------------ |
| `--bui-fg-primary`       | 주 배경 표면 위에 써야 한다.               |
| `--bui-fg-secondary`     | 주 배경 표면 위에 써야 한다.               |
| `--bui-fg-disabled`      | 주 배경 표면 위에 써야 한다.               |
| `--bui-fg-solid`         | 단색 배경색 위에 써야 한다.                |
| `--bui-fg-danger`        | 오류 상태와 파괴적인 액션에 쓴다.          |
| `--bui-fg-warning`       | 경고 상태와 주의 정보에 쓴다.              |
| `--bui-fg-success`       | 성공 상태와 긍정적인 피드백에 쓴다.        |
| `--bui-fg-info`          | 안내 콘텐츠와 중립 상태에 쓴다.            |
| `--bui-fg-danger-on-bg`  | danger 배경색 위에 써야 한다.              |
| `--bui-fg-warning-on-bg` | warning 배경색 위에 써야 한다.             |
| `--bui-fg-success-on-bg` | success 배경색 위에 써야 한다.             |
| `--bui-fg-info-on-bg`    | info 배경색 위에 써야 한다.                |

#### 테두리 색

이 테두리 색은 주로 대비가 낮은 컴포넌트 위에 테두리로 써서 서로 다른 배경색 사이를 구분하는 데 도움을 주려는 것이다.

| 토큰 이름              | 설명                                              |
| ---------------------- | ------------------------------------------------- |
| `--bui-border-1`       | 대비가 낮은 구분선에 쓰는 은은한 테두리다.        |
| `--bui-border-2`       | `--bui-bg-neutral-1` 위에 써야 한다.              |
| `--bui-border-danger`  | `--bui-bg-danger` 위에 써야 한다.                 |
| `--bui-border-warning` | `--bui-bg-warning` 위에 써야 한다.                |
| `--bui-border-success` | `--bui-bg-success` 위에 써야 한다.                |
| `--bui-border-info`    | `--bui-bg-info` 위에 써야 한다.                   |

#### 특수 색

이 색은 링, 스크롤바 등 특수한 용도에 쓴다.

| 토큰 이름               | 설명                          |
| ----------------------- | ----------------------------- |
| `--bui-ring`            | 링의 색이다.                  |
| `--bui-scrollbar`       | 스크롤바의 색이다.            |
| `--bui-scrollbar-thumb` | 스크롤바 썸(thumb)의 색이다.  |

#### 글꼴 패밀리

Backstage UI 전반에서 쓰는 글꼴은 두 가지다. 첫 번째는 애플리케이션 본문에 쓰는 산세리프 글꼴이다. 두 번째는 코드 블록과 표에 쓰는 고정폭 글꼴이다.

| 토큰 이름            | 설명                          |
| -------------------- | ----------------------------- |
| `--bui-font-regular` | 테마의 산세리프 글꼴이다.     |
| `--bui-font-mono`    | 테마의 고정폭 글꼴이다.       |

#### 글꼴 굵기

Backstage UI 전반에서 쓰는 글꼴 굵기는 Regular와 Bold 두 가지다.

| 토큰 이름                   | 설명                            |
| --------------------------- | ------------------------------- |
| `--bui-font-weight-regular` | 테마의 보통 글꼴 굵기다.        |
| `--bui-font-weight-bold`    | 테마의 굵은 글꼴 굵기다.        |

#### 간격

간격 시스템은 `--bui-space`라는 값 하나를 바탕으로 만들었다. 이 값으로 모든 컴포넌트의 간격을 계산한다. 컴포넌트 사이의 간격을 늘리거나 줄이고 싶다면 `--bui-space`만 바꾸면 되고, 그 변경이 모든 간격 값에 적용된다.

`--bui-space`는 컴포넌트에서 직접 쓰지 않고, 다른 값을 쉽게 계산하는 기준 역할을 한다.

| 토큰 이름     | 설명                                                    |
| ------------- | ------------------------------------------------------- |
| `--bui-space` | 간격 시스템의 기본 단위다. 기본값은 `0.25rem.`이다.     |

#### 모서리 반경

컴포넌트의 모양과 느낌이 일관되도록 모서리 반경 시스템을 쓴다.

| 토큰 이름           | 설명                                                 |
| ------------------- | ---------------------------------------------------- |
| `--bui-radius-1`    | 컴포넌트의 모서리 반경이다. 기본값은 `0.125rem`이다. |
| `--bui-radius-2`    | 컴포넌트의 모서리 반경이다. 기본값은 `0.25rem`이다.  |
| `--bui-radius-3`    | 컴포넌트의 모서리 반경이다. 기본값은 `0.5rem`이다.   |
| `--bui-radius-4`    | 컴포넌트의 모서리 반경이다. 기본값은 `0.75rem`이다.  |
| `--bui-radius-5`    | 컴포넌트의 모서리 반경이다. 기본값은 `1rem`이다.     |
| `--bui-radius-6`    | 컴포넌트의 모서리 반경이다. 기본값은 `1.25rem`이다.  |
| `--bui-radius-full` | 컴포넌트의 모서리 반경이다. 기본값은 `9999px`이다.   |

</details>

### 컴포넌트 클래스 이름

모든 Backstage UI 컴포넌트에는 스타일 지정에 쓸 수 있는 CSS 클래스 묶음이 딸려 있다. 쓸 수 있는 클래스 이름을 알아보기 쉽도록 클래스 이름에 정해진 구조를 쓴다.

![클래스 이름 구조](../../assets/user-interface/css-classname-structure.png)

모든 컴포넌트는 고유한 접두사 `.bui-` 뒤에 컴포넌트 이름이 붙는다. 컴포넌트 props는 `data-` 속성으로 나타낸다. 그래서 클래스 이름을 쉽게 알아볼 수 있다.

<a id="bui-theme-converter"></a>

### BUI 테마 변환기

이미 사용자 정의 MUI 테마가 있고 Backstage UI를 도입하려 한다면 **BUI Theme Converter** 플러그인이 그 사이를 이어 줄 수 있다. 이 플러그인은 앱에 설치된 MUI 테마를 읽어 팔레트 색, 타이포그래피, 간격, 모서리 반경 값을 대응하는 BUI CSS 변수에 매핑하고, 그 결과를 미리 볼 수 있게 해 준다. 이 모든 과정에 백엔드는 필요 없다.

플러그인은 `AppThemeApi`로 앱에 등록된 모든 테마를 찾아내고, 테마마다 MUI 테마 오브젝트에서 도출한 BUI CSS 사용자 정의 속성 전체를 생성한다. 생성 결과에는 색(배경, 전경, 테두리, 상태), 타이포그래피(글꼴 패밀리와 굵기), 간격(기본값이 아닐 때), 모서리 반경(`0`으로 설정했을 때)이 들어간다.

생성된 CSS를 보거나 클립보드에 복사하거나 `.css` 파일로 내려받을 수 있다. 실시간 미리 보기 탭에서는 변환한 테마로 렌더링한 일반적인 BUI 컴포넌트를 보여 주므로 앱에 추가하기 전에 결과를 확인할 수 있다.

플러그인을 설치하려면 앱에 추가한다.

```bash
yarn --cwd packages/app add @backstage/plugin-mui-to-bui
```

**새 프론트엔드 시스템**을 쓴다면 플러그인이 자동으로 발견되므로 따로 연결할 필요가 없다. 자세한 내용과 다른 설치 방법은 [플러그인 설치](../../frontend-system/building-apps/05-installing-plugins.md)를 참고한다.

앱이 **기존 프론트엔드 시스템**을 쓴다면 라우트를 직접 추가한다.

```tsx title="packages/app/src/App.tsx"
import { BuiThemerPage } from '@backstage/plugin-mui-to-bui';

// FlatRoutes 안에:
<Route path="/mui-to-bui" element={<BuiThemerPage />} />;
```

설치한 뒤 `yarn start`로 Backstage 앱을 로컬에서 시작하고 `/mui-to-bui`로 이동한다. 이 페이지에는 앱에 설치된 모든 테마가 나열된다. 테마마다 **Generated CSS** 탭으로 바꿔 결과를 살펴보거나, **Live Preview** 탭으로 바꿔 변환한 변수로 렌더링한 BUI 컴포넌트를 보거나, **Copy CSS** / **Download CSS**를 눌러 결과를 내보낼 수 있다. CSS 파일을 앱에 붙여 넣거나 가져온 다음(예: `packages/app/src/styles.css`), 위의 [사용자 정의 테마 만들기](#creating-custom-themes) 절에서 설명한 대로 import한다.

라이트 테마 변수는 `:root` 아래에 놓이고 다크 테마 변수는 `[data-theme-mode='dark']` 셀렉터를 쓴다. 이는 [Backstage UI(신규) 테마 만들기](#create-a-theme-for-backstage-ui-new)에서 설명한 관례와 같다.

변환기는 최선을 다한 매핑을 만들어 낸다. MUI와 BUI는 디자인 기반이 서로 달라서 모든 MUI 토큰에 딱 맞는 BUI 대응값이 있지는 않다. CSS를 생성한 뒤에는 결과를 검토하고 어색해 보이는 값을 조정해야 한다. 특히 중립 배경 레이어와 호버/누름 상태는 MUI가 직접 드러내지 않으므로 잘 살펴봐야 한다. 실시간 미리 보기를 출발점으로 삼고, 더 세밀하게 조정하려면 [CSS 변수](#css-variables) 전체 목록을 참고한다.

## MUI(레거시) 테마 만들기

레거시 MUI 테마 시스템으로 Backstage 앱의 외관을 사용자 정의하려면 내장 라이트 테마나 다크 테마를 확장해 자신만의 테마를 정의하면 된다. 이 작업에는 [`@backstage/theme`](https://www.npmjs.com/package/@backstage/theme) 패키지가 제공하는 createUnifiedTheme 유틸리티를 쓴다. 이 함수를 쓰면 Backstage의 기본 설정과 컴포넌트 호환성을 유지하면서 색 팔레트, 타이포그래피, 간격, 모양 같은 테마의 주요 요소를 덮어쓸 수 있다.

아래 예제는 기본 라이트 테마를 바탕으로 새 테마를 만드는 방법을 보여 준다.

```ts title="packages/app/src/themes.ts"
import {
  createBaseThemeOptions,
  createUnifiedTheme,
  palettes,
} from '@backstage/theme';

export const lightTheme = createUnifiedTheme({
  ...createBaseThemeOptions({
    palette: palettes.light,
  }),
  fontFamily: 'Comic Sans MS',
  defaultPageTheme: 'home',
});

export const darkTheme = createUnifiedTheme({
  ...createBaseThemeOptions({
    palette: palettes.dark,
  }),
  fontFamily: 'Comic Sans MS',
  defaultPageTheme: 'home',
});
```

[`@backstage/theme`](https://www.npmjs.com/package/@backstage/theme)이 내보내는 `BackstageTheme` 타입에 맞는 테마를 처음부터 만들 수도 있다. 그 방법은
[테마에 관한 Material UI 문서](https://material-ui.com/customization/theming/)를 참고한다.

<details>
  <summary>사용자 정의 MUI 테마 예시</summary>

Backstage와 Material UI 컴포넌트 오버라이드까지 포함한 더 완전한 사용자 정의 테마 예시는 [Backstage 데모 사이트](https://demo.backstage.io)의 [Aperture 테마](https://github.com/backstage/demo/blob/master/packages/app/src/theme/aperture.ts)를 참고한다.

```ts title="packages/app/src/themes.ts"
import {
  createBaseThemeOptions,
  createUnifiedTheme,
  genPageTheme,
  palettes,
  shapes,
} from '@backstage/theme';

export const myTheme = createUnifiedTheme({
  ...createBaseThemeOptions({
    palette: {
      ...palettes.light,
      primary: {
        main: '#343b58',
      },
      secondary: {
        main: '#565a6e',
      },
      error: {
        main: '#8c4351',
      },
      warning: {
        main: '#8f5e15',
      },
      info: {
        main: '#34548a',
      },
      success: {
        main: '#485e30',
      },
      background: {
        default: '#d5d6db',
        paper: '#d5d6db',
      },
      banner: {
        info: '#34548a',
        error: '#8c4351',
        text: '#343b58',
        link: '#565a6e',
      },
      errorBackground: '#8c4351',
      warningBackground: '#8f5e15',
      infoBackground: '#343b58',
      navigation: {
        background: '#343b58',
        indicator: '#8f5e15',
        color: '#d5d6db',
        selectedColor: '#ffffff',
      },
    },
  }),
  defaultPageTheme: 'home',
  fontFamily: 'Comic Sans MS',
  /* 아래 설정이 헤더 색을 결정한다 */
  pageTheme: {
    home: genPageTheme({ colors: ['#8c4351', '#343b58'], shape: shapes.wave }),
    documentation: genPageTheme({
      colors: ['#8c4351', '#343b58'],
      shape: shapes.wave2,
    }),
    tool: genPageTheme({ colors: ['#8c4351', '#343b58'], shape: shapes.round }),
    service: genPageTheme({
      colors: ['#8c4351', '#343b58'],
      shape: shapes.wave,
    }),
    website: genPageTheme({
      colors: ['#8c4351', '#343b58'],
      shape: shapes.wave,
    }),
    library: genPageTheme({
      colors: ['#8c4351', '#343b58'],
      shape: shapes.wave,
    }),
    other: genPageTheme({ colors: ['#8c4351', '#343b58'], shape: shapes.wave }),
    app: genPageTheme({ colors: ['#8c4351', '#343b58'], shape: shapes.wave }),
    apis: genPageTheme({ colors: ['#8c4351', '#343b58'], shape: shapes.wave }),
  },
});
```

</details>

<details>
  <summary>사용자 정의 타이포그래피</summary>

사용자 정의 테마를 만들 때 기본 타이포그래피의 여러 요소도 사용자 정의할 수 있다. 다음은 단순화한 테마를 쓰는 예시다.

```ts title="packages/app/src/theme/myTheme.ts"
import {
  createBaseThemeOptions,
  createUnifiedTheme,
  palettes,
} from '@backstage/theme';

export const myTheme = createUnifiedTheme({
  ...createBaseThemeOptions({
    palette: palettes.light,
    typography: {
      htmlFontSize: 16,
      fontFamily: 'Arial, sans-serif',
      h1: {
        fontSize: 54,
        fontWeight: 700,
        marginBottom: 10,
      },
      h2: {
        fontSize: 40,
        fontWeight: 700,
        marginBottom: 8,
      },
      h3: {
        fontSize: 32,
        fontWeight: 700,
        marginBottom: 6,
      },
      h4: {
        fontWeight: 700,
        fontSize: 28,
        marginBottom: 6,
      },
      h5: {
        fontWeight: 700,
        fontSize: 24,
        marginBottom: 4,
      },
      h6: {
        fontWeight: 700,
        fontSize: 20,
        marginBottom: 2,
      },
    },
    defaultPageTheme: 'home',
  }),
});
```

타이포그래피 설정의 일부만, 예를 들어 `h1`만 덮어쓰고 싶다면 다음과 같이 한다.

```ts title="packages/app/src/theme/myTheme.ts"
import {
  createBaseThemeOptions,
  createUnifiedTheme,
  defaultTypography,
  palettes,
} from '@backstage/theme';

export const myTheme = createUnifiedTheme({
  ...createBaseThemeOptions({
    palette: palettes.light,
    typography: {
      ...defaultTypography,
      htmlFontSize: 16,
      fontFamily: 'Roboto, sans-serif',
      h1: {
        fontSize: 72,
        fontWeight: 700,
        marginBottom: 10,
      },
    },
    defaultPageTheme: 'home',
  }),
});
```

</details>

<details>
  <summary>사용자 정의 글꼴</summary>

사용자 정의 글꼴을 추가하려면 먼저 글꼴을 가져올(import) 수 있도록 저장해야 한다. 프론트엔드 애플리케이션의 `src` 폴더에 `assets/fonts` 디렉터리를 만들기를 권한다.

그런 다음 [Material UI Typography](https://mui.com/material-ui/customization/typography/)의 `@font-face` 문법에 따라 글꼴 스타일을 선언한다.

그다음 components 아래 `MuiCssBaseline`의 `styleOverrides`를 써서 `@font-face` 배열에 글꼴을 추가한다.

```ts title="packages/app/src/theme/myTheme.ts"
import MyCustomFont from '../assets/fonts/My-Custom-Font.woff2';

const myCustomFont = {
  fontFamily: 'My-Custom-Font',
  fontStyle: 'normal',
  fontDisplay: 'swap',
  fontWeight: 300,
  src: `
    local('My-Custom-Font'),
    url(${MyCustomFont}) format('woff2'),
  `,
};

export const myTheme = createUnifiedTheme({
  fontFamily: 'My-Custom-Font',
  palette: palettes.light,
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        '@font-face': [myCustomFont],
      },
    },
  },
});
```

다른 글꼴이나 여러 글꼴을 쓰고 싶다면 최상위 `fontFamily`를 본문에 쓸 글꼴로 설정한 다음, `typography`의 `fontFamily`를 덮어써서 여러 제목의 글꼴을 제어하면 된다.

```ts title="packages/app/src/theme/myTheme.ts"
import MyCustomFont from '../assets/fonts/My-Custom-Font.woff2';
import myAwesomeFont from '../assets/fonts/My-Awesome-Font.woff2';

const myCustomFont = {
  fontFamily: 'My-Custom-Font',
  fontStyle: 'normal',
  fontDisplay: 'swap',
  fontWeight: 300,
  src: `
    local('My-Custom-Font'),
    url(${MyCustomFont}) format('woff2'),
  `,
};

const myAwesomeFont = {
  fontFamily: 'My-Awesome-Font',
  fontStyle: 'normal',
  fontDisplay: 'swap',
  fontWeight: 300,
  src: `
    local('My-Awesome-Font'),
    url(${myAwesomeFont}) format('woff2'),
  `,
};

export const myTheme = createUnifiedTheme({
  fontFamily: 'My-Custom-Font',
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        '@font-face': [myCustomFont, myAwesomeFont],
      },
    },
  },
  ...createBaseThemeOptions({
    palette: palettes.light,
    typography: {
      ...defaultTypography,
      htmlFontSize: 16,
      fontFamily: 'My-Custom-Font',
      h1: {
        fontSize: 72,
        fontWeight: 700,
        marginBottom: 10,
        fontFamily: 'My-Awesome-Font',
      },
    },
    defaultPageTheme: 'home',
  }),
});
```

</details>

<details>
  <summary>Backstage와 Material UI 컴포넌트 스타일 덮어쓰기</summary>

사용자 정의 테마를 만들면 테마 오브젝트를 쓰는 컴포넌트의 CSS 규칙에 다른 값을 적용하게 된다. 예를 들어 Backstage 컴포넌트의 스타일은 다음과 같을 수 있다.

```tsx
const useStyles = makeStyles<BackstageTheme>(
  theme => ({
    header: {
      padding: theme.spacing(3),
      boxShadow: '0 0 8px 3px rgba(20, 20, 20, 0.3)',
      backgroundImage: theme.page.backgroundImage,
    },
  }),
  { name: 'BackstageHeader' },
);
```

`padding`이 `theme.spacing`에서 값을 가져온다는 점을 보자. 사용자 정의 테마에서 spacing 값을 설정하면 이 컴포넌트의 padding 속성에도 영향을 준다는 뜻이다. `theme.page.backgroundImage`를 쓰는 `backgroundImage`도 마찬가지다. 하지만 `boxShadow` 속성은 테마의 어떤 값도 참조하지 않는다. 따라서 사용자 정의 테마를 만드는 것만으로는 `box-shadow` 속성을 바꾸거나 margin처럼 아직 정의되지 않은 CSS 규칙을 추가할 수 없다. 이런 경우에는 오버라이드도 만들어야 한다.

방법은 다음과 같다.

```ts title="packages/app/src/theme/myTheme.ts"
import {
  createBaseThemeOptions,
  createUnifiedTheme,
  palettes,
} from '@backstage/theme';

export const myTheme = createUnifiedTheme({
  ...createBaseThemeOptions({
    palette: palettes.light,
  }),
  fontFamily: 'Comic Sans MS',
  defaultPageTheme: 'home',
  components: {
    BackstageHeader: {
      styleOverrides: {
        header: ({ theme }) => ({
          width: 'auto',
          margin: '20px',
          boxShadow: 'none',
          borderBottom: `4px solid ${theme.palette.primary.main}`,
        }),
      },
    },
  },
});
```

</details>

<details>
  <summary>MUI 5 클래스 이름에 v5 접두사가 없는 문제</summary>

기존 플러그인이 메인 앱에서 Material UI v5 컴포넌트를 쓰면, 렌더링된 요소의 MUI 클래스 이름 앞에는 `v5-` 접두사가 붙지만 코드에서 클래스 이름 props를 쓰려고 하면 접두사가 없는 것을 볼 수 있다.

예시:

```html
<button class="v5-MuiButtonBase-root v5-MuiButton-root ..." ...
```

```jsx
import { buttonClasses } from '@mui/material/Button'

...

console.log(buttonClasses.root)
// "v5-MuiButton-root" 대신 "MuiButton-root"를 출력한다
```

`UnifiedThemeProvider`가 MUI 클래스 이름 생성 함수를 너무 늦게 설정하기 때문이다. [MUI 5 문서](https://v5.mui.com/material-ui/experimental-api/classname-generator/#caveat)에 따르면 이 함수는 MUI 5 컴포넌트가 로드되기 전에 설정해야 한다.

이 문제를 해결하려면 다음과 같이 한다.

1. 클래스 이름 생성기를 설정하는 파일(예: `packages/app/src/MuiClassnameSetup.ts`)을 만들고 다음 내용을 넣는다.

```ts
// UnifiedThemeProvider의 기능을 그대로 재현한다
import { unstable_ClassNameGenerator as ClassNameGenerator } from '@mui/material/className';

ClassNameGenerator.configure(componentName => {
  if ((componentName ?? '').startsWith('v5-')) {
    return componentName;
  }
  return `v5-${componentName}`;
});
```

2. `packages/app/src/index.tsx`에서 이 파일을 가장 먼저 가져온다.

```tsx
// 중요: 정적 MUI V5 클래스 이름이 MUI V5 컴포넌트가 로드되기 전에
// 생성되도록 반드시 첫 번째 import여야 한다
import './MuiClassnameSetup'

...
```

</details>
