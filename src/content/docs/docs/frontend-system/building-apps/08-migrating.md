---
title: 앱 마이그레이션
slug: docs/frontend-system/building-apps/migrating
description: 기존 앱을 새 프론트엔드 시스템으로 마이그레이션하는 방법
sidebar:
  label: 마이그레이션 가이드
---

## 개요

이 섹션은 기존 Backstage 앱 패키지가 새 프론트엔드 시스템을 쓰도록 마이그레이션하는 방법을 설명한다. 앱 패키지는 보통 프로젝트의 `packages/app`에 있으며, Backstage 프론트엔드 애플리케이션을 하나로 엮는 역할을 한다.

> **대상 독자**
> 이 가이드는 레거시 프론트엔드 시스템에서 익스텐션 기반의 새 아키텍처로 업그레이드하려는 Backstage 앱 패키지(`packages/app`) 메인테이너를 위한 것이다.

> **사전 요구 사항:**
>
> - 앱의 현재 구조와 설정을 잘 알고 있다
> - Yarn 워크스페이스와 모노레포 설정
> - `yarn` 명령을 실행하고 의존성을 업데이트할 수 있는 권한

:::tip

AI 코딩 어시스턴트에게 이 마이그레이션을 맡기려면 `new-frontend-system-migration` 스킬을 설치한다. 이 스킬은 앱의 플러그인도 올바른 순서로 마이그레이션한다. [공개된 스킬](../../ai/skills.md)을 참고한다.

:::

## 마이그레이션

순조롭고 관리하기 쉬운 전환을 위해 **2단계 마이그레이션 절차**를 권장한다.

- **1단계: 하이브리드 설정을 위한 최소 변경**
  이 단계에서는 앱이 하이브리드 모드로 실행되도록 필요한 최소한의 변경만 한다. 그러면 호환성 헬퍼와 레거시 코드에 계속 기대면서도 새 프론트엔드 시스템을 쓰기 시작할 수 있다. 목표는 마이그레이션을 빨리 시작하는 것이다. 전체를 다시 작성하지 않고도 새 시스템의 이점을 누릴 수 있다.

- **2단계: 새 프론트엔드 시스템으로 완전히 전환**
  앱이 하이브리드 모드로 실행되면 코드베이스를 점진적으로 리팩터링해 레거시 코드와 호환성 헬퍼를 없앨 수 있다. 이 단계는 새 프론트엔드 아키텍처를 완전히 도입해 코드베이스를 깔끔하고 유지보수하기 쉽게 만들고, 새 기능을 최대한 활용하는 데 집중한다.

:::caution

하이브리드 모드에 너무 오래 머무르는 것은 권장하지 않는다. 레거시 버전과 호환성 헬퍼 지원은 앞으로 중단될 예정이므로, 코드베이스를 가능한 한 빨리 완전히 마이그레이션하도록 계획하기를 권장한다.

:::

## 체크리스트

시작하기 전에 이 체크리스트를 보고 진행 상황을 추적한다.

- [ ] 하이브리드 설정을 위한 최소 변경 완료(1단계)
- [ ] 앱이 하이브리드 모드에서 시작되고 동작함
- [ ] 레거시 코드와 헬퍼를 점진적으로 마이그레이션하고 제거(2단계)
- [ ] 대체 항목을 마이그레이션한 뒤 레거시 플러그인 라우트와 import 제거
- [ ] 앱이 새 프론트엔드 시스템만으로 실행됨

:::note

