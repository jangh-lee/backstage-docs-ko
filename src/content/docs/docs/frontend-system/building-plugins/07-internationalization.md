---
title: 국제화
slug: docs/frontend-system/building-plugins/internationalization
description: 플러그인과 앱에 국제화를 추가하는 방법
---

## 개요

Backstage 코어 기능은 플러그인과 앱에 국제화(i18n)를 제공한다. 내부 라이브러리는 [`i18next`](https://www.i18next.com/)이며, 키의 타입 안전성을 위해 Backstage의 TypeScript 기법이 일부 더해져 있다.

## 플러그인 개발자용

플러그인을 만들 때 `createTranslationRef`로 플러그인의 모든 메시지를 정의할 수 있다. 예를 들면 다음과 같다.

```ts
import { createTranslationRef } from '@backstage/frontend-plugin-api';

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

그런 다음 컴포넌트에서 이 메시지를 다음과 같이 사용한다.

```tsx
import { useTranslationRef } from '@backstage/frontend-plugin-api';

const { t } = useTranslationRef(myPluginTranslationRef);

return (
  <PageHeader title={t('indexPage.title')}>
    <Button onClick={handleCreateComponent}>
      {t('indexPage.createButtonTitle')}
    </Button>
  </PageHeader>
);
```

처음 정의한 사전 구조와 중첩이 점 표기법으로 바뀌는 것을 볼 수 있다. 그래서 키 이름에는 `camelCase`를 쓰고, 키를 구분할 때는 중첩 구조를 활용하기를 권장한다.

### `i18n` 메시지와 키 가이드라인

`i18n` 메시지와 키 API는 유연한 만큼 제대로 쓰기가 꽤 까다롭다. 플러그인 번역을 고민할 때 좋은 관행을 따를 수 있도록 시작에 도움이 되는 가이드라인을 정리했다.

#### 키 이름

메시지를 정의할 때는 번역의 의미 계층을 나타내는 중첩 구조를 사용하는 것을 권장한다. 그러면 구조를 더 잘 정리하고 이해할 수 있다. 예를 들면 다음과 같다.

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

텍스트 내용 자체보다 콘텐츠가 의미상 어디에 놓이는지를 생각한다. 관련된 번역은 공통 접두사 아래에 묶고, 애플리케이션 각 부분 사이의 관계는 중첩으로 나타낸다. 익스텐션, 페이지 구역, 시각적 범위와 경험 단위로 묶기 시작하면 좋다.

번역은 가능하면 자신의 텍스트 내용을 키로 쓰지 않는다. 번역이 바뀌면 혼란이 생길 수 있기 때문이다. 대신 텍스트의 위치나 용도를 설명하는 키를 쓴다.

#### 자주 쓰는 키 이름

이 목록은 앞으로 늘려 갈 예정이다. 아래는 가능하면 사용하기를 권장하는 자주 쓰는 키 이름과 패턴의 예다.

- `${page}.title`
- `${page}.subtitle`
- `${page}.description`

- `${page}.header.title`

#### 키 재사용

같은 키를 여러 곳에서 재사용하는 것은 권장하지 않는다. 그래야 모호함을 막고 각 키의 용도를 최대한 명확하게 유지할 수 있다. 대신 의미 단위 구역 아래에 묶인 중복 키를 만드는 것을 고려한다.

#### 평면 키

루트 수준의 평면 키 구조는 피한다. 이름 충돌이 생길 수 있고, 시간이 지나면서 번역 파일을 관리하고 바꾸기 어려워진다. 대신 번역을 공통 접두사 아래에 묶는다.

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

내부 구현으로 쓰는 `i18next` 라이브러리는 복수형을 기본 지원한다. 이 기능은 [해당 문서](https://www.i18next.com/translation-function/plurals)에 설명된 대로 사용하면 된다.

이 기능을 사용하고, 복수형 콘텐츠를 위해 서로 다른 키 접두사를 만들지 않기를 권장한다. 예를 들면 다음과 같다.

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

번역 API는 JSX 엘리먼트를 값으로 번역 함수에 바로 넘기는 방식의 보간을 지원한다. 넘긴 보간 값 중 하나라도 JSX 엘리먼트이면 번역 함수는 문자열 대신 JSX 엘리먼트를 반환한다.

예를 들어 다음과 같은 메시지를 정의했다고 하자.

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

이 메시지는 컴포넌트 안에서 다음과 같이 사용할 수 있다.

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

바깥 `t` 함수의 반환 타입은 `JSX.Element`이며, 실제 값은 메시지의 각 부분으로 이루어진 React 프래그먼트다.

## 애플리케이션 개발자용

앱 개발자는 모든 플러그인의 기본 영어 메시지를 오버라이드할 수도 있고, 다른 언어의 번역을 제공할 수도 있다.

### 메시지 오버라이드

새 언어를 추가하지 않고 특정 메시지만 바꾸려면 `@backstage/plugin-app-react`의 `TranslationBlueprint`와 `@backstage/frontend-plugin-api`의 `createTranslationMessages`로 번역 익스텐션을 만든다.

```ts
import { createTranslationMessages } from '@backstage/frontend-plugin-api';
import { TranslationBlueprint } from '@backstage/plugin-app-react';
import { catalogTranslationRef } from '@backstage/plugin-catalog/alpha';

const catalogTranslations = TranslationBlueprint.make({
  name: 'catalog-overrides',
  params: {
    resource: createTranslationMessages({
      ref: catalogTranslationRef,
      messages: {
        'indexPage.title': 'Service directory',
        'indexPage.createButtonTitle': 'Register new service',
      },
    }),
  },
});
```

익스텐션을 앱 모듈에 등록한 다음, 그 모듈을 앱의 기존 기능 목록에 추가한다.

```ts
import { createApp } from '@backstage/frontend-defaults';
import { createFrontendModule } from '@backstage/frontend-plugin-api';

const appModuleTranslations = createFrontendModule({
  pluginId: 'app',
  extensions: [catalogTranslations],
});

const app = createApp({
  features: [
    // ...기존 기능
    appModuleTranslations,
  ],
});
```

이 가이드의 예시는 간단하게 보이도록 모듈을 인라인으로 정의한다. 프론트엔드 모듈을 워크스페이스의 별도 패키지에 둘 수도 있다.

오버라이드할 키만 넣으면 된다. 빠진 키는 플러그인 기본값으로 대체된다.

### 언어 번역 추가

다른 언어를 지원하려면 언어마다 지연 로드되는 메시지 파일로 번역 리소스를 만들고, `TranslationBlueprint`로 설치한다.

```ts
import { createTranslationResource } from '@backstage/frontend-plugin-api';
import { TranslationBlueprint } from '@backstage/plugin-app-react';
import { userSettingsTranslationRef } from '@backstage/plugin-user-settings/alpha';

const userSettingsTranslations = TranslationBlueprint.make({
  name: 'user-settings-zh',
  params: {
    resource: createTranslationResource({
      ref: userSettingsTranslationRef,
      translations: {
        zh: () => import('./userSettings-zh'),
      },
    }),
  },
});
```

타입 안전성을 위해 `createTranslationMessages`로 번역 메시지를 정의할 수 있다.

```ts
// packages/app/src/translations/userSettings-zh.ts

import { createTranslationMessages } from '@backstage/frontend-plugin-api';
import { userSettingsTranslationRef } from '@backstage/plugin-user-settings/alpha';

const zh = createTranslationMessages({
  ref: userSettingsTranslationRef,
  full: false, // false는 부분 번역이라는 뜻이다
  messages: {
    'languageToggle.title': '语言',
    'languageToggle.select': '选择{{language}}',
  },
});

export default zh;
```

일반 객체로 익스포트할 수도 있다.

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

번역 익스텐션을 앱 모듈에 등록한다. 번역용 앱 모듈이 이미 있다면 대신 그 모듈의 `extensions` 배열에 추가한다.

```ts
import { createApp } from '@backstage/frontend-defaults';
import { createFrontendModule } from '@backstage/frontend-plugin-api';

const appModuleTranslations = createFrontendModule({
  pluginId: 'app',
  extensions: [userSettingsTranslations],
});

const app = createApp({
  features: [
    // ...기존 기능
    appModuleTranslations,
  ],
});
```

### 사용 가능한 언어 선언

번역 익스텐션을 설치하면 번역된 메시지를 쓸 수 있게 되지만, 설정 페이지의 언어 전환기는 지원 언어를 두 개 이상 선언해야 나타난다. `app-config.yaml`에서 `api:app/app-language` 익스텐션으로 설정한다.

```yaml
app:
  extensions:
    - api:app/app-language:
        config:
          availableLanguages:
            - en
            - zh
          defaultLanguage: en
```

`availableLanguages` 배열은 설정 페이지에 어떤 언어를 선택지로 표시할지 정한다. `defaultLanguage`는 사용자가 선택하기 전에 쓸 언어를 지정하며, 지정하지 않으면 `en`이 기본값이다. `availableLanguages`를 설정했다면 `defaultLanguage`는 그 항목 중 하나여야 한다. `defaultLanguage`를 생략한다면 `availableLanguages`에 `en`이 포함되어 있는지 확인한다. 그렇지 않으면 앱이 시작되지 않을 수 있다.

설정 페이지로 이동하면 언어 선택 드롭다운이 보여야 한다. 언어를 바꿔 번역이 제대로 로드되는지 확인한다.

### 페이지 제목 번역

페이지와 하위 페이지 블루프린트는 일반 제목 문자열이나 메시지 참조를 받는다.
번역된 제목을 쓰려면 플러그인의 기존 번역 참조에서 메시지를
선택한다.

```tsx
PageBlueprint.make({
  params: {
    path: '/my-plugin',
    title: myPluginTranslationRef('indexPage.title'),
    loader: () => import('./MyPage').then(m => <m.MyPage />),
  },
});
```

`SubPageBlueprint`도 탭과 이동 경로(breadcrumb) 레이블에 같은 형태의 제목을 받는다.
`@backstage/plugin-catalog-react/alpha`의 `EntityContentBlueprint`도
엔티티 콘텐츠 제목에 메시지 참조를 받는다.

```tsx
EntityContentBlueprint.make({
  name: 'overview',
  params: {
    path: '/overview',
    title: myPluginTranslationRef('entityPage.overview'),
    loader: () => import('./EntityOverview').then(m => <m.EntityOverview />),
  },
});
```

두 카탈로그 엔티티 페이지 레이아웃 모두 언어가 바뀌면 탭 레이블, 그룹 탭 순서,
활성 콘텐츠의 문서 제목을 갱신하며, 마운트된 콘텐츠와 폼 상태는
유지한다.

번역은 위에서 설명한 기존 `TranslationBlueprint`와 번역 리소스로
설치한다. 별도의 제목 번들이나 API는 필요 없다.
기존 문자열 제목 파라미터는 동작이 그대로 유지된다.

번역된 제목 그룹은 선택한 언어의 리소스가 준비될 때까지 첫 렌더링을
기다리며, 그동안 앱의 로딩 표시기를 보여 준다.
영어(`en`)를 선택하면 페이지, 하위 페이지, 엔티티 콘텐츠 익스텐션에 설정한
`title`이 영어 메시지를 오버라이드한다. 다른 언어는 번역 API의 일반적인 대체 규칙을
따른다. 예를 들어 스웨덴어 번역이 없으면 제목을 설정했더라도 영어 메시지로 대체된다.
이후 언어가 바뀔 때는 각 그룹의 번역 리소스가 모두 준비되면 그룹 전체가 한꺼번에
갱신된다. 그때까지는 이전에 해석된 제목이 계속 보이며 페이지 콘텐츠는
다시 마운트되지 않는다. 숨겨진 엔티티 탭과 내비게이션에서 제외된 페이지는
해당하는 보이는 제목을 지연시키지 않는다.

제목 리소스를 로드하지 못하면 이전에 해석된 제목이 계속 보인다.
해석된 제목이 없는 그룹은 대신 번역 API가 제공하는 대체 메시지를 사용한다.
실패는 보고되지만 페이지나 내비게이션이 오류 화면으로 바뀌지는
않는다. 다른 언어를 선택하면 정상 로딩이 재개된다.

엔티티 갱신으로 사용 가능한 탭이 바뀌면, 기존에 보이던 탭은 해석된 제목과
폼 상태를 유지한다. 새로 보이게 된 번역 탭은 대체 제목 그룹이 준비될 때까지
기다린다. 대기 중인 탭을 직접 열면 그 그룹이 준비될 때까지 로딩 표시기가 보인다.

TypeScript는 선택한 키를 검사하며, 대체 값이나 복수형 개수가 필요한
제목 메시지는 거부한다. 참조한 메시지 중 값이 필요한 것이 없다면
중첩 메시지도 지원한다.

### 제목 번역 사용

익스텐션은 정적 제목과 함께 `coreExtensionData.titleTranslation`을 제공할 수 있다.
여기에는 `ref`와 `key`를 담은 `TranslationRefTuple<undefined>`가 들어 있으며,
서식 값이 필요 없는 메시지를 선택한다.

React에서 번역된 제목을 렌더링하려면 참조를 `useTranslationRef`에 넘기고
선택한 키를 번역한다. 이 훅은 앱 번역 API를 사용하며, 선택한 언어의 리소스를
기다린다.

```tsx
import {
  TranslationRefTuple,
  useTranslationRef,
} from '@backstage/frontend-plugin-api';

function TranslatedTitle({ title }: { title: TranslationRefTuple<undefined> }) {
  const { t } = useTranslationRef(title.ref);
  return <>{t(title.key)}</>;
}
```

### CLI로 전체 번역 워크플로 진행

앱을 대규모로 다른 언어로 번역할 때, 특히 외부 번역 시스템과 함께 작업할 때는 Backstage CLI의 `translations export`와 `translations import` 명령을 쓸 수 있다. 이 명령은 모든 플러그인 의존성에서 번역 메시지를 추출하고 연결하는 작업을 자동화한다.

#### 기본 메시지 내보내기

앱 패키지 디렉터리(예: `packages/app`)에서 다음을 실행한다.

```bash
yarn backstage-cli translations export
```

이 명령은 모든 프론트엔드 플러그인 의존성(전이 의존성 포함)에서 `TranslationRef` 정의를 찾아, 기본 영어 메시지를 JSON 파일로 쓴다.

```text
translations/
  manifest.json
  messages/
    catalog.en.json
    org.en.json
    scaffolder.en.json
    ...
```

각 `.en.json` 파일에는 평면화된 메시지 키와 기본값이 들어 있다.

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

그런 다음 `catalog.zh.json`을 번역된 문자열로 편집한다. 번역할 키만 넣으면 된다. 빠진 키는 런타임에 영어 기본값으로 대체된다.

#### 연결 코드 생성

번역 파일을 준비했다면 다음을 실행한다.

```bash
yarn backstage-cli translations import
```

이 명령은 `src/translations/resources.ts`에 TypeScript 모듈을 생성한다. 이 모듈은 지연 로드되는 메시지 파일로 이루어진 번역 리소스 배열을 익스포트한다.

```ts
// 이 파일은 backstage-cli translations import가 자동 생성한다
// 직접 편집하지 않는다.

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

리소스마다 `TranslationBlueprint` 익스텐션을 만들고, 이 익스텐션을 `app` 플러그인용 모듈에 등록한다. 모듈 안에서 이름이 고유하도록 각 리소스의 `id`를 익스텐션 이름으로 쓴다.

```ts
import { createApp } from '@backstage/frontend-defaults';
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { TranslationBlueprint } from '@backstage/plugin-app-react';
import translationResources from './translations/resources';

const appModuleTranslations = createFrontendModule({
  pluginId: 'app',
  extensions: translationResources.map(resource =>
    TranslationBlueprint.make({
      name: resource.id,
      params: { resource },
    }),
  ),
});

const app = createApp({
  features: [
    // ...기존 기능
    appModuleTranslations,
  ],
});
```

이 등록 코드는 생성된 파일 밖에 두어야 `translations import`를 다시 실행해도 보존된다.

가져온 언어를 선택할 수 있게 하려면 [사용 가능한 언어도 선언](#사용-가능한-언어-선언)한다.

#### 사용자 정의 파일 패턴

기본적으로 메시지 파일은 `messages/{id}.{lang}.json` 패턴(예: `messages/catalog.en.json`)을 쓴다. `--pattern` 옵션으로 바꿀 수 있다.

```bash
yarn backstage-cli translations export --pattern '{lang}/{id}.json'
```

이렇게 하면 언어별로 묶인 디렉터리 구조가 만들어진다.

```text
translations/en/catalog.json
translations/zh/catalog.json
```

패턴은 매니페스트에 저장되므로 `import` 명령이 자동으로 같은 구조를 사용한다.

#### 외부 번역 시스템과 통합

내보낸 JSON 파일은 대부분의 외부 번역 시스템과 호환되는 표준 키-값 쌍이다. 일반적인 워크플로는 다음과 같다.

1. `translations export`를 실행해 원본 영어 파일을 생성한다
2. `.en.json` 파일을 번역 시스템에 업로드한다
3. 번역된 파일을 translations 디렉터리로 다시 내려받는다
4. `translations import`를 실행해 연결 코드를 다시 생성한다

전체 명령 참조는 [CLI 명령 문서](../../tooling/cli/module-translations.md#translations-export)를 참고한다.
