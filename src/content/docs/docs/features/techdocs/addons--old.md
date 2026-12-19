---
title: TechDocs 애드온
description: TechDocs 애드온을 찾고, 사용하고, 만드는 방법.
---

:::note
이 문서는 [기존 프론트엔드 시스템](./getting-started--old.md#adding-techdocs-frontend-plugin)을 기준으로 작성되었다. [새 프론트엔드 시스템](../../frontend-system/index.md)을 사용한다면 [해당 문서](./addons.md)를 읽는 편이 좋다.
:::

## 개념

TechDocs는 조직 전체의 기술 문서를 게시하고, 보고, 찾을 수 있는 중앙 플랫폼이다.
탄탄한 기반이다! 하지만 이것만으로는 더 높은 수준의 문서화 요구를 해결하지
못한다. 문서화 문화를 어떻게 만들고 다질 것인가? 기술 문서의 품질을 어떻게
믿게 할 것인가?

TechDocs 애드온은 이런 높은 수준의 요구에 대응해 볼 수 있도록 TechDocs 경험을
사용자 정의하는 수단이다.

### 애드온

애드온은 그저 React 컴포넌트다. 다른 React 컴포넌트처럼 일반적인 Backstage 훅이나
네이티브 훅, API, 컴포넌트를 사용해 데이터를 가져오고 렌더링할 수 있다.
필요하면 props로 동작을 설정할 수 있다.

### 위치

애드온은 자신이 렌더링될 `location`을 선언한다. 대부분의 위치는 TechDocs UI의
실제 공간에 대응한다.

- `Header`: 헤더의 오른쪽부터 제목과 같은 줄을 채우는 애드온용.
- `Subheader`: 헤더 아래, 모든 콘텐츠 위에 놓이는 애드온용.
  TechDocs 화면을 조정하는 도구나 설정을 두기 좋은 위치다.
- `Settings`: 설정 메뉴 목록에 추가되는 항목으로, 접근성 옵션처럼 독자 경험을
  사용자 정의할 수 있게 하려고 만든 애드온이다.
- `PrimarySidebar`: 콘텐츠 왼쪽, 내비게이션 위.
- `SecondarySidebar`: 콘텐츠 오른쪽, 목차 위.
- `Content`: 정적으로 생성된 문서 콘텐츠 자체를 보강하는 애드온을 위한 특수 위치.
- `Component`: 흔한 유형의 애드온을 단순하게 만들기 위한 가상 위치로,
  [제안되었지만 아직 구현되지 않았다](https://github.com/backstage/backstage/issues/11109).

<!-- todo: Needs zoomable plugin -->

![TechDocs 애드온 위치 안내](../../assets/techdocs/addon-locations.png)

### 애드온 레지스트리

애드온 설치와 설정은 Backstage 앱의 프론트엔드에서 이루어진다. 애드온은 플러그인에서
가져와 `<TechDocsAddons>`라는 레지스트리 컴포넌트 아래에 추가한다. 이 레지스트리는
TechDocs Reader 페이지와 엔티티 문서 페이지 모두에서 설정할 수 있다.

애드온은 등록된 순서대로 렌더링된다.

<a id="installing-and-using-addons"></a>

## 애드온 설치와 사용

애드온을 쓰려면 앱에 `@backstage/plugin-techdocs-module-addons-contrib` 패키지를 추가해야 한다. 프로젝트 루트에서 다음 명령을 실행하면 된다. `yarn --cwd packages/app add @backstage/plugin-techdocs-module-addons-contrib`

애드온은 다른 Backstage 플러그인의 익스텐션과 거의 같은 방식으로 설치하고 설정한다.
`App.tsx`에서 TechDocs Reader 페이지를 나타내는 라우트 아래에 익스텐션 레지스트리
컴포넌트(`<TechDocsAddons>`)를 두고 그 아래에 애드온을 추가한다.

```tsx
// packages/app/src/App.tsx

import { TechDocsReaderPage } from '@backstage/plugin-techdocs';
import { TechDocsAddons } from '@backstage/plugin-techdocs-react';
import { ReportIssue } from '@backstage/plugin-techdocs-module-addons-contrib';

// ...

<Route path="/docs/:namespace/:kind/:name/*" element={<TechDocsReaderPage />}>
  <TechDocsAddons>
    <ReportIssue />
    {/* Other addons can be added here. */}
  </TechDocsAddons>
</Route>;
```

사용자 정의 [TechDocs Reader 페이지](./how-to-guides.md#how-to-customize-the-techdocs-reader-page)를 사용한다면 설정은 거의 같다. 예시는 다음과 같다.

```ts
<Route path="/docs/:namespace/:kind/:name/*" element={<TechDocsReaderPage />}>
  <TechDocsAddons>
    <ReportIssue />
    {/* Other addons can be added here. */}
  </TechDocsAddons>
  {techDocsPage} // 사용자 정의 TechDocs 리더 페이지
</Route>
```

엔티티 페이지의 문서 탭에서 애드온을 설정하는 과정도 매우 비슷하다.
`<TechDocsAddons>` 레지스트리를 `<Route>` 아래에 추가하는 대신
`<EntityTechdocsContent />`의 자식으로 추가한다.

```tsx
// packages/app/src/components/catalog/EntityPage.tsx

import { EntityLayout } from '@backstage/plugin-catalog';
import { EntityTechdocsContent } from '@backstage/plugin-techdocs';
import { TechDocsAddons } from '@backstage/plugin-techdocs-react';
import { ReportIssue } from '@backstage/plugin-techdocs-module-addons-contrib';

// ...

<EntityLayout.Route path="/docs" title="Docs">
  <EntityTechdocsContent>
    <TechDocsAddons>
      <ReportIssue />
      {/* Other addons can be added here. */}
    </TechDocsAddons>
  </EntityTechdocsContent>
</EntityLayout.Route>;
```

엔티티 페이지에서는 카탈로그 플러그인이 페이지 헤더를 담당하므로 위치가 `Header`인
TechDocs 애드온은 렌더링되지 않는다.

## 사용 가능한 애드온

원칙적으로 애드온은 어떤 플러그인이든 제공할 수 있다! 사용 가능한 애드온을 쉽게
찾을 수 있도록 여기에 목록을 정리했다.

| 애드온                                                                                                                                                    | 패키지/플러그인                                     | 설명                                                                                                                                                                                                                                                                                                                                                                                                                       |
| -------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`<ExpandableNavigation />`](https://backstage.io/api/stable/variables/_backstage_plugin-techdocs-module-addons-contrib.index.ExpandableNavigation.html) | `@backstage/plugin-techdocs-module-addons-contrib` | TechDocs 사용자가 TechDocs 기본 내비게이션 전체를 펼치거나 접을 수 있게 하고, 사용자가 선호하는 상태를 문서 사이트 간에 유지한다.                                                                                                                                                                                                                                                                                |
| [`<ReportIssue />`](https://backstage.io/api/stable/variables/_backstage_plugin-techdocs-module-addons-contrib.index.ReportIssue.html)                   | `@backstage/plugin-techdocs-module-addons-contrib` | TechDocs 사용자가 TechDocs 페이지에서 텍스트 일부를 선택해 해당 문서가 있는 리포지터리에 이슈를 열 수 있게 한다. 이슈 설명은 설정 가능한 템플릿에 따라 선택한 텍스트로 채워진다.                                                                                                                                                                                      |
| [`<TextSize />`](https://backstage.io/api/stable/variables/_backstage_plugin-techdocs-module-addons-contrib.index.TextSize.html)                         | `@backstage/plugin-techdocs-module-addons-contrib` | 사용자가 문서 페이지의 글자 크기를 조정할 수 있게 하는 TechDocs 애드온이다. 슬라이더나 버튼으로 글꼴 크기를 얼마나 키우거나 줄일지 고를 수 있다. 글꼴 크기 기본값은 100%이며, 값을 바꿀 때마다 브라우저의 로컬 스토리지에 저장된다.                                                                                                                           |
| [`<LightBox />`](https://backstage.io/api/stable/variables/_backstage_plugin-techdocs-module-addons-contrib.index.LightBox.html)                         | `@backstage/plugin-techdocs-module-addons-contrib` | 사용자가 문서 페이지의 이미지를 라이트박스로 열 수 있게 하는 TechDocs 애드온이다. 한 페이지에 이미지가 여러 개 있으면 이미지 사이를 이동할 수 있다. 라이트박스 이미지 크기는 문서 페이지의 이미지 크기와 같다. 확대 아이콘을 누르면 이미지를 화면에 맞게 확대한다(`background-size: contain`과 비슷하다). 링크 안의 이미지는 내비게이션을 막지 않도록 무시한다. |

기여할 애드온이 있다면 위 표에 자유롭게 행을 추가하자!

## 애드온 만들기

가장 단순한 애드온은 TechDocs 사이트의 특정 위치에 렌더링되는 평범한 React
컴포넌트다. 이런 React 컴포넌트를 애드온으로 패키징하려면 다음 단계를 따른다.

1. 다른 컴포넌트처럼 플러그인 안에 컴포넌트를 작성한다
2. 플러그인에서 컴포넌트를 만들고, 제공하고, 내보낸다

```ts
// plugins/your-plugin/src/plugin.ts

import {
  createTechDocsAddonExtension,
  TechDocsAddonLocations,
} from '@backstage/plugin-techdocs-react';
import { CatGifComponent, CatGifComponentProps } from './addons';

// ...

// 다른 익스텐션과 마찬가지로 애드온은 플러그인을 통해 "제공"해야 한다.
export const CatGif = yourPlugin.provide(
  // 이 함수는 컴포넌트와 위치를 받아 애드온을 "생성"한다. 컴포넌트를
  // props로 설정할 수 있다면 여기에 prop 타입도 전달한다.
  createTechDocsAddonExtension<CatGifComponentProps>({
    name: 'CatGif',
    location: TechDocsAddonLocations.Header,
    component: CatGifComponent,
  }),
);
```

### Content 위치의 애드온

"영역에 컴포넌트 렌더링하기" 유스케이스 말고도, 애드온은 TechDocs 사이트의 DOM에
접근해 조작할 수도 있다. 예를 들어 클라이언트 측 다이어그램 라이브러리를 불러와
초기화하거나, 요소를 동적으로 불러온 콘텐츠로 바꾸는 데 쓸 수 있다.

이런 유형의 애드온도 React 컴포넌트로 표현하지만, 렌더링할 React 요소를 반환하는
대신 부수 효과(예: `useEffect`)로 DOM을 갱신한다. DOM에는 애드온 프레임워크가
제공하는 유틸리티 훅으로 접근한다.

```tsx
// plugins/your-plugin/src/addons/MakeAllImagesCatGifs.tsx
import { useEffect } from 'react';
import { useShadowRootElements } from '@backstage/plugin-techdocs-react';

// 평범한 React 컴포넌트다. 애드온으로 만들려면 위에서 설명한 대로 플러그인을
// 통해 생성하고 제공해야 한다. 차이점은 `location`을
// `TechDocsAddonLocations.Content`로 설정한다는 것뿐이다.
export const MakeAllImagesCatGifsAddon = () => {
  // 이 훅으로 특정 요소의 참조를 얻을 수 있다. 섀도 DOM 전체에 접근해야
  // 한다면 대신 그 밑에 있는 useShadowRoot() 훅을 사용한다.
  const images = useShadowRootElements<HTMLImageElement>(['img']);

  useEffect(() => {
    images.forEach(img => {
      if (img.src !== 'https://example.com/cat.gif') {
        img.src = 'https://example.com/cat.gif';
      }
    });
  }, [images]);

  // 직접 렌더링할 것이 없으므로 null을 반환하면 된다.
  return null;
};
```

### 애드온 테스트

이런 애드온을 쉽게 테스트할 수 있는 유틸리티를 쓰려면 플러그인에
`@backstage/plugin-techdocs-addons-test-utils`를 `devDependency`로 설치한다.

위 애드온의 테스트는 대략 다음과 같다.

```tsx
// plugins/your-plugin/src/addons/MakeAllImagesCatGifs.test.tsx
import { TechDocsAddonTester } from '@backstage/plugin-techdocs-addons-test-utils';

// 참고: 실제 애드온(플러그인이 제공하는 것)을 가져온다.
import { MakeAllImagesCatGifs } from '../plugin.ts';

describe('MakeAllImagesCatGifs', () => {
  it('replaces img srcs with cat gif', async () => {
    const { getByTestId } = await TechDocsAddonTester.buildAddonsInTechDocs([
      <MakeAllImagesCatGifs />,
    ])
      .withDom(<img data-testid="fixture" src="http://example.com/dog.jpg" />)
      .renderWithEffects();

    expect(getByTestId('fixture')).toHaveAttribute(
      'src',
      'https://example.com/cat.gif',
    );
  });
});
```
