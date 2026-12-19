---
title: 선언적 통합 검색 플러그인
---

> **면책 조항:**
> 선언적 통합은 실험 단계이며 프로덕션 환경에서는 권장하지 않는다.

선언적으로 통합된 Backstage 프론트엔드 애플리케이션에서 `Search`를 시험해 보는 가이드다.

## 주요 개념

선언적 통합을 사용하면 코드를 작성하지 않고도 Backstage 인스턴스를 원하는 대로 바꿀 수 있다. 자세한 내용은 이 [RFC](https://github.com/backstage/backstage/issues/18372)를 참고한다.

새 프론트엔드 시스템에서는 Backstage의 핵심 기능을 확장하는 모든 것을 익스텐션이라고 부른다. 따라서 API부터 페이지 컴포넌트까지 무엇이든 익스텐션이 될 수 있다.

익스텐션은 출력 산출물을 만들고, 이 산출물은 다른 익스텐션이 소비하는 입력이 된다.

![검색 익스텐션 예시](../../assets/search/search-extensions-example.drawio.svg)

위 그림에서 `SearchResultItem` 익스텐션은 컴포넌트를 출력하고, 이 컴포넌트는 `SearchPage`의 "items" 연결 지점에 입력으로 주입된다. `SearchPage`는 다시 검색 결과 항목으로 검색 페이지 요소를 구성하고, 라우트 경로와 페이지 요소를 출력해 `CoreRoutes` 익스텐션에 연결되는 입력으로 쓰이게 한다. 마지막으로 `CoreRoutes`는 위치가 검색 페이지 경로와 일치하면 페이지 요소를 렌더링한다.

여기서 간단히 언급한 기본 개념은 선언적 버전의 `Search` 플러그인이 어떻게 동작하는지 이해하는 데 매우 중요하다.

## 검색 플러그인

검색 플러그인은 Backstage의 검색 기능을 구현하는 익스텐션의 모음이다.

### 설치

선언적 통합에서 `Search` 플러그인을 쓰기 시작하는 데는 한 단계만 필요하다. `@backstage/plugin-catalog`와 `@backstage/plugin-search` 패키지를 설치하기만 하면 된다(예: [앱](https://github.com/backstage/backstage/tree/master/packages/app)).

```sh
yarn add @backstage/plugin-catalog @backstage/plugin-search
```

`Search` 플러그인은 `Catalog API`에 의존하므로 `@backstage/plugin-catalog` 패키지도 설치해야 한다.

### 익스텐션

`Search` 플러그인은 다음 [익스텐션 프리셋](https://github.com/backstage/backstage/blob/3f4a44aef39bd8dbf5098e60b6fdf66fd754c6d9/plugins/search/src/alpha.tsx#L246)을 제공한다.

- **SearchApi**: `Search API`의 구체적인 구현을 출력하며, 이 구현은 `Core` API 홀더에 입력으로 연결된다.
- **SearchPage**: 고급 `Search` 페이지 인터페이스를 나타내는 컴포넌트를 출력한다. 이 익스텐션은 `Search` 결과 항목 컴포넌트를 입력으로 받아 결과를 원하는 방식으로 렌더링한다.
- **SearchNavItem**: 메인 애플리케이션 사이드바의 `Search` 항목을 나타내는 데이터를 출력하는 익스텐션이다. 즉 `Core` 내비게이션 익스텐션에 사이드바 항목을 입력한다.

### 설정

`Search` 익스텐션은 `app-config.yaml` 파일의 `app.extensions` 필드에서 익스텐션 id를 설정 키로 사용해 설정할 수 있다.

_검색 페이지 익스텐션을 비활성화하는 예시_

```yaml
# app-config.yaml
app:
  extensions:
    - page:search: false # ✨
```

_검색 페이지 제목(사이드바에 쓰임)을 설정하는 예시_

```yaml
# app-config.yaml
app:
  extensions:
    - page:search: # ✨
        config:
          title: 'Search Page'
```

> **알려진 제약:**
> 현재는 사이드바 항목에서 모달을 열 수 없고, 설정 파일로 다른 아이콘을 지정할 수도 없다. 메인테이너가 이미 인지하고 있는 문제다.

### 사용자 정의

플러그인 개발자는 `@backstage/plugin-search-react/alpha`의 `SearchResultListItemBlueprint`로 사용자 정의 검색 결과 항목 익스텐션을 직접 만들 수 있다.

_사용자 정의 `TechDocsSearchResultItemExtension`을 만드는 예시_

```tsx
// plugins/techdocs/src/alpha.tsx
import { SearchResultListItemBlueprint } from '@backstage/plugin-search-react/alpha';

export const TechDocsSearchResultListItemExtension =
  SearchResultListItemBlueprint.make({
    name: 'techdocs',
    params: {
      predicate: result => result.type === 'techdocs',
      component: async ({ config }) => {
        const { TechDocsSearchResultListItem } = await import(
          './components/TechDocsSearchResultListItem'
        );
        return props => <TechDocsSearchResultListItem {...props} {...config} />;
      },
    },
  });
```

위 코드 조각에서 플러그인 개발자는 "techdocs" 유형의 검색 결과를 렌더링하는 사용자 정의 컴포넌트를 제공한다. 이 사용자 정의 결과 항목 익스텐션은 `@backstage/plugin-techdocs` 패키지를 설치하면 기본으로 활성화되므로, 도입 조직이 설정 파일에서 익스텐션을 직접 활성화할 필요가 없다.

Backstage 도입 조직이 `TechDocs` 플러그인을 설치한 뒤 사용자 정의 `TechDocs` 검색 결과 항목을 쓰고 싶지 않다면 Backstage 설정 파일에서 비활성화할 수 있다.

```yaml
# app-config.yaml
app:
  extensions:
    - search-result-list-item:techdocs: false
```

`SearchResultListItemBlueprint`에는 **자동 분석(analytics) 이벤트 추적을 끄는** 데 쓸 수 있는 내장 `noTrack` 설정 옵션이 있다.

```yaml
# app-config.yaml
app:
  extensions:
    - search-result-list-item:techdocs:
        config:
          noTrack: true
```

사용자 정의 검색 결과 항목 익스텐션을 만드는 개발 과정을 마무리하려면 `TechDocs` 플러그인으로 익스텐션을 제공한다. 사용자 정의 `TechDocs` 검색 결과 항목의 [실제 구현](https://github.com/backstage/backstage/blob/master/plugins/techdocs/src/alpha/index.tsx)도 살펴볼 수 있다.

```tsx
// plugins/techdocs/src/alpha.tsx
import { createFrontendPlugin } from '@backstage/frontend-plugin-api';
import { SearchResultListItemBlueprint } from '@backstage/plugin-search-react/alpha';

const TechDocsSearchResultListItemExtension =
  SearchResultListItemBlueprint.make({
    name: 'techdocs',
    params: {
      predicate: result => result.type === 'techdocs',
      component: async ({ config }) => {
        const { TechDocsSearchResultListItem } = await import(
          './components/TechDocsSearchResultListItem'
        );
        return props => <TechDocsSearchResultListItem {...props} {...config} />;
      },
    },
  });

export default createFrontendPlugin({
  id: 'techdocs',
  extensions: [TechDocsSearchResultListItemExtension],
});
```

### 향후 개선 기회

Backstage 메인테이너는 현재 익스텐션 교체 기능을 개발하고 있다. 이 기능이 릴리스되면 도입 조직이 플러그인이 제공하는 익스텐션도 교체할 수 있게 되므로, 이 문서의 향후 업데이트를 기대해 주기 바란다.

`SearchPage` 익스텐션의 첫 버전은 `Search` 플러그인 메인테이너가 앞으로 필터도 익스텐션으로 바꿀 수 있는 여지를 남겨 두었다. 이 아이디어에 함께하고 싶다면 주저하지 말고 이슈를 열고 풀 리퀘스트를 보내 주기 바란다. 기여는 언제나 환영한다!
