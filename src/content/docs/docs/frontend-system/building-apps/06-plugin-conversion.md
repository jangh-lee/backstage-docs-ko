---
title: 기존 시스템의 서드파티 플러그인 변환
slug: docs/frontend-system/building-apps/plugin-conversion
description: 서드파티 플러그인이 새 프론트엔드 시스템을 지원하도록 변환하는 방법을 설명하는 문서.
sidebar:
  label: 서드파티 플러그인 변환
---

새 프론트엔드 시스템을 아직 지원하지 않는 서드파티 플러그인을 앱에서 쓰고 있거나 쓰려 한다면, 대개 `@backstage/core-compat-api`의 변환 유틸리티로 플러그인을 감싸 앱에 설치할 수 있다.

:::caution
이 유틸리티는 서드파티 플러그인을 감싸기 위한 것이다. 새 프론트엔드 시스템 지원을 직접 추가할 수 있는 자체 플러그인에는 쓰지 않는다.
:::

## 레거시 플러그인 변환

`@backstage/core-compat-api` 패키지는 레거시 플러그인을 새 프론트엔드 시스템으로 변환하는 `convertLegacyPlugin` 함수를 내보낸다. 기존 플러그인 인스턴스를 넘기면 새 플러그인이 반환된다.

```ts
import { techdocsPlugin } from '@backstage/plugin-techdocs';

// 여기서는 TechDocs를 예로 들었다. TechDocs는 이미
// 새 프론트엔드 시스템을 지원하므로 이 코드를 그대로 쓰지 않는다.
const convertedTechdocsPlugin = convertLegacyPlugin(techdocsPlugin, {
  extensions: [],
});
```

`convertLegacyPlugin`을 쓸 때는 익스텐션 배열도 함께 넘겨야 한다. `convertLegacyPlugin` 함수는 기존 시스템의 여러 익스텐션 유형에 접근할 수 없고 알지도 못하기 때문이다. 대신 플러그인 인스턴스에 포함할 기존 익스텐션을 하나씩 직접 변환해야 한다.

## 레거시 익스텐션 변환

앞에서 말했듯이 플러그인 인스턴스에 포함할 기존 익스텐션은 하나씩 직접 변환해야 한다. 이를 위해 `@backstage/core-compat-api` 패키지는 `convertLegacyPageExtension`을 내보낸다. 이 함수는 최상위 페이지 익스텐션을 새 시스템으로 변환한다. 기존 익스텐션을 넘기면 새 익스텐션이 반환된다.

```ts
const convertedIndexPage = convertLegacyPageExtension(TechDocsIndexPage);
```

### 추론된 파라미터 재정의

`convertLegacyPageExtension` 같은 변환 함수는 기존 익스텐션에서 파라미터를 추론하려 한다. 특히 기존 익스텐션의 이름으로 새 익스텐션의 이름과 라우트 경로 등을 정한다. 추론한 값이 맞지 않으면 변환 함수에 파라미터를 직접 넘겨야 할 수도 있다.

```ts
const convertedIndexPage = convertLegacyPageExtension(TechDocsIndexPage, {
  name: 'index',
  path: '/docs',
});
```

### 그 밖의 익스텐션 유형

`@backstage/core-compat-api`는 내장 익스텐션 유형, 즉 페이지 익스텐션의 변환 함수만 제공한다. 카탈로그의 엔티티 콘텐츠 익스텐션과 카드 익스텐션처럼 자체 익스텐션 유형을 정의하는 플러그인이 많다. 이런 익스텐션 유형의 변환 함수는 플러그인 라이브러리가 직접 제공해야 한다. 예를 들어 `@backstage/plugin-catalog-react/alpha`는 `convertLegacyEntityContentExtension`과 `convertLegacyEntityCardExtension`을 모두 제공한다.

여러 라이브러리가 제공하는 것으로 알려진 변환 함수는 다음과 같다.

- `convertLegacyPageExtension` - `@backstage/core-compat-api`
- `convertLegacyEntityContentExtension` - `@backstage/plugin-catalog-react/alpha`
- `convertLegacyEntityCardExtension` - `@backstage/plugin-catalog-react/alpha`

## 모두 합치기

플러그인 변환기와 여러 라이브러리의 익스텐션 변환기를 함께 쓰면, 서드파티 플러그인을 더 완전하게 변환해 새 프론트엔드 시스템으로 만든 앱에 설치할 수 있다.

```ts
import {
  techdocsPlugin,
  TechDocsIndexPage,
  TechDocsReaderPage,
  EntityTechdocsContent,
} from '@backstage/plugin-techdocs';

const convertedTechdocsPlugin = convertLegacyPlugin(techdocsPlugin, {
  extensions: [
    convertLegacyPageExtension(TechDocsIndexPage, {
      name: 'index',
      path: '/docs',
    }),
    convertLegacyPageExtension(TechDocsReaderPage, {
      path: '/docs/:namespace/:kind/:name/*',
    }),
    convertLegacyEntityContentExtension(EntityTechdocsContent),
  ],
});

const app = createApp({
  features: [convertedTechdocsPlugin],
});
```
