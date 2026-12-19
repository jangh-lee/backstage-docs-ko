---
title: 국제화
description: 플러그인과 앱에 국제화를 추가하는 방법
---

:::caution[레거시 문서]

이 절은 레거시 플러그인 문서에 속한다. 새 프론트엔드 시스템 버전은 [국제화](../frontend-system/building-plugins/07-internationalization.md)를 참고한다. i18n API(`createTranslationRef`, `useTranslationRef`)는 기존 프론트엔드 시스템과 새 프론트엔드 시스템에서 똑같이 동작한다.

:::

## 개요

Backstage 코어는 플러그인과 앱의 국제화를 제공한다. 기반 라이브러리는 [`i18next`](https://www.i18next.com/)이며, 키의 타입 안전성을 위해 Backstage가 TypeScript 기능을 더했다.

## 플러그인 개발자용

플러그인을 만들 때 `createTranslationRef`로 플러그인의 모든 메시지를 정의할 수 있다. 예를 들면 다음과 같다.

```ts
import { createTranslationRef } from '@backstage/core-plugin-api/alpha';

/** @alpha */
export const myPluginTranslationRef = createTranslationRef({
  id: 'plugin.my-plugin',
  messages: {
    indexPage: {
      title: 'All your components',
      createButtonTitle: 'Create new component',
    },
    entityPage: {
      notFound: 'Entity not found',
    },
  },
});
```

그런 다음 컴포넌트에서 이 메시지를 다음과 같이 쓴다.

```tsx
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';

const { t } = useTranslationRef(myPluginTranslationRef);

return (
  <PageHeader title={t('indexPage.title')}>
    <Button onClick={handleCreateComponent}>
      {t('indexPage.createButtonTitle')}
    </Button>
  </PageHeader>
);
```

처음 정의한 사전 구조와 중첩이 점 표기법으로 바뀌는 것을 볼 수 있다. 그래서 키 이름은 `camelCase`로 짓고, 키를 구분할 때는 중첩 구조를 활용하기를 권장한다.

### `i18n` 메시지와 키 지침

`i18n` 메시지와 키 API는 유연해서 제대로 쓰기가 꽤 까다로울 수 있다. 플러그인 번역을 고려할 때 좋은 관행을 따르도록 시작에 도움이 되는 지침을 정리했다.

#### 키 이름

메시지를 정의할 때는 번역의 의미 계층을 나타내는 중첩 구조를 쓰는 것이 좋다. 이렇게 하면 구조를 더 잘 정리하고 이해할 수 있다. 예를 들면 다음과 같다.

```ts
export const myPluginTranslationRef = createTranslationRef({
  id: 'plugin.my-plugin',
  messages: {
    dashboardPage: {
      title: 'All your components',
      subtitle: 'Create new component',
      widgets: {
        weather: {
          title: 'Weather',
          description: 'Shows the weather',
        },
        calendar: {
          title: 'Calendar',
          description: 'Shows the calendar',
        },
      },
    },
    entityPage: {
      notFound: 'Entity not found',
    },
  },
});
```

텍스트 내용 자체가 아니라 콘텐츠가 놓이는 의미상의 위치를 생각한다. 관련된 번역은 공통 접두사 아래에 묶고, 중첩으로 애플리케이션 각 부분의 관계를 나타낸다. 익스텐션, 페이지 섹션, 시각적 범위와 경험 단위로 묶는 것부터 시작하면 좋다.

가능하면 번역문의 텍스트 내용을 키로 쓰지 않는다. 번역이 바뀌면 혼란이 생길 수 있기 때문이다. 대신 텍스트의 위치나 용도를 설명하는 키를 쓴다.

#### 공통 키 이름

이 목록은 시간이 지나면서 늘어날 예정이다. 아래는 가능한 한 쓰기를 권장하는 공통 키 이름과 패턴의 예다.

- `${page}.title`
- `${page}.subtitle`
- `${page}.description`

- `${page}.header.title`

#### 키 재사용

같은 키를 여러 곳에서 재사용하는 것은 권장하지 않는다. 모호함을 막고 각 키의 사용처를 최대한 분명하게 유지하기 위해서다. 대신 의미상의 섹션 아래에 묶은 중복 키를 만드는 것을 고려한다.

#### 평면 키

루트 수준에서 평면 키 구조를 피한다. 이름 충돌이 생기기 쉽고, 번역 파일을 관리하고 시간이 지나며 바꾸기 어려워지기 때문이다. 대신 공통 접두사 아래에 번역을 묶는다.

```ts
export const myPluginTranslationRef = createTranslationRef({
  id: 'plugin.my-plugin',
  messages: {
    // 나쁜 예
    title: 'My page',
    subtitle: 'My subtitle',
    // 좋은 예
    dashboardPage: {
      header: {
        title: 'All your components',
        subtitle: 'Create new component',
      },
    },
  },
});
```

#### 복수형

기반 구현으로 쓰는 `i18next` 라이브러리는 복수형을 기본으로 지원한다. [문서](https://www.i18next.com/translation-function/plurals)에 설명된 대로 이 기능을 쓸 수 있다.

복수형 콘텐츠마다 다른 키 접두사를 만들지 말고 이 기능을 쓰기를 권장한다. 예를 들면 다음과 같다.

```ts
export const myPluginTranslationRef = createTranslationRef({
  id: 'plugin.my-plugin',
  messages: {
    dashboardPage: {
      title: 'All your components',
      subtitle: 'Create new component',
      cards: {
        title_one: 'You have one card',
        title_two: 'You have two cards',
        title_other: 'You have many cards ({{count}})',
      },
    },
    entityPage: {
      notFound: 'Entity not found',
    },
  },
});
```

#### JSX 엘리먼트

번역 API는 JSX 엘리먼트를 값으로 번역 함수에 직접 넘겨 보간하는 것을 지원한다. 보간 값 중 하나라도 JSX 엘리먼트이면 번역 함수는 문자열 대신 JSX 엘리먼트를 반환한다.

예를 들어 다음과 같이 메시지를 정의할 수 있다.

```ts title="define the message"
export const myPluginTranslationRef = createTranslationRef({
  id: 'plugin.my-plugin',
  messages: {
    entityPage: {
      redirect: {
        message: 'The entity you are looking for has been moved to {{link}}.',
        link: 'new location',
      },
    },
  },
});
```

이 메시지는 컴포넌트 안에서 다음과 같이 쓴다.

```tsx title="use within a component"
const { t } = useTranslationRef(myPluginTranslationRef);

return (
  <div>
    {t('entityPage.redirect.message', {
      link: <a href="/new-location">{t('entityPage.redirect.link')}</a>,
    })}
  </div>
);
```

바깥쪽 `t` 함수의 반환 타입은 `JSX.Element`이고, 실제 값은 메시지의 각 부분으로 이루어진 React 프래그먼트다.

## 애플리케이션 개발자용

앱 개발자는 모든 플러그인의 기본 영어 메시지를 오버라이드할 수 있고, 다른 언어의 번역도 추가로 제공할 수 있다.

### 메시지 오버라이드

새 언어를 추가하지 않고 특정 메시지만 바꾸려면, 기본 영어 메시지를 오버라이드하는 번역 리소스를 만든다.

```ts
// packages/app/src/translations/catalog.ts

import { createTranslationResource } from '@backstage/frontend-plugin-api';
import { catalogTranslationRef } from '@backstage/plugin-catalog/alpha';

export const catalogTranslations = createTranslationResource({
  ref: catalogTranslationRef,
  translations: {
    en: () =>
      Promise.resolve({
        default: {
          'indexPage.title': 'Service directory',
          'indexPage.createButtonTitle': 'Register new service',
        },
      }),
  },
});
```

그다음 앱에 등록한다.

```diff
+ import { catalogTranslations } from './translations/catalog';

 const app = createApp({
+  __experimentalTranslations: {
+    resources: [catalogTranslations],
+  },
 })
```

오버라이드할 키만 넣으면 된다. 빠진 키는 플러그인의 기본값으로 대체된다.

### 언어 번역 추가

다른 언어를 지원하려면 언어마다 지연 로딩하는 메시지 파일로 번역 리소스를 만든다.

```ts
// packages/app/src/translations/userSettings.ts

import { createTranslationResource } from '@backstage/frontend-plugin-api';
import { userSettingsTranslationRef } from '@backstage/plugin-user-settings/alpha';

export const userSettingsTranslations = createTranslationResource({
  ref: userSettingsTranslationRef,
  translations: {
    zh: () => import('./userSettings-zh'),
  },
});
```

번역 메시지는 타입 안전성을 위해 `createTranslationMessages`로 정의할 수 있다.

```ts
// packages/app/src/translations/userSettings-zh.ts

import { createTranslationMessages } from '@backstage/frontend-plugin-api';
import { userSettingsTranslationRef } from '@backstage/plugin-user-settings/alpha';

const zh = createTranslationMessages({
  ref: userSettingsTranslationRef,
  full: false, // false는 일부만 번역했다는 뜻이다
  messages: {
    'languageToggle.title': '语言',
    'languageToggle.select': '选择{{language}}',
  },
});

export default zh;
```

일반 객체를 내보내는 방식도 가능하다.

```ts
// packages/app/src/translations/userSettings-zh.ts
export default {
  'languageToggle.title': '语言',
  'languageToggle.select': '选择{{language}}',
  'languageToggle.description': '切换语言',
  'themeToggle.title': '主题',
  'themeToggle.description': '切换主题',
  'themeToggle.select': '选择{{theme}}',
  'themeToggle.selectAuto': '选择自动主题',
  'themeToggle.names.auto': '自动',
  'themeToggle.names.dark': '暗黑',
  'themeToggle.names.light': '明亮',
};
```

사용할 수 있는 언어를 선언해 등록한다.

```diff
+ import { userSettingsTranslations } from './translations/userSettings';

 const app = createApp({
+  __experimentalTranslations: {
+    availableLanguages: ['en', 'zh'],
+    resources: [userSettingsTranslations],
+  },
 })
```

설정 페이지로 이동하면 언어 전환 버튼이 보인다. 언어를 바꿔 번역이 제대로 로드되는지 확인한다.

### CLI로 전체 번역 워크플로 처리하기

앱을 여러 언어로 대규모로 번역할 때, 특히 외부 번역 시스템을 쓸 때는 Backstage CLI의 `translations export`와 `translations import` 명령을 쓸 수 있다. 이 명령은 모든 플러그인 의존성에서 번역 메시지를 추출하고 연결하는 작업을 자동화한다.

#### 기본 메시지 내보내기

앱 패키지 디렉터리(예: `packages/app`)에서 다음을 실행한다.

```bash
yarn backstage-cli translations export
```

이 명령은 (전이 의존성을 포함한) 모든 프론트엔드 플러그인 의존성에서 `TranslationRef` 정의를 찾아 기본 영어 메시지를 JSON 파일로 쓴다.

```text
translations/
  manifest.json
  messages/
    catalog.en.json
    org.en.json
    scaffolder.en.json
    ...
```

각 `.en.json` 파일에는 평탄화한 메시지 키와 기본값이 들어 있다.

```json
{
  "indexPage.title": "All your components",
  "indexPage.createButtonTitle": "Create new component",
  "entityPage.notFound": "Entity not found"
}
```

#### 번역 만들기

내보낸 파일을 복사해 대상 언어로 번역한다.

```bash
cp translations/messages/catalog.en.json translations/messages/catalog.zh.json
```

그런 다음 `catalog.zh.json`을 번역한 문자열로 편집한다. 번역할 키만 넣으면 되며, 빠진 키는 런타임에 영어 기본값으로 대체된다.

#### 연결 코드 생성

번역 파일을 준비했으면 다음을 실행한다.

```bash
yarn backstage-cli translations import
```

이 명령은 모든 것을 연결하는 TypeScript 모듈을 `src/translations/resources.ts`에 생성한다.

```ts
// This file is auto-generated by backstage-cli translations import
// Do not edit manually.

import { createTranslationResource } from '@backstage/frontend-plugin-api';
import { catalogTranslationRef } from '@backstage/plugin-catalog/alpha';

export default [
  createTranslationResource({
    ref: catalogTranslationRef,
    translations: {
      zh: () => import('../../translations/messages/catalog.zh.json'),
    },
  }),
];
```

생성된 리소스를 앱에서 가져온다.

```ts
import translationResources from './translations/resources';

const app = createApp({
  __experimentalTranslations: {
    availableLanguages: ['en', 'zh'],
    resources: translationResources,
  },
});
```

#### 사용자 정의 파일 패턴

기본적으로 메시지 파일은 `messages/{id}.{lang}.json` 패턴(예: `messages/catalog.en.json`)을 쓴다. `--pattern` 옵션으로 이 패턴을 바꿀 수 있다.

```bash
yarn backstage-cli translations export --pattern '{lang}/{id}.json'
```

그러면 언어별로 묶은 디렉터리 구조가 만들어진다.

```text
translations/en/catalog.json
translations/zh/catalog.json
```

패턴은 매니페스트에 저장되므로 `import` 명령은 같은 구조를 자동으로 사용한다.

#### 외부 번역 시스템과의 연동

내보낸 JSON 파일은 대부분의 외부 번역 시스템과 호환되는 표준 키-값 쌍이다. 일반적인 워크플로는 다음과 같다.

1. `translations export`를 실행해 영어 원본 파일을 생성한다.
2. `.en.json` 파일을 번역 시스템에 업로드한다.
3. 번역된 파일을 translations 디렉터리로 다시 내려받는다.
4. `translations import`를 실행해 연결 코드를 다시 생성한다.

전체 명령 참조는 [CLI 명령 문서](../tooling/cli/module-translations.md#translations-export)를 참고한다.