문제가 생기면 [GitHub 이슈](https://github.com/backstage/backstage/issues)를 확인하거나 [Discord](https://discord.gg/backstage-687207715902193673)에 질문한다.

:::

## 1단계: 하이브리드 설정을 위한 최소 변경

앱을 최소한으로 바꿔 하이브리드 모드에서 새 프론트엔드 시스템을 시험해 보는 데는 다섯 단계가 있다.

이 단계를 마치면 앱을 시작해 여전히 동작하는지 확인할 수 있어야 한다.

### 1) `createApp` 교체

먼저 새 `@backstage/frontend-defaults` 패키지를 추가해야 한다.

```bash
yarn --cwd packages/app add @backstage/frontend-defaults
```

다음으로 `createApp` 함수를 `@backstage/frontend-defaults`의 새 함수로 바꾼다.

```tsx title="in packages/app/src/App.tsx"
// highlight-remove-next-line
import { createApp } from '@backstage/app-defaults';
// highlight-add-next-line
import { createApp } from '@backstage/frontend-defaults';
```

이렇게 바로 바꾸면 많은 부분이 깨지는데, 이어지는 단계에서 고친다.

### 2) `createApp` 옵션 변환

레거시 `createApp` 옵션은 `bindRoutes`를 제외하고 대부분 새 프론트엔드 시스템과 호환되는 기능으로 변환할 수 있다. 변환에는 `convertLegacyAppOptions` 헬퍼를 쓴다. 이 헬퍼를 쓰면 기존 설정을 계속 쓰면서 새 아키텍처로 점진적으로 마이그레이션할 수 있다.

먼저 앱 패키지에 다음 의존성을 추가한다.

```bash
yarn --cwd packages/app add @backstage/core-compat-api
```

애플리케이션을 만드는 파일을 연다. 지금은 아마 다음과 같은 코드일 것이다.

```tsx title="in packages/app/src/App.tsx"
const app = createApp({
  apis,
  icons: {
    // 사용자 정의 아이콘 예시
    alert: AlarmIcon,
  },
  featureFlags: [
    {
      name: 'scaffolder-next-preview',
      description: 'Preview the new Scaffolder Next',
      pluginId: '',
    },
  ],
  components: {
    SignInPage: props => {
      return (
        <SignInPage
          {...props}
          providers={['guest', 'custom', ...providers]}
          title="Select a sign-in method"
          align="center"
        />
      );
    },
  },
});
```

다음과 같이 마이그레이션한다.

```tsx title="in packages/app/src/App.tsx"
import { createApp } from '@backstage/frontend-defaults';
import { convertLegacyAppOptions } from '@backstage/core-compat-api';

const convertedOptionsModule = convertLegacyAppOptions({
  /* apis, icons, plugins, components, themes, featureFlags 같은 레거시 옵션 */
  apis,
  icons: {
    // 사용자 정의 아이콘 예시
    alert: AlarmIcon,
  },
  featureFlags: [
    {
      name: 'scaffolder-next-preview',
      description: 'Preview the new Scaffolder Next',
      pluginId: '',
    },
  ],
  components: {
    SignInPage: props => {
      return (
        <SignInPage
          {...props}
          providers={['guest', 'custom', ...providers]}
          title="Select a sign-in method"
          align="center"
        />
      );
    },
  },
}});

const app = createApp({
  features: [
    // ...
    convertedOptionsModule,
  ],
});
```

### 3) `app.createRoot` 호출 수정

`app.createRoot(...)`는 이제 인자를 받지 않는다. 새 프론트엔드 시스템이 가져온 근본적인 변화다. 기존 시스템에서는 `app.createRoot(...)`에 넘기는 앱 요소 트리가 앱에 플러그인과 기능을 설치하고 설정하는 주된 방법이었다. 새 시스템에서는 이것을 익스텐션 트리로 엮인 익스텐션이 대신한다. 이제 훨씬 많은 책임이 플러그인으로 넘어갔다. 예를 들어 플러그인 페이지마다 라우트 경로를 직접 지정할 필요가 없고, 기본값을 재정의하고 싶을 때만 설정하면 된다. 새 시스템이 어떻게 동작하는지는 [아키텍처](../architecture/00-index.md) 섹션을 참고한다.

앱 요소 트리가 앱 구성의 대부분을 차지하므로 마이그레이션 작업도 대부분 여기에 들 것이다. 마이그레이션을 최대한 매끄럽게 할 수 있도록, 기존 앱 요소 트리를 새 앱에 설치할 수 있는 플러그인으로 변환하는 헬퍼를 제공한다. 이 헬퍼 덕분에 전체 앱 구조를 한 번에 마이그레이션하지 않고 플러그인 하나씩 점진적으로 마이그레이션할 수 있다.

이 헬퍼는 `convertLegacyAppRoot`이며 `@backstage/core-compat-api` 패키지에서 내보낸다. 패키지를 설치했으면 `convertLegacyAppRoot`를 가져온다. 앱이 지금 다음과 같다면

```tsx title="in packages/app/src/App.tsx"
const app = createApp({
  /* 라우트 바인딩을 제외한 모든 레거시 옵션 */
});

export default app.createRoot(
  <>
    <AlertDisplay transientTimeoutMs={2500} />
    <OAuthRequestDialog />
    <AppRouter>
      <Root>{routes}</Root>
    </AppRouter>
  </>,
);
```

다음과 같이 마이그레이션한다.

```tsx title="in packages/app/src/App.tsx"
import {
  // ...
  convertLegacyAppRoot,
} from '@backstage/core-compat-api';

const convertedRootFeatures = convertLegacyAppRoot(
  <>
    <AlertDisplay />
    <OAuthRequestDialog />
    <AppRouter>
      <Root>{routes}</Root>
    </AppRouter>
  </>,
);

const app = createApp({
  features: [
    // ...
    ...convertedRootFeatures,
  ],
});

export default app.createRoot();
```

이전에 `app.createRoot(...)`에 넘기던 요소를 모두 `convertLegacyAppRoot(...)`에 넘겼다. 그다음 `convertLegacyAppRoot`가 반환한 기능을 새 `createApp`의 `features` 옵션으로 전달한다.

### 4) 앱 렌더링 조정

다음으로 넘어가기 전에 처리할 세부 사항이 하나 더 있다. `app.createRoot()` 함수는 이제 컴포넌트가 아니라 React 요소를 반환하므로, 앱의 `index.tsx`를 다음과 같이 고쳐야 한다.

```tsx title="in packages/app/src/index.tsx"
import '@backstage/cli/asset-types';
import ReactDOM from 'react-dom/client';
// highlight-remove-next-line
import App from './App';
// highlight-add-next-line
import app from './App';

// highlight-remove-next-line
ReactDOM.createRoot(document.getElementById('root')!).render(<App />);
// highlight-add-next-line
ReactDOM.createRoot(document.getElementById('root')!).render(app);
```

### 5) 앱 테스트 파일 업데이트

`App.test.tsx` 파일도 비슷하게 고쳐야 한다.

```tsx
import { render, waitFor } from '@testing-library/react';
// highlight-remove-next-line
import App from './App';
// highlight-add-next-line
import app from './App';

describe('App', () => {
  it('should render', async () => {
    process.env = {
      NODE_ENV: 'test',
      APP_CONFIG: [
        {
          data: {
            app: { title: 'Test' },
            backend: { baseUrl: 'http://localhost:7007' },
          },
          context: 'test',
        },
      ] as any,
    };

    // highlight-remove-next-line
    const rendered = render(<App />);
    // highlight-add-next-line
    const rendered = render(app);

    await waitFor(() => {
      expect(rendered.baseElement).toBeInTheDocument();
    });
  });
});
```

## 2단계: 새 프론트엔드 시스템으로 완전히 전환

앱이 하이브리드 모드에서 시작되고 동작하면 2단계를 시작할 준비가 된 것이다. 그렇지 않다면 오류 메시지를 검토하고, [GitHub 이슈](https://github.com/backstage/backstage/issues)를 확인하거나 [커뮤니티 Discord](https://discord.gg/backstage-687207715902193673)에서 도움을 요청한다.

이 시점이면 앱 내용은 초기 마이그레이션 단계를 지났을 것이다. 이제 레거시 코드와 헬퍼를 점진적으로 제거해 새 시스템을 완전히 도입해 보자.

### 사용자 정의 방식 고르기

2단계에서는 필요를 충족하는 방식 중 가장 덜 침투적인 방식을 우선한다.
그래야 앱이 기본 프론트엔드 시스템에 더 가깝게 유지되고,
유지보수해야 할 마이그레이션 코드도 줄어든다.

| 이럴 때                                                                                  | 사용할 것                                                                                     |
| :-------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------- |
| 익스텐션이 이미 설정으로 노출하는 동작을 바꾼다.                                        | 익스텐션의 설정.                                                                              |
| 새 페이지, 앱 루트 요소, 테마, API 같은 독립 익스텐션을 추가한다.                       | 익스텐션 블루프린트와 프론트엔드 모듈.                                                        |
| 기존 익스텐션을 설정과 입력으로 지원하지 않는 방식으로 바꾼다.                          | 익스텐션 오버라이드. 오버라이드는 빠진 사용자 정의 부분에만 집중한다.                         |
| 마이그레이션하는 동안 기존 레거시 앱 코드를 유지한다.                                   | 1단계의 호환성 헬퍼. 해당 코드를 마이그레이션하면서 제거한다.                                 |

사용할 수 있는 블루프린트를 살펴보려면 관련 프론트엔드 패키지에서 `*Blueprint`
내보내기를 찾는다. 오버라이드를 추가하기 전에 익스텐션의 설정과 입력을
확인한다. 이 방식들은 흔한 사용자 정의를 위한 것이며
익스텐션 동작을 대체하지 않는다.

<a id="migrating-createapp-options"></a>

### `createApp` 옵션 마이그레이션

`createApp` 옵션 상당수가 익스텐션을 쓰는 방식으로 바뀌었다. 옵션마다 사용자 정의 익스텐션을 만드는 데 쓰는 [익스텐션 블루프린트](../architecture/23-extension-blueprints.md)가 따로 있다. 이런 독립 익스텐션을 앱에 추가하려면 `createFrontendModule`에 넘겨야 한다. 이 함수가 익스텐션을 앱에 설치할 수 있는 *기능*으로 묶는다. 자세한 내용은 [프론트엔드 모듈](../architecture/25-extension-overrides.md#creating-a-frontend-module) 섹션을 참고한다.

예를 들어 앱에 추가하려는 `lightTheme` 익스텐션이 있다고 하면 다음과 같이 한다.

먼저 `@backstage/frontend-plugin-api` 패키지를 추가한다.

```bash
yarn --cwd packages/app add @backstage/frontend-plugin-api
```

그런 다음 이렇게 쓴다.

```ts
import { createFrontendModule } from '@backstage/frontend-plugin-api';

const app = createApp({
  features: [
    // ...
    // highlight-add-start
    createFrontendModule({
      pluginId: 'app',
      extensions: [lightTheme],
    }),
    // highlight-add-end
  ],
});
```

이 마이그레이션 과정에서 만들어야 하는 다른 익스텐션도 `extensions` 배열에 함께 추가하면 된다.

#### `apis`

[유틸리티 API](../utility-apis/01-index.md) 팩토리는 이제 익스텐션으로 설치한다. 기존 팩토리를 `ApiBlueprint`에 넘겨 앱에 설치한다. 자세한 내용은 [유틸리티 API 설정](../utility-apis/04-configuring.md) 섹션을 참고한다.

예를 들어 다음 `apis` 설정은

```ts
const app = createApp({
  apis: [
    createApiFactory({
      api: scmIntegrationsApiRef,
      deps: { configApi: configApiRef },
      factory: ({ configApi }) => ScmIntegrationsApi.fromConfig(configApi),
    }),
  ],
});
```

다음 익스텐션으로 변환할 수 있다.

```ts
import { ApiBlueprint } from '@backstage/frontend-plugin-api';

const scmIntegrationsApi = ApiBlueprint.make({
  name: 'scm-integrations',
  params: defineParams =>
    defineParams({
      api: scmIntegrationsApiRef,
      deps: { configApi: configApiRef },
      factory: ({ configApi }) => ScmIntegrationsApi.fromConfig(configApi),
    }),
});
```

그런 다음 [`createApp` 옵션 마이그레이션](#migrating-createapp-options) 섹션에서 `lightTheme`을 추가한 것처럼 `scmIntegrationsApi`를 `extension`으로 추가한다.

#### `plugins`

플러그인은 이제 `features` 옵션으로 넘긴다.

예를 들어 다음 `plugins` 설정은

```tsx
import { homePlugin } from '@backstage/plugin-home';

createApp({
  // ...
  plugins: [homePlugin],
  // ...
});
```

다음 `features` 설정으로 변환할 수 있다.

```tsx
// 이제 플러그인은 alpha 하위 경로에서 기본 내보내기로 제공된다
import homePlugin from '@backstage/plugin-home/alpha';

createApp({
  // ...
  features: [homePlugin],
  // ...
});
```

[기능 디스커버리](../architecture/10-app.md#feature-discovery)를 켜면 패키지를 설치한 뒤 플러그인을 직접 가져올 필요조차 없다.

```yaml title="in app-config.yaml"
app:
  # 플러그인과 오버라이드 기능 디스커버리 켜기
  packages: all # ✨
```

#### 자동 디스커버리와 명시적 import

기능 디스커버리를 켜도 앱에서 플러그인을 명시적으로 가져와 `createApp`에
넘길 수 있다. 같은 플러그인이 자동으로 발견되면서 동시에 수동으로 import되면,
앱은 플러그인 ID 기준으로 중복을 제거하며 **수동 import가 우선한다**.
즉 명시적 import가 자동으로 발견된 버전을
재정의한다.

이 점은 마이그레이션 중에 중요하다. 일부 코어 플러그인은 여전히 레거시 플러그인을
패키지의 기본 내보내기로 노출하고, 새 프론트엔드 시스템 플러그인은
`/alpha` 하위 경로(예: `@backstage/plugin-home/alpha`)에서만 제공하기 때문이다.
기능 디스커버리는 기본 내보내기만 가져오므로, 이런 플러그인은 `/alpha` 버전을
직접 import해야 한다.
그렇게 하면 자동으로 발견된 레거시 버전은 무시된다.

플러그인이 이미 패키지 루트(non-alpha import 경로라고도 한다)에서
새 시스템 버전을 내보낸다면,
자동 디스커버리가 수동 import 없이 설치하므로
앱 코드에서 import를 지워도 된다.

### 레거시 라우트 제거

플러그인 페이지를 새 프론트엔드 시스템으로 마이그레이션한 뒤에는 새 익스텐션이
설치되어 제대로 동작하는지 확인한다. 그런 다음 앱에서 해당 플러그인의 레거시 라우트,
페이지 import, 관련 라우트 연결을 제거할 수 있다.

라우트 참조나 외부 라우트 바인딩을 제거하기 전에, 다른 플러그인이나 앱 컴포넌트가
여전히 쓰고 있지 않은지 확인한다.

#### `featureFlags`

기능 플래그는 `createApp`에 넘기지 말고 플러그인이나 프론트엔드 모듈에
선언한다.

예를 들어 다음 앱 기능 플래그 설정은

```tsx
createApp({
  // ...
  featureFlags: [
    {
      pluginId: '',
      name: 'tech-radar',
      description: 'Enables the tech radar plugin',
    },
  ],
  // ...
});
```

다음 플러그인 설정으로 변환할 수 있다.

```tsx
import { createFrontendPlugin } from '@backstage/frontend-plugin-api';

createFrontendPlugin({
  pluginId: 'tech-radar',
  // ...
  featureFlags: [{ name: 'tech-radar' }],
  // ...
});
```

이것을 `createApp` 옵션의 `features` 배열에 추가한다.

#### `components`

많은 앱 컴포넌트가 이제 `createComponentExtension`을 써서 익스텐션으로 설치된다. 자세한 내용은 [앱 컴포넌트 설정](./01-index.md#configure-your-app) 섹션을 참고한다.

`Router` 컴포넌트는 대체 수단이 없으며, `convertLegacyAppOptions`에 넘기면
예외가 발생한다. 앱이 브라우저 히스토리를 직접 관리하고 `AppHistoryApi`로
노출하므로, 자체 라우터를 설치하는 루트 컴포넌트는 앱이 관찰할 수 없는
두 번째 히스토리를 만들게 된다. 기존 `Router`를 어떻게 할지는
그 라우터가 실제로 하던 일에 따라 다르다.

- `BrowserRouter`만 렌더링했다면 지운다. 이제 앱이 히스토리를 제공한다.
- 라우터를 전역 프로바이더로 감쌌다면 그 프로바이더를
  `@backstage/plugin-app-react`의 `AppRootWrapperBlueprint`로 옮긴다.
- 다른 라우터 라이브러리를 설치했다면, 그 라이브러리가 필요한 페이지마다 지연 로딩되는
  컴포넌트 안에서 해당 라이브러리의 페이지 라우터를 렌더링한다. 어댑터를 선언하지 않은
  페이지나 하위 페이지는 호환성을 위해 암묵적인 React Router v6 매치를 유지한다.
  [페이지 라우터 고르기](../building-plugins/10-page-routers.md)를 참고한다.

`convertLegacyAppRoot`가 변환한 페이지에는 이미 React Router
v6 어댑터가 있다. 변환기가 수집한 라우트마다 어댑터를 선언하므로, 레거시
페이지는 작성자가 아무것도 바꾸지 않아도 계속 동작한다. 직접 마이그레이션하는
페이지는 명시적 어댑터를 선언해 암묵적 호환성에서 벗어날 수 있다. 어댑터는 페이지에 둔다.
엔티티 콘텐츠 익스텐션이나 카드 익스텐션은 어댑터를 선언하지 않는다. 그 콘텐츠는
이미 페이지가 선언한 어댑터 안에서 렌더링되기 때문이다.

프로바이더를 앱 루트 래퍼로 옮기면 다음과 같다.

```tsx
import { AppRootWrapperBlueprint } from '@backstage/plugin-app-react';

const queryClientWrapper = AppRootWrapperBlueprint.make({
  name: 'query-client',
  params: {
    component: ({ children }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  },
});
```

테스트에서는 루트의 `MemoryRouter`를 `@backstage/frontend-test-utils`의
`renderInTestApp`이나 `renderTestApp`으로 바꾸고, 렌더링 결과의
`apis.get(coreApis.appHistory)`로 이동한다. 기존 프론트엔드 시스템은 여전히
`components.Router`를 받으므로, 두 시스템 모두에서 실행되어야 하는 플러그인은
자체 React Router 사용 방식을 바꿀 필요가 없다.

해시 기반 배포, 임베디드 뷰, 내비게이션을 직접 관리하는 호스트 애플리케이션의 경우에는
`ApiBlueprint` 팩토리로 `coreApis.appHistory`에 대한 자체
`AppHistoryApi` 구현을 등록한다. 그러면 앱은 기본 브라우저 히스토리를 만들지 않고
그 구현을 쓴다. 모든 어댑터는 같은 히스토리를 관찰해야 한다. 별도의
브라우저 히스토리를 관리하는 라우터를 함께 마운트하지 않는다.

히스토리 팩토리는 앱 초기화 중에 사용할 수 있어야 한다. 그 익스텐션이나
그 익스텐션으로 이어지는 연결 경로에 `if` 조건(predicate)을 두지 않는다.
조건 컨텍스트는 앱 히스토리를 고른 뒤에 평가되기 때문이다. 이런
팩토리는 오류와 함께 거부된다.

사용자 정의 히스토리는 위치, 내비게이션, href 해석을 제공한다. 공개
`AppHistorySnapshot`에는 선택적으로 `entry`, `index`, `length` 메타데이터가 들어간다. 이 세부 정보에
의존하는 라우터 기능은 사용자 정의 히스토리에서 일부만 동작할 수 있다.
어댑터 문서를 참고한다. 테스트에서는 `renderInTestApp`과 `renderTestApp`이
제공하는 메모리 히스토리를 쓸 수 있다.

로그인 페이지는 이제 `SignInPageBlueprint`로 만든 익스텐션으로 설치한다.

예를 들어 다음 로그인 페이지 설정은

```tsx
const app = createApp({
  components: {
    SignInPage: props => (
      <SignInPage
        {...props}
        provider={{
          id: 'github-auth-provider',
          title: 'GitHub',
          message: 'Sign in using GitHub',
          apiRef: githubAuthApiRef,
        }}
      />
    ),
  },
});
```

다음 익스텐션으로 변환할 수 있다.

```tsx
import { SignInPageBlueprint } from '@backstage/plugin-app-react';

const signInPage = SignInPageBlueprint.make({
  params: {
    loader: async () => props =>
      (
        <SignInPage
          {...props}
          provider={{
            id: 'github-auth-provider',
            title: 'GitHub',
            message: 'Sign in using GitHub',
            apiRef: githubAuthApiRef,
          }}
        />
      ),
  },
});
```

그런 다음 [`createApp` 옵션 마이그레이션](#migrating-createapp-options) 섹션에서 `lightTheme`을 추가한 것처럼 `signInPage`를 `extension`으로 추가한다.

#### `themes`

테마는 이제 `ThemeBlueprint`로 만든 익스텐션으로 설치한다.

예를 들어 다음 테마 설정은

```tsx
const app = createApp({
  themes: [
    {
      id: 'custom-light',
      title: 'Light',
      variant: 'light',
      Provider: ({ children }) => (
        <UnifiedThemeProvider theme={customLightTheme}>
          {children}
        </UnifiedThemeProvider>
      ),
    },
  ],
});
```

다음 익스텐션으로 변환할 수 있다.

```tsx
import { ThemeBlueprint } from '@backstage/plugin-app-react';

const customLightThemeExtension = ThemeBlueprint.make({
  name: 'custom-light',
  params: {
    theme: {
      id: 'custom-light',
      title: 'Light Theme',
      variant: 'light',
      icon: <LightIcon />,
      Provider: ({ children }) => (
        <UnifiedThemeProvider theme={customLightTheme} children={children} />
      ),
    },
  },
});
```

그런 다음 [`createApp` 옵션 마이그레이션](#migrating-createapp-options) 섹션에서 `lightTheme`을 추가한 것처럼 `customLightThemeExtension`을 `extension`으로 추가한다.

#### `configLoader`

설정 로더 API가 조금 바뀌었다. 이제 `AppConfig` 객체 배열의 프로미스를 반환하는 대신 `ConfigApi`를 직접 반환해야 한다.

```ts
import { ConfigReader } from '@backstage/core-app-api';

const app = createApp({
  async configLoader() {
    const appConfigs = await loadAppConfigs();
    // highlight-remove-next-line
    return appConfigs;
    // highlight-add-next-line
    return { config: ConfigReader.fromConfigs(appConfigs) };
  },
});
```

#### `icons`

아이콘은 이제 익스텐션으로 설치한다. `IconBundleBlueprint`로 새 인스턴스를 만들어 앱에 추가한다. 컴포넌트가 아니라 아이콘 요소를 넘기고, Material UI 아이콘에는 `fontSize="inherit"`를 지정한다.

```tsx
import { IconBundleBlueprint } from '@backstage/plugin-app-react';

const exampleIconBundle = IconBundleBlueprint.make({
  name: 'example-bundle',
  params: {
    icons: {
      user: <MyOwnUserIcon fontSize="inherit" />,
    },
  },
});

const app = createApp({
  features: [
    createFrontendModule({
      pluginId: 'app',
      extensions: [exampleIconBundle],
    }),
  ],
});
```

#### `bindRoutes`

라우트 바인딩은 여전히 이 옵션으로 할 수 있지만, 이제 정적 설정으로도 라우트를 바인딩할 수 있다. 자세한 내용은 [라우트 바인딩](../architecture/36-routes.md#binding-external-route-references) 섹션을 참고한다.

#### `__experimentalTranslations`

번역은 이제 `TranslationBlueprint`로 만든 익스텐션으로 설치한다.

예를 들어 다음 번역 설정은

```tsx
import { catalogTranslationRef } from '@backstage/plugin-catalog/alpha';
createApp({
  // ...
  __experimentalTranslations: {
    resources: [
      createTranslationMessages({
        ref: catalogTranslationRef,
        catalog_page_create_button_title: 'Create Software',
      }),
    ],
  },
  // ...
});
```

다음 익스텐션으로 변환할 수 있다.

```tsx
import { catalogTranslationRef } from '@backstage/plugin-catalog/alpha';
import { createTranslationMessages } from '@backstage/frontend-plugin-api';
import { TranslationBlueprint } from '@backstage/plugin-app-react';

const catalogTranslations = TranslationBlueprint.make({
  name: 'catalog-overrides',
  params: {
    resource: createTranslationMessages({
      ref: catalogTranslationRef,
      catalog_page_create_button_title: 'Create Software',
    }),
  },
});
```

그런 다음 [`createApp` 옵션 마이그레이션](#migrating-createapp-options) 섹션에서 `lightTheme`을 추가한 것처럼 `catalogTranslations`를 `extension`으로 추가한다.

### `createRoot` 컴포넌트 마이그레이션

이 작업은 `convertLegacyAppRoot`가 설정해 둔 익스텐션 오버라이드를 상당수 제거하고, 앱의 껍데기를 새 시스템으로 전환한다. 여기에는 앱의 루트 레이아웃과 요소, 라우터, 사이드바가 포함된다. 앱 모양이 전과 달라질 가능성이 높으며, 이를 마이그레이션하는 방법은 아래의 [사이드바](#app-root-sidebar), [앱 루트 요소](#app-root-elements), [앱 루트 래퍼](#app-root-wrappers) 섹션을 참고해야 한다.

이 단계를 마치면 남은 일은 앱의 모든 [라우트](#app-root-routes)와 [엔티티 페이지](#catalog-entity-page)를 마이그레이션하는 것이다. 새 시스템을 아직 지원하지 않는 플러그인도 포함된다. 자체 내부 플러그인을 마이그레이션하는 방법은 [플러그인 마이그레이션 가이드](../building-plugins/05-migrating.md)를 참고한다. 외부 플러그인은 플러그인마다 마이그레이션 상태를 확인하고, 필요하면 작업에 기여해야 한다.

이 마이그레이션을 모두 마치면 비어 있는 `convertLegacyAppRoot(...)` 호출만 남는다. 이 호출을 제거하면 앱이 새 시스템으로 완전히 마이그레이션된다! 🎉

<a id="app-root-elements"></a>

#### 앱 루트 요소

앱 루트 요소는 현재 `Root` 컴포넌트와 나란히 렌더링되는 React 요소다. 예를 들어 다음 코드에서 `AlertDisplay`, `OAuthRequestDialog`, `VisitListener`가 모두 앱 루트 요소다.

```tsx title="in packages/app/src/App.tsx"
const convertedRootFeatures = convertLegacyAppRoot(
  <>
    {/* highlight-next-line */}
    <AlertDisplay transientTimeoutMs={2500} />
    {/* highlight-next-line */}
    <OAuthRequestDialog />
    <AppRouter>
      {/* highlight-next-line */}
      <VisitListener />
      <Root>{routes}</Root>
    </AppRouter>
  </>,
);
```

`AlertDisplay`와 `OAuthRequestDialog`는 이미 내장 익스텐션으로 제공되고 `VisitListener`도 그렇게 될 예정이므로, 주변 요소를 모두 지우고 `routes`만 남기면 된다.

```tsx title="in packages/app/src/App.tsx"
const convertedRootFeatures = convertLegacyAppRoot(routes);
```

하지만 자체 사용자 정의 루트 요소가 있다면 앱에 설치하는 익스텐션으로 마이그레이션해야 한다. `@backstage/frontend-plugin-api`의 `AppRootElementBlueprint`(예: `AppRootElementBlueprint.make({ ... })`)로 익스텐션을 만들어 앱에 설치한다.

요소가 전에 `AppRouter`의 자식으로 렌더링되었는지는 상관없다. 새 앱 루트 요소는 모두 앱 라우터의 자식으로 렌더링된다.

<a id="app-root-wrappers"></a>

#### 앱 루트 래퍼

앱 루트 래퍼는 현재 `Root` 요소의 부모로 렌더링되는 React 요소다. 예를 들어 다음 코드에서 `CustomAppBarrier`가 앱 루트 래퍼다.

```tsx
const convertedRootFeatures = convertLegacyAppRoot(
  <>
    <AlertDisplay transientTimeoutMs={2500} />
    <OAuthRequestDialog />
    <AppRouter>
      {/* highlight-next-line */}
      <CustomAppBarrier>
        <Root>{routes}</Root>
        {/* highlight-next-line */}
      </CustomAppBarrier>
    </AppRouter>
  </>,
);
```

앱 루트 래퍼는 모두 `@backstage/plugin-app-react`의 `AppRootWrapperBlueprint`로 만든 익스텐션으로 마이그레이션해야 한다. 래퍼가 여러 개라면 서로 완전히 독립적이어야 한다. 즉 React 트리에 나타나는 순서가 중요하지 않아야 한다. 그렇지 않다면 래퍼 하나로 묶어야 한다.

다음은 `CustomAppBarrier`를 익스텐션으로 변환하는 예시다.

```tsx
createApp({
  // ...
  features: [
    createFrontendModule({
      pluginId: 'app',
      extensions: [
        AppRootWrapperBlueprint.make({
          name: 'custom-app-barrier',
          params: {
            Component: CustomAppBarrier,
          },
        }),
      ],
    }),
  ],
  // ...
});
```

<a id="app-root-sidebar"></a>

#### 앱 루트 사이드바

새 앱에는 `src/modules/nav/Sidebar.tsx`에서 `NavContentBlueprint`로 만든 내장 사이드바 익스텐션이 있다. 이 블루프린트의 기본 사이드바 구현은 일부 항목을 여러 그룹에 명시적으로 렌더링한 다음 나머지 항목을 렌더링한다. 내비게이션 항목은 `app/routes` 아래에 등록된 페이지 익스텐션에서 자동으로 발견되며, 메타데이터는 페이지 설정이나 플러그인 기본값에서 가져온다.

기존 사이드바를 마이그레이션하려면 `app/nav` 익스텐션의 오버라이드를 만든다. 표준 구성대로 `src/modules/nav/` 폴더를 두고, 그 안에 `module` 형태로 `app`에 설치할 수 있는 익스텐션을 넣으면 된다.

```tsx title="in packages/app/src/modules/nav/index.ts"
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { SidebarContent } from './Sidebar';

export const navModule = createFrontendModule({
  pluginId: 'app',
  extensions: [SidebarContent],
});
```

그런 다음 `SidebarContent` 익스텐션의 실제 구현에서 다음과 같이 `Sidebar` 컴포넌트 전체를 구현할 수 있다.

컴포넌트는 특정 항목을 원하는 위치에 배치할 수 있는 `take(id)`, `rest()` 메서드가 있는 `navItems` prop을 받는다. 권장 방식은 `navItems.withComponent(...)`로 내비게이션 항목마다 렌더링할 컴포넌트를 정의한 다음, 반환된 `take(id)`와 `rest()` 메서드로 미리 렌더링된 요소를 바로 받는 것이다. 렌더러에서 가져간 항목은 주 목록에서도 빠진다. `rest()`로 렌더링하면 키가 자동으로 지정된다.

```tsx title="in packages/app/src/modules/nav/Sidebar.tsx"
import { NavContentBlueprint } from '@backstage/plugin-app-react';

export const SidebarContent = NavContentBlueprint.make({
  params: {
    component: ({ navItems }) => {
      const nav = navItems.withComponent(item => (
        <SidebarItem icon={() => item.icon} to={item.href} text={item.title} />
      ));

      return (
        <Sidebar>
          <SidebarLogo />
          <SidebarGroup label="Search" icon={<SearchIcon />} to="/search">
            <SidebarSearchModal />
          </SidebarGroup>
          <SidebarDivider />
          <SidebarGroup label="Menu" icon={<MenuIcon />}>
            {nav.take('page:catalog')}
            {nav.take('page:scaffolder')}
            <SidebarDivider />
            <SidebarScrollWrapper>
              {nav.rest({ sortBy: 'title' })}
            </SidebarScrollWrapper>
          </SidebarGroup>
        </Sidebar>
      );
    },
  },
});
```

사용자 정의 사이드바가 제거된 평면 `items` prop을 쓴다면 `navItems.rest()`로 남은 항목을 가져온다. `item.to`는 `item.href`로, `item.text`는 `item.title`로 바꾼다. `item.icon` 값은 컴포넌트 타입이 아니라 React 요소이므로, 위 예시처럼 `<SidebarItem {...item} />`를 `<SidebarItem icon={() => item.icon} to={item.href} text={item.title} />`로 바꾼다.

목록을 자동으로 채우고 싶지 않다면 해당 `SidebarGroup` 렌더링을 지운다.

플러그인용 고정 아이콘을 추가로 렌더링하면(예: 전용 그룹의 검색) 해당 페이지가 `nav.rest()`에도 들어가므로 항목이 중복될 수 있다. 남은 목록에서 항목을 빼려면 `nav.rest()`를 호출하기 전에 `nav.take('page:search')`를 호출한다. 반환값은 버려도 된다. 가져간 항목은 `rest()`에 나타나지 않는다.

페이지 자체를 비활성화하지 않고 사이드바에서만 숨기려면 사용자 정의 사이드바 구현에서 `nav.rest()`를 호출하기 전에 `nav.take('page:...')`를 쓴다. 페이지를 완전히 비활성화하려면 설정에서 `page:<plugin-id>: false`로 해당 익스텐션을 비활성화한다.

<a id="app-root-routes"></a>

#### 앱 루트 라우트

최상위 라우트는 `AppRouter` 컴포넌트 바로 아래 `<FlatRoutes>` 요소 안에 있는 라우트다. 작은 앱이라면 다음과 같을 것이다.

```tsx title="in packages/app/src/App.tsx"
const routes = (
  <FlatRoutes>
    <Route path="/catalog" element={<CatalogIndexPage />} />
    <Route
      path="/catalog/:namespace/:kind/:name"
      element={<CatalogEntityPage />}
    >
      {entityPage}
    </Route>
    <Route path="/create" element={<ScaffolderPage />} />
    <Route
      path="/tech-radar"
      element={<TechRadarPage width={1500} height={800} />}
    />
  </FlatRoutes>
);
```

이 라우트를 모두 새 시스템으로 마이그레이션해야 한다. 원하는 만큼 점진적으로 해도 되지만, 제약이 하나 있다. **한 플러그인의 라우트는 모두 한 번에 마이그레이션해야 한다**. 레거시 라우트에서 발견된 플러그인이 앱에 설치된 플러그인을 재정의하기 때문이다. 예를 들어 플러그인이 정의한 라우트 두 개 중 하나만 마이그레이션하면, 남은 라우트가 같은 ID의 플러그인을 계속 재정의해 플러그인이 일부만 남고 아마 깨진 상태가 된다.

라우트를 마이그레이션하려면 라우트 목록에서 지우고 대신 새 버전의 플러그인을 앱에 설치한다. 그 전에 플러그인이 새 시스템을 지원하는지 확인해야 한다. 예시로 스캐폴더 라우트를 지워 보자.

```tsx title="in packages/app/src/App.tsx"
const routes = (
  <FlatRoutes>
    <Route path="/catalog" element={<CatalogIndexPage />} />
    <Route
      path="/catalog/:namespace/:kind/:name"
      element={<CatalogEntityPage />}
    >
      {entityPage}
    </Route>
    {/* highlight-remove-next-line */}
    <Route path="/create" element={<ScaffolderPage />} />
    <Route
      path="/tech-radar"
      element={<TechRadarPage width={1500} height={800} />}
    />
  </FlatRoutes>
);
```

[앱 기능 디스커버리](../architecture/10-app.md#feature-discovery)를 쓰고 있다면 설치 단계는 간단하다. 이미 끝났다! 새 버전의 스캐폴더 플러그인은 이미 발견되어 앱에 있었고, 레거시 라우트에서 만든 플러그인의 우선순위가 더 높아 비활성화되어 있었을 뿐이다. 기능 디스커버리를 쓰지 않는다면 `createApp`의 `features` 옵션으로 새 스캐폴더 플러그인을 직접 설치해야 한다.

모든 레거시 라우트를 마이그레이션할 때까지 이 과정을 반복한다. `Route`의 자식으로 추가 익스텐션이 설치된 플러그인은 플러그인 README에서 더 자세한 안내를 참고한다. 엔티티 페이지는 [별도 섹션](#catalog-entity-page)을 참고한다.

##### `<Redirect>` 라우트 마이그레이션

기존 라우트에 사용자를 한 경로에서 다른 경로로 보내는 `<Redirect>` 요소가 있다면, `app/routes` 익스텐션의 내장 리다이렉트 설정으로 바꿀 수 있다.

```yaml title="app-config.yaml"
app:
  extensions:
    - app/routes:
        config:
          redirects:
            - from: /old-path
              to: /new-path
```

자세한 내용은 [`app/routes` 내장 익스텐션 문서](./03-built-in-extensions.md#configuring-redirects)를 참고한다.

### 코어, 내부, 서드파티 플러그인 마이그레이션

카탈로그 플러그인의 엔티티 페이지 같은 일부 코어 플러그인은 복잡해서 더 점진적인 접근이 필요한 경우가 많다. 그래서 이런 플러그인에는 단계별 마이그레이션 가이드를 따로 제공한다.

내부 플러그인을 마이그레이션하는 방법은 [플러그인 마이그레이션 가이드](../building-plugins/05-migrating.md)를 참고한다. 외부 플러그인은 마이그레이션 상태를 확인하고 필요하면 기여한다.

<a id="catalog-entity-page"></a>

#### 카탈로그 엔티티 페이지

엔티티 페이지의 껍데기는 콘텐츠와 따로 마이그레이션할 수 있다. 새 프론트엔드 시스템(NFS)의
카탈로그 페이지로 시작해 기존 콘텐츠를 익스텐션으로 변환하고,
그 기여 항목을 점진적으로 교체한다.

이 방식은 네이티브 엔티티 레이아웃으로 바로 전환한다.
[기능 플래그 방식](#feature-flagged-catalog-entity-page-migration)은
설정이 더 필요하지만, 플러그인 기여 항목을 마이그레이션하고 새 구성을 검증하는 동안
레거시 레이아웃을 계속 쓸 수 있다.

##### 기존 엔티티 페이지 변환

보통 `packages/app/src/components/catalog/EntityPage.tsx`에 정의된 기존
`entityPage` JSX 트리를 그대로 두고,
`convertLegacyAppRoot`에 명시적으로 넘긴다.

```tsx
import { convertLegacyAppRoot } from '@backstage/core-compat-api';

// highlight-remove-next-line
const legacyFeatures = convertLegacyAppRoot(routes);
// highlight-add-next-line
const legacyFeatures = convertLegacyAppRoot(routes, { entityPage });
```

이 옵션을 명시하면 레거시 카탈로그 라우트를 제거한 뒤에도 변환이 엔티티 콘텐츠를
찾을 수 있다.

변환은 JSX 자식을 훑으며 `EntityLayout.Route`와 `EntitySwitch` 케이스를
인식한다. 개요 라우트(`path="/"`)는 각각 라우트 본문 전체를 담은
`content` 유형의 `EntityCardBlueprint` 익스텐션 하나가 된다. 다른 라우트는
경로와 제목을 가진 `EntityContentBlueprint` 익스텐션이 된다. 동기 라우트 조건과
스위치 조건은 첫 번째 매치 스위치 동작을 포함해 유지된다. 비동기 스위치 조건은 지원하지 않는다.

넘기는 JSX에서 이런 구조가 드러나 있어야 한다. 변환은 임의의 React 컴포넌트가
출력하는 내용을 살펴보지 않고, 중첩된 개요 컴포넌트를 별도 카드로 나누지 않으며,
레거시 레이아웃 사용자 정의를 모두 재현하지도 않는다.

카탈로그 플러그인은 페이지 껍데기와 About 같은 내장 카드를 모두 제공한다.
네이티브 플러그인을 선택하려면 레거시 라우트를 제거한다. 네이티브 카드를 켤 때는
중복을 피하기 위해 해당 레거시 JSX도 제거한다. 아직 네이티브 대체 항목이 없는
콘텐츠는 변환을 유지한다.

레거시 카탈로그 라우트 두 개(`/catalog`와
`/catalog/:namespace/:kind/:name`)를 `FlatRoutes`에서 모두 제거하고 다른 라우트는 남긴다.
변환된 기능보다 앞에 네이티브 카탈로그 플러그인을 설치한다.

```tsx title="packages/app/src/App.tsx"
import { Route } from 'react-router-dom';
import { FlatRoutes } from '@backstage/core-app-api';
import { convertLegacyAppRoot } from '@backstage/core-compat-api';
import { createApp } from '@backstage/frontend-defaults';
// highlight-remove-next-line
import { CatalogEntityPage, CatalogIndexPage } from '@backstage/plugin-catalog';
// highlight-add-next-line
import catalogPlugin from '@backstage/plugin-catalog/alpha';
import { entityPage } from './components/catalog/EntityPage';

const routes = (
  <FlatRoutes>
    {/* highlight-remove-start */}
    <Route path="/catalog" element={<CatalogIndexPage />} />
    <Route
      path="/catalog/:namespace/:kind/:name"
      element={<CatalogEntityPage />}
    >
      {entityPage}
    </Route>
    {/* highlight-remove-end */}
    {/* 다른 레거시 라우트는 여기에 둔다. */}
  </FlatRoutes>
);
const legacyFeatures = convertLegacyAppRoot(routes, { entityPage });

const app = createApp({
  features: [
    // highlight-add-next-line
    catalogPlugin,
    // convertedOptionsModule을 쓴다면 여기에 둔다.
    ...legacyFeatures,
  ],
  // 기존 bindRoutes를 쓴다면 여기에 둔다.
});

export default app.createRoot();
```

같은 플러그인 인스턴스를 반복해서 참조하면 먼저 그 중복이 제거된다. 남은 플러그인 중
ID가 같은 것끼리는 마지막 플러그인이 우선한다. 레거시 카탈로그 라우트를 남겨 두면
변환된 `catalog` 플러그인이 네이티브 플러그인을 재정의하게 된다.
[기능 디스커버리](../architecture/10-app.md#feature-discovery)를 쓰면 발견된
기능이 명시적 기능보다 앞에 온다. 그 밖에 카탈로그 플러그인을 명시적으로
등록한 곳이 있다면 모두 제거한다.

사용자 정의 카탈로그 인덱스가 있다면 같은 위치에서 `catalogPlugin.withOverrides(...)`를 쓰고,
`page:catalog`를 재정의해 인덱스 컴포넌트를 불러오게 한다.

변환된 기여 항목은 네이티브 카탈로그 플러그인과 별도로 NFS 익스텐션 입력에
연결된다. 네이티브 카드와 탭이 있으면 그것을 우선하고,
해당 레거시 JSX는 제거한다. 예를 들어 카탈로그 플러그인이 About 카드를
제공하므로 기존 개요에서 About 카드를 제거한다.

```tsx
<EntityLayout.Route path="/" title="Overview">
  <>
    {/* highlight-remove-next-line */}
    <EntityAboutCard />
    <OtherExistingContent />
  </>
</EntityLayout.Route>
```

네이티브 대체 항목이 나올 때까지 남은 콘텐츠는 변환해서 쓴다. 변환된 개요 본문과
네이티브 카드를 모두 받을 수 있도록 네이티브 개요 콘텐츠 익스텐션은 켜 둔다.
레거시 쪽을 일부러 유지하는 경우(예: 사용자 정의를 보존하려는 경우)에만
네이티브 익스텐션을 비활성화한다.

##### 기여 항목 하나씩 교체

NFS를 지원하는 플러그인이 늘어나면 남은 레거시 JSX를
네이티브 익스텐션으로 바꾼다. 플러그인마다 네이티브 진입점을 설치하거나 기능
디스커버리를 쓰고, 익스텐션과 기본값에 관한 플러그인의 마이그레이션 안내를 따른다.

플러그인마다 등록은 하나만 선택된다. 네이티브 등록으로 전환할 때는 남은
레거시 페이지 라우트, 변환된 탭, API 팩토리를 함께 조정한다.
[앱 루트 라우트](#app-root-routes)를 참고한다. 남겨 둔 개요
컴포넌트도 변환이 해당 플러그인을 발견하게 만든다. 플러그인의 컴포넌트를
유지하면서 네이티브 기여 항목을 켜려면, 해당 패키지를 기능 디스커버리에서 제외하고
`legacyFeatures` 뒤에 네이티브 플러그인을 명시적으로 등록한다.
[TechDocs 예시](#replace-contributions-while-keeping-the-fallback)를
참고한다.

내용이 빠지거나 중복되지 않도록 교체한 JSX 제거와 네이티브 기여 항목 활성화를
함께 한다. 적용 조건과 탭 경로는 유지하고, 필요하면 그룹을
설정한다.
[그룹, 제목, 아이콘 설정](../../features/software-catalog/catalog-customization.md#configure-groups-titles-and-icons)을 참고한다.

카드가 빠져나가는 대로 개요 레이아웃을 조정한다. 변환은 개요 본문마다 내부 레이아웃을
유지하고, NFS는 네이티브 카드를 그 바깥에 배치한다.

엔티티 기여 항목과 라우팅 호환성을 모두 교체했으면
`entityPage` 옵션과 레거시 트리를 제거한다.

엔티티 카드 익스텐션과 탭 익스텐션은
[플러그인별 익스텐션](../building-plugins/01-index.md#plugin-specific-extensions)과
[공통 익스텐션 블루프린트](../building-plugins/03-common-extension-blueprints.md)를 참고한다.

<a id="feature-flagged-catalog-entity-page-migration"></a>

#### 기능 플래그를 이용한 카탈로그 엔티티 페이지 마이그레이션

기능 플래그를 쓰면 마이그레이션 담당자는 NFS 페이지를 미리 보고, 다른 사용자는
레거시 레이아웃을 계속 쓸 수 있다. 설정이 더 필요하지만, 마이그레이션이 진행되는 동안
사용자마다 레이아웃을 전환할 수 있다.

위 설정의 공유 `entityPage` 트리와 네이티브 플러그인은 그대로 두되, 레거시 카탈로그
라우트는 조건부로 등록하고 교체한 JSX는 레거시 모드용으로 남겨 둔다. 이 방식은
레거시 라우트와 기여 항목을 제거하기 전에 적용한다. 플러그인 선택은 여전히
위의 우선순위 규칙을 따른다.

##### 앱 시작 시 페이지 방식 선택

레거시 엔티티 페이지와 NFS 엔티티 페이지를 전환하는 기능 플래그를 등록한다.
NFS에서 팩토리 밖에서 유틸리티 API를 만드는 것은 안티패턴이지만, 레거시
라우트와 엔티티 페이지 JSX는 앱의 API를 쓸 수 있기 전에 만들어진다.
이 임시 우회책으로 플래그를 일찍 읽을 수 있다. 마이그레이션이 끝나는 대로
제거한다.

```ts title="packages/app/src/modules/entityPageMigration.ts"
import { ReactElement } from 'react';
import { LocalStorageFeatureFlags } from '@backstage/core-app-api';
import {
  ApiBlueprint,
  createFrontendModule,
  featureFlagsApiRef,
} from '@backstage/frontend-plugin-api';

// 마이그레이션용 임시 우회책. 마이그레이션이 끝나면 제거한다.
const featureFlags = new LocalStorageFeatureFlags();

export const isNfsEntityPageEnabled = featureFlags.isActive('nfs-entity-page');

export function notInNfs(element: ReactElement) {
  return isNfsEntityPageEnabled ? null : element;
}

export const entityPageMigrationModule = createFrontendModule({
  pluginId: 'app',
  featureFlags: [{ name: 'nfs-entity-page' }],
  extensions: [
    ApiBlueprint.make({
      name: 'feature-flags',
      params: defineParams =>
        defineParams({
          api: featureFlagsApiRef,
          deps: {},
          factory: () => featureFlags,
        }),
    }),
  ],
});
```

이 모듈은 플래그를 등록하고 `api:app/feature-flags`를 재정의해
같은 인스턴스를 반환하게 한다. 앱에서 이미 이 API를 사용자 정의하고 있다면 두 번째 오버라이드를 추가하지 말고
그 구현을 공유한다. 내보낸 값과
`notInNfs` 헬퍼는 프레임워크 API가 아니라 앱 코드다.

레거시 카탈로그 라우트 두 개는 함께 조건을 건다. 다른 레거시 라우트는 같은
`FlatRoutes`에 두고, 기존 변환 옵션과 라우트 바인딩도 유지한다.

```tsx title="packages/app/src/App.tsx"
import { Route } from 'react-router-dom';
import { FlatRoutes } from '@backstage/core-app-api';
import { convertLegacyAppRoot } from '@backstage/core-compat-api';
import { createApp } from '@backstage/frontend-defaults';
import { CatalogEntityPage, CatalogIndexPage } from '@backstage/plugin-catalog';
import catalogPlugin from '@backstage/plugin-catalog/alpha';
import { entityPage } from './components/catalog/EntityPage';
// highlight-add-start
import {
  entityPageMigrationModule,
  isNfsEntityPageEnabled,
} from './modules/entityPageMigration';
// highlight-add-end

const routes = (
  <FlatRoutes>
    {/* highlight-remove-start */}
    <Route path="/catalog" element={<CatalogIndexPage />} />
    <Route
      path="/catalog/:namespace/:kind/:name"
      element={<CatalogEntityPage />}
    >
      {entityPage}
    </Route>
    {/* highlight-remove-end */}
    {/* highlight-add-start */}
    {isNfsEntityPageEnabled ? null : (
      <Route path="/catalog" element={<CatalogIndexPage />} />
    )}
    {isNfsEntityPageEnabled ? null : (
      <Route
        path="/catalog/:namespace/:kind/:name"
        element={<CatalogEntityPage />}
      >
        {entityPage}
      </Route>
    )}
    {/* highlight-add-end */}
    {/* 다른 레거시 라우트는 여기에 둔다. */}
  </FlatRoutes>
);

const legacyFeatures = convertLegacyAppRoot(routes, { entityPage });

const app = createApp({
  features: [
    catalogPlugin,
    // convertedOptionsModule을 쓴다면 여기에 둔다.
    ...legacyFeatures,
    // highlight-add-next-line
    entityPageMigrationModule,
  ],
  // 기존 bindRoutes를 쓴다면 여기에 둔다.
});

export default app.createRoot();
```

위 설정과 마찬가지로 `catalogPlugin`을 `legacyFeatures` 앞에 둔다.
플래그가 꺼져 있으면 레거시 라우트가 변환된 `catalog` 플러그인을 만들고, 그 플러그인이
우선한다. 플래그가 켜져 있으면 레거시 카탈로그 라우트가 하나도 등록되지 않으므로
네이티브 플러그인이 같은 URL에서 두 페이지를 모두 제공한다.

이 순서는 기능 디스커버리와도 잘 동작한다. `catalogPlugin`만 조건부로 추가해서는
발견된 사본이 비활성화되지 않는다.

**플래그 상태와 관계없이** `entityPage`를 계속 변환에 넘긴다. 레거시 모드에서는
`CatalogEntityPage`가 원래 JSX를 렌더링하며, 생성된
NFS 카드 입력과 콘텐츠 입력을 쓰지 않는다. 페이지, API
팩토리, 라우트 참조, 라우팅 호환성 같은 다른 변환된 기능은 여전히 필요할 수 있다.

<a id="replace-contributions-while-keeping-the-fallback"></a>

##### 대체 경로를 유지하면서 기여 항목 교체

플래그를 켜지 않은 사용자를 위해 레거시 콘텐츠를 남겨 둔다. 네이티브 대체 항목을
켜면 모듈의 `notInNfs` 헬퍼로 해당 콘텐츠를 변환에서
뺀다.

기존 개요에서 플러그인의 레거시 기여 항목을 감싼다. 예를 들어
카탈로그 플러그인의 네이티브 About 카드를 새 레이아웃에서만 쓰려면 다음과 같이 한다.

```tsx
// highlight-add-next-line
import { notInNfs } from '../../modules/entityPageMigration';

<EntityLayout.Route path="/" title="Overview">
  <>
    {/* highlight-remove-next-line */}
    <EntityAboutCard />
    {/* highlight-add-next-line */}
    {notInNfs(<EntityAboutCard />)}
    <OtherExistingContent />
  </>
</EntityLayout.Route>;
```

네이티브 About 카드는 켜 둔다. NFS 모드에서는 네이티브 카탈로그 플러그인이
About 카드를 제공하고 `notInNfs`가 레거시 쪽을 뺀다. 레거시 모드에서는
원래 JSX가 카드를 렌더링한다.

다른 플러그인의 기여 항목에도 같은 패턴을 쓴다. NFS 모드에서 네이티브
플러그인이 선택되게 하고, 레거시 레이아웃용 원래 JSX는 남겨 둔다. 네이티브 기여 항목은
NFS 입력에 연결되며 레거시 페이지에서는 렌더링되지 않는다. 플러그인 등록을
바꾸기 전에 플러그인마다 남은 라우트와 API 팩토리를 확인한다.

| 기여 항목                                          | 레거시 페이지 모드                 | NFS 페이지 모드                               |
| -------------------------------------------------- | ---------------------------------- | --------------------------------------------- |
| 아직 마이그레이션하지 않음                         | 원래 JSX                           | 변환된 개요 본문이나 탭                       |
| `notInNfs`와 네이티브 등록으로 마이그레이션함      | 롤백용으로 남긴 원래 JSX           | 네이티브 익스텐션. 변환된 본문에서는 빠짐     |

탭에는 내보낸 `isNfsEntityPageEnabled` 값을 기존
적용 조건과 결합한다.

```tsx
// highlight-add-next-line
import { isNfsEntityPageEnabled } from '../../modules/entityPageMigration';

<EntityLayout.Route
  path="/example"
  title="Example"
  // highlight-remove-next-line
  if={entity => isFeatureAvailable(entity)}
  // highlight-add-next-line
  if={entity => !isNfsEntityPageEnabled && isFeatureAvailable(entity)}
>
  <ExistingExampleContent />
</EntityLayout.Route>;
```

NFS 모드에서는 플러그인의 네이티브 `EntityContentBlueprint` 익스텐션을 켜고,
적용 규칙과 탭 경로는 그대로 둔다. 레거시 `if` 조건이 false이면
탭은 숨겨지지만 변환은 여전히 해당 플러그인을 발견한다.

그 JSX를 유지하면서 네이티브 플러그인을 선택하려면, 해당 패키지를 기능 디스커버리에서
제외하고 NFS 모드에서 `legacyFeatures` 뒤에 명시적으로 등록한다.
예를 들어 TechDocs는 다음과 같다.

```yaml title="app-config.yaml"
app:
  packages:
    exclude:
      # highlight-add-next-line
      - '@backstage/plugin-techdocs'
```

```tsx title="packages/app/src/App.tsx"
// highlight-add-next-line
import techdocsPlugin from '@backstage/plugin-techdocs/alpha';

const app = createApp({
  features: [
    catalogPlugin,
    ...legacyFeatures,
    entityPageMigrationModule,
    // highlight-add-next-line
    ...(isNfsEntityPageEnabled ? [techdocsPlugin] : []),
  ],
});
```

제외하지 않으면 디스커버리가 네이티브 인스턴스를 앞쪽 위치에 남겨 둘 수 있고,
그러면 변환된 플러그인이 우선하게 된다. 우선순위를 바꾸기 전에 플러그인의 페이지 라우트와
API 팩토리를 확인한다.

필요하면 대체 항목의 그룹을 설정한다.
[그룹, 제목, 아이콘 설정](../../features/software-catalog/catalog-customization.md#configure-groups-titles-and-icons)을 참고한다.

카드가 네이티브 구성으로 옮겨 가면서 생기는 레이아웃 변경에도 같은 플래그 값을 쓴다.
예를 들어 남은 열의 너비를
`isNfsEntityPageEnabled ? 12 : 6`으로 지정할 수 있다. 두 상태 모두에서 레이아웃을 확인한다.

##### 롤아웃과 대체 경로 정리

1. 마이그레이션하는 동안 담당자는 자기 설정에서 플래그를 켜고 NFS 페이지를 미리 보며
   검증한다. 다른 사용자는 기본적으로 레거시 페이지에 머문다.
   대표적인 엔티티로 두 상태를 모두 테스트하며 콘텐츠, 레이아웃,
   탭, 딥 링크, 플러그인 API나 라우트 바인딩을 쓰는 액션을 확인한다.
1. 원한다면 최종 정리 전에 임시 옵트아웃을 두고 NFS를 기본값으로 롤아웃한다.
   공유 모듈에서 검사를 뒤집는다. `legacy-entity-page`를 등록하고
   `isNfsEntityPageEnabled = !featureFlags.isActive('legacy-entity-page')`로 설정한다.
   라우트 검사와 `notInNfs` 헬퍼는 새 기본값을 따른다. 이 단계를 건너뛰고
   마이그레이션이 끝났을 때 모두를 바로 전환해도 된다.
1. 엔티티 콘텐츠가 모두 네이티브로 바뀌고 새 레이아웃이 준비되면
   레거시 카탈로그 라우트, 엔티티 페이지 JSX, `entityPage` 변환 옵션을 제거한다.
   롤아웃 플래그, 헬퍼, 마이그레이션 전용 API 오버라이드도 함께 제거한다.
   전부터 있던 사용자 정의 API 연결은 유지하고, 남은 변환
   헬퍼는 아래 설명대로 정리한다.

### `convertLegacyAppRoot` 정리

`convertLegacyAppRoot` 제거를 2단계의 이정표로 삼는다. 호출에 레거시 루트 요소,
라우트, `entityPage` 옵션을 더 이상 넘기지 않게 되면 제거할 수 있다.
호출과 import, 그리고 `features` 배열의 변환된 기능을 제거한다.
그런 다음 앱을 시작해, 호환성 헬퍼 없이도 새 프론트엔드
시스템이 기대한 라우트, 내비게이션, 페이지 콘텐츠를 제공하는지
확인한다.

## `yarn new`에서 새 템플릿 사용

새 프론트엔드 시스템으로 전환한 뒤에는 새로 만드는 플러그인도 새 프론트엔드 시스템을 쓰기를 권장한다. 그래야 결국 마이그레이션해야 할 레거시 플러그인을 새로 만들지 않는다.

이 습관은 초기에 특히 중요하다. 새 프론트엔드 시스템의 방식에 익숙해지는 데 도움이 되기 때문이다.

`yarn new` 명령은 이제 프론트엔드 플러그인에 새 프론트엔드 시스템 템플릿을 기본으로 쓴다. 이 변경 전에 만든 오래된 앱이라면 `@backstage/cli-module-new` 패키지를 업데이트하기만 하면 새 템플릿을 쓸 수 있다.

## 문제 해결

### App Visualizer 플러그인 사용

문제 해결에 도움이 되도록 `app-visualizer` 플러그인을 설치하기를 권장한다.

설치 방법은 [앱 시각화 도구](./09-app-visualizer.md)를 참고한다.

#### 마이그레이션 중 App Visualizer 사용

마이그레이션 중에는 Tree 화면이 특히 다음 작업에 유용하다.

- **플러그인 감지 확인** — `convertLegacyAppOptions`와 `convertLegacyAppRoot`로 앱을 변환한 뒤 Tree 화면을 열어 기대한 플러그인이 모두 나타나는지 확인한다. 변환된 레거시 플러그인은 새 시스템의 네이티브 플러그인과 나란히 표시된다.

- **중복 익스텐션 찾기** — 같은 플러그인이나 페이지가 중복으로 보인다면, 그 플러그인을 레거시 변환 헬퍼와 새 시스템 양쪽에서 불러오고 있을 가능성이 높다. 아래의 [중복 카드 문제 해결 섹션](#im-seeing-duplicate-cards-for-entity-pages)을 참고한다.

- **디버그 출력 공유** — 이슈를 올릴 때 Text 화면으로 익스텐션 트리를 복사해 버그 리포트에 넣는다. 그러면 메인테이너가 앱 구조를 바로 파악할 수 있다.

페이지 헤더의 **Copy tree as JSON** 버튼으로 전체 익스텐션 트리를 JSON 구조로 내보낼 수도 있다. 더 깊이 분석할 수 있도록 이슈 리포트에 첨부하면 된다.

<a id="im-seeing-duplicate-cards-for-entity-pages"></a>

### 엔티티 페이지에 카드가 중복으로 보인다

변환은 레거시 개요 본문마다 설치된 플러그인의 네이티브 카드와 함께 새 엔티티 페이지에
기여한다. 둘이 같은 콘텐츠를 제공하면 한쪽 등록을 막는다. 기능 플래그로 롤아웃하는 중에는
[점진적 교체 패턴](#replace-contributions-while-keeping-the-fallback)으로 롤백용 레거시 JSX를 남기고,
동시에 네이티브 대체 항목을 켠다. 대체 경로를 정리한 뒤에는
교체한 JSX를 완전히 제거해도 된다. 어떤 플러그인이 선택되는지도 확인한다.
변환된 플러그인은 ID가 같은 네이티브 플러그인보다 우선할 수 있다.

### `Error: Invalid element inside FlatRoutes, expected Route but found element of type ...`

이 오류는 `FlatRoutes` 안의 `Routes`에 `Route` 요소가 아닌 것이 들어 있다는 뜻이다. 예를 들어 `FeatureFlag`나 `RequirePermissions` 요소일 수 있다. 이런 요소는 현재 새 프론트엔드 시스템에서 지원하지 않는다. 우회 방법으로는 이 로직을 `App.tsx` 라우트에서 플러그인 안으로 옮기는 방법이 있다. 시스템이 앱에서 사용할 수 있는 플러그인과 라우트를 훑어 수집하는 데 더 이상 이런 요소가 `App.tsx`에 있을 필요가 없기 때문이다.

이런 요소가 꼭 필요한 유스케이스가 있다면 [버그 리포트](https://github.com/backstage/backstage/issues/new/choose)나 [커뮤니티 Discord](https://discord.gg/backstage-687207715902193673)로 알려 주기 바란다.

## 다음 단계

- 새 프론트엔드 시스템을 쓰는 완전한 앱 예시는
  [Backstage 데모 리포지터리](https://github.com/backstage/demo)에서 볼 수 있다.
- 새 시스템에 관한 더 자세한 내용은 [아키텍처 문서](../architecture/00-index.md)를 참고한다.
- 문제가 생기면 [GitHub 이슈](https://github.com/backstage/backstage/issues)를 확인하거나 [Discord](https://discord.gg/backstage-687207715902193673)에 질문한다.
