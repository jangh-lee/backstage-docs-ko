---
title: 프론트엔드 플러그인 테스트
slug: docs/frontend-system/building-plugins/testing
description: 프론트엔드 시스템에서 플러그인을 테스트하는 방법
sidebar:
  label: 테스트
---

프론트엔드 기능과 컴포넌트를 테스트하는 유틸리티는 `@backstage/frontend-test-utils`에 있다.

## React 컴포넌트 테스트

컴포넌트 하나를 여러 익스텐션에서 쓸 수 있으므로, 컴포넌트는 익스텐션 환경과 독립적으로 테스트해야 한다.

`renderInTestApp` 헬퍼를 사용하면 Backstage 테스트 앱 안에서 컴포넌트를 렌더링할 수 있다.

```tsx
import { screen } from '@testing-library/react';
import { renderInTestApp } from '@backstage/frontend-test-utils';
import { EntityDetails } from './plugin';

describe('Entity details component', () => {
  it('should render the entity name and owner', async () => {
    await renderInTestApp(<EntityDetails owner="tools" name="test" />);

    await expect(
      screen.findByText('The entity "test" is owned by "tools"'),
    ).resolves.toBeInTheDocument();
  });
});
```

컴포넌트가 사용하는 [유틸리티 API](../architecture/33-utility-apis.md)를 목(mock)으로 바꾸려면 `apis` 옵션으로 `renderInTestApp`에 API 오버라이드를 넘긴다. 목 헬퍼는 `@backstage/frontend-test-utils`와 플러그인별 테스트 유틸리티에서 제공한다. 사용할 수 있는 목 API와 직접 만드는 방법은 [유틸리티 API로 테스트하기](../utility-apis/05-testing.md)에서 자세히 다룬다.

```tsx
import { screen } from '@testing-library/react';
import { renderInTestApp, mockApis } from '@backstage/frontend-test-utils';
import { identityApiRef } from '@backstage/frontend-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import { catalogApiMock } from '@backstage/plugin-catalog-react/testUtils';
import { MyEntitiesList } from './plugin';

describe('MyEntitiesList', () => {
  it('should render entities owned by the current user', async () => {
    await renderInTestApp(<MyEntitiesList />, {
      apis: [
        [
          identityApiRef,
          mockApis.identity({ userEntityRef: 'user:default/guest' }),
        ],
        [
          catalogApiRef,
          catalogApiMock({
            entities: [
              {
                apiVersion: 'backstage.io/v1alpha1',
                kind: 'Component',
                metadata: { name: 'my-component' },
                spec: { type: 'service', owner: 'user:default/guest' },
              },
            ],
          }),
        ],
      ],
    });

    await expect(
      screen.findByText('my-component'),
    ).resolves.toBeInTheDocument();
  });
});
```

이 방식은 API 오버라이드를 앱 수준에서 제공한다. 컴포넌트 트리 깊은 곳에서 API를 사용하는 컴포넌트를 테스트할 때 유용하다.

`renderInTestApp`과 `renderTestApp`은 모두 React Testing Library 렌더 유틸리티와 함께 `apis` 홀더를 반환한다. `apis.get(apiRef)`를 사용하면 앱의 컴포넌트가 사용하는 것과 같은 API 인스턴스에 접근할 수 있다. 여기에는 기능이 등록한 API와 명시적 오버라이드도 포함된다.

```tsx
import { fireEvent, screen } from '@testing-library/react';
import { coreApis } from '@backstage/frontend-plugin-api';
import { renderInTestApp } from '@backstage/frontend-test-utils';
import { MyComponent } from './MyComponent';

const { apis } = renderInTestApp(<MyComponent />);
const storage = apis.get(coreApis.storage)!;

fireEvent.click(await screen.findByRole('button', { name: 'Save' }));

expect(storage.snapshot('saved').value).toBe(true);
```

렌더 헬퍼가 반환되는 즉시 API에 접근할 수 있다. 다만 컴포넌트는 여전히 비동기로 렌더링될 수 있다. API에 미친 영향을 검증하기 전에 `screen.findByRole` 같은 React Testing Library 쿼리로 UI 갱신을 기다린다.

`renderInTestApp`이나 다른 테스트 유틸리티를 쓰지 않고 단독으로 렌더링하는 경우에는 `TestApiProvider` 컴포넌트도 사용할 수 있다. `@backstage/plugin-catalog-react`의 `EntityProvider` 같은 컨텍스트 프로바이더로 컴포넌트에 목 엔티티 컨텍스트를 제공할 수도 있다.

## 익스텐션 테스트

`@backstage/frontend-test-utils` 패키지는 프론트엔드 익스텐션 테스트를 돕는 테스터 클래스를 제공한다. 이 클래스는 여러 기본 기능을 갖춘 프론트엔드 하네스 전체를 띄운다. 그런 다음 테스트 실행에 맞게 동작을 조정해야 하는 익스텐션에 오버라이드를 제공하면 된다.

테스터는 여러 기능(프론트엔드 익스텐션과 오버라이드)도 받는다. 다음은 이 기능이 유용하게 쓰이는 예다.

### 단일 익스텐션

익스텐션을 따로 떼어 테스트하려면 `createExtensionTester`로 테스터 인스턴스를 만들고 익스텐션이 출력하는 엘리먼트에 접근한다. 이 엘리먼트는 평소처럼 `renderInTestApp`으로 렌더링하면 된다.

```tsx
import { screen } from '@testing-library/react';
import { createExtensionTester } from '@backstage/frontend-test-utils';
import { indexPageExtension } from './plugin';

describe('Index page', () => {
  it('should render the index page', async () => {
    await renderInTestApp(
      createExtensionTester(indexPageExtension).reactElement(),
    );

    expect(screen.getByText('Index Page')).toBeInTheDocument();
  });
});
```

`apis` 옵션으로 `createExtensionTester`에 API 오버라이드를 직접 넘길 수도 있다.

```tsx
import { screen } from '@testing-library/react';
import {
  createExtensionTester,
  mockApis,
  renderInTestApp,
} from '@backstage/frontend-test-utils';
import { identityApiRef } from '@backstage/frontend-plugin-api';
import { indexPageExtension } from './plugin';

describe('Index page', () => {
  it('should render with a custom identity', async () => {
    await renderInTestApp(
      createExtensionTester(indexPageExtension, {
        apis: [
          [
            identityApiRef,
            mockApis.identity({ userEntityRef: 'user:default/guest' }),
          ],
        ],
      }).reactElement(),
    );

    expect(screen.getByText('Index Page')).toBeInTheDocument();
  });
});
```

`.reactElement()` 메서드는 익스텐션 출력에서 `coreExtensionData.reactElement` 데이터를 찾는다. 이 데이터가 없고 익스텐션이 테스트하려는 다른 무언가를 출력한다면, 대신 `.get(dataRef)` 메서드로 출력 데이터에 접근할 수 있다.

### 여러 익스텐션

여러 익스텐션을 함께 테스트해야 할 때가 있다. 특히 입력을 테스트할 때 그렇다. 이 경우 `.add(...)` 메서드로 테스터 인스턴스에 익스텐션을 더 추가할 수 있다. 이 메서드는 두 번째 인자로 선택적인 옵션 객체도 받는데, 이를 사용해 익스텐션 인스턴스의 설정을 제공할 수 있다.

```tsx
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createExtensionTester } from '@backstage/frontend-test-utils';
import { indexPageExtension, indexPageHeader } from './plugin';

describe('Index page', async () => {
  it('should link to the index page with header', async () => {
    const tester = createExtensionTester(indexPageExtension)
      // 인덱스 페이지에 렌더링할 헤더 추가
      .add(indexPageHeader);

    await renderInTestApp(tester.reactElement());

    await expect(screen.findByText('Index page')).toBeInTheDocument();
    await expect(screen.findByText('Index page header')).toBeInTheDocument();

    expect(
      tester.query(indexPageHeader).get(headerDataRef),
    ).toMatchObject(/* ... */);
  });
});
```

여러 익스텐션을 테스트할 때 주 테스트 대상이 아닌 다른 익스텐션의 출력에 접근하고 싶을 때가 있다. `.query(ext)` 메서드에 `createExtensionTester(...).add(ext)`에서 사용한 익스텐션을 넘기면 테스터에 추가된 다른 익스텐션을 조회할 수 있다.

### 설정 지정

익스텐션을 설정할 수 있다면, 다음과 같이 설정 값을 넘겨 이 기능을 테스트할 수 있다.

```tsx
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createExtensionTester } from '@backstage/frontend-test-utils';
import { indexPageExtension, detailsPageExtension } from './plugin';

describe('Index page', () => {
  it('should accept a custom title via config', async () => {
    const tester = createExtensionTester(indexPageExtension, {
      // 인덱스 페이지의 익스텐션 설정
      config: { title: 'Custom page' },
    }).add(indexPageHeader, {
      // 인덱스 페이지 헤더의 익스텐션 설정
      config: { title: 'Custom page header' },
    });

    await renderInTestApp(tester.reactElement(), {
      // 앱의 전역 설정
      config: {
        app: {
          title: 'Custom app',
        },
      },
    });

    await expect(screen.findByText('Custom app')).toBeInTheDocument();
    await expect(screen.findByText('Custom page')).toBeInTheDocument();
    await expect(screen.findByText('Custom page header')).toBeInTheDocument();
  });
});
```

## 엔티티 익스텐션 테스트

`@backstage/plugin-catalog-react/testUtils`의 `createTestEntityPage` 유틸리티를 사용하면 엔티티 카드와 콘텐츠 익스텐션을 더 쉽게 테스트할 수 있다. 이 유틸리티는 `/`에 마운트되는 테스트 페이지를 만들고, `EntityProvider` 컨텍스트를 제공하며, 입력 리다이렉트로 엔티티 익스텐션을 가져온다.

```tsx
import { screen } from '@testing-library/react';
import { renderTestApp } from '@backstage/frontend-test-utils';
import { createTestEntityPage } from '@backstage/plugin-catalog-react/testUtils';
import { myEntityCard } from './plugin';

describe('MyEntityCard', () => {
  it('should render for Component entities', async () => {
    const entity = {
      apiVersion: 'backstage.io/v1alpha1',
      kind: 'Component',
      metadata: { name: 'my-service' },
      spec: { type: 'service', owner: 'team-a' },
    };

    renderTestApp({
      extensions: [createTestEntityPage({ entity }), myEntityCard],
    });

    expect(await screen.findByText('My Card Title')).toBeInTheDocument();
  });
});
```

엔티티 콘텐츠 익스텐션도 똑같은 방법으로 테스트할 수 있다. 카드 대신 콘텐츠 익스텐션을 넘기기만 하면 된다. 테스트 페이지는 익스텐션에 정의된 엔티티 필터도 지원하므로, 서로 다른 엔티티 `kind`를 제공해 필터 동작을 테스트할 수 있다. 익스텐션이 API에 의존한다면 `renderTestApp`의 `apis` 옵션으로 목 구현을 넘기거나, 콘텐츠 익스텐션과 함께 API 익스텐션을 직접 넘길 수 있다.

`EntityRefLinks`나 `useRelatedEntities`를 사용하는 익스텐션은 `renderTestApp`의 `apis` 옵션으로 API를 추가로 목 처리해야 할 수 있다.

## 라우트 마운트

컴포넌트나 익스텐션이 `useRouteRef`로 다른 라우트로 가는 링크를 만든다면, 테스트 환경에 해당 라우트를 마운트해야 한다. `renderInTestApp`과 `renderTestApp` 모두 이를 위한 `mountedRoutes` 옵션을 지원한다.

예를 들어 `useRouteRef`로 링크를 만드는 다음 컴포넌트가 있다고 하자.

```tsx
import { useRouteRef } from '@backstage/frontend-plugin-api';
import { detailsRouteRef } from './routes';

export const MyComponent = () => {
  const detailsLink = useRouteRef(detailsRouteRef);

  return <a href={detailsLink()}>View details</a>;
};
```

`mountedRoutes` 옵션으로 라우트 참조를 경로에 마운트해 테스트할 수 있다.

```tsx
import { screen } from '@testing-library/react';
import { renderInTestApp } from '@backstage/frontend-test-utils';
import { detailsRouteRef } from './routes';
import { MyComponent } from './MyComponent';

describe('MyComponent', () => {
  it('should render a link to the plugin page', async () => {
    await renderInTestApp(<MyComponent />, {
      mountedRoutes: {
        '/my-plugin/details': detailsRouteRef,
      },
    });

    expect(await screen.findByText('View details')).toHaveAttribute(
      'href',
      '/my-plugin/details',
    );
  });
});
```

<a id="navigation-and-app-history"></a>

## 내비게이션과 앱 히스토리

`renderInTestApp`과 `renderTestApp`은 메모리 내 앱 히스토리를 설정하며, 렌더 결과에서
`apis.get(coreApis.appHistory)`로 접근할 수 있다. 이를 사용해 테스트 앱을 여러
로케이션으로 이동시키고, 최종적으로 어디에 도착했는지 검증한다.

```tsx
import { coreApis } from '@backstage/frontend-plugin-api';
import { act, screen } from '@testing-library/react';
import { renderTestApp } from '@backstage/frontend-test-utils';
import { toolsPage } from './alpha';

describe('Tools page', () => {
  it('should show the details view when navigating to it', async () => {
    const { apis } = renderTestApp({
      extensions: [toolsPage],
      initialRouteEntries: ['/tools'],
    });
    const appHistory = apis.get(coreApis.appHistory)!;

    expect(await screen.findByText('All tools')).toBeInTheDocument();

    await act(async () => {
      appHistory.navigate('/tools/details');
    });

    expect(await screen.findByText('Tool details')).toBeInTheDocument();
  });
});
```

`appHistory.navigate`는 숫자도 받는다. 따라서 `appHistory.navigate(-1)`은 브라우저
뒤로 가기 버튼처럼 히스토리를 거슬러 올라간다. 현재 로케이션은
`appHistory.getSnapshot().location`으로 읽고 `appHistory.subscribe`로 관찰할 수 있다.
`appHistory.createHref`는 렌더링된 링크와 같은 방식으로 경로를 해석한다.

테스트하는 동작이 라우팅에 의존한다면 언제든 이 하네스를 사용한다.
`AppHistoryApi`를 직접 목으로 만든다면 `navigate`, `getSnapshot`, `subscribe`,
`createHref` 네 멤버만 구현한다. 구독은 초기 스냅샷을 다시 전달하지 않으므로
명시적으로 읽어야 한다.

## 테스트에서의 라우팅 라이브러리 컨텍스트

`renderInTestApp`은 엘리먼트를 `mountPath`에 **페이지**로 렌더링한다. 기본값은
앱 루트다. 매칭과 내비게이션에는 프레임워크 라우팅 API를 사용한다.
이 헬퍼는 페이지 라우터를 설치하지 않으므로, 콘텐츠에 페이지 라우터가 필요하면
엘리먼트를 명시적으로 감싼다. 프로덕션 앱 루트는 공유 UI를 위해 여전히 React
Router v6 호환 컨텍스트를 제공한다.

답은 세 가지이며, 어느 것이 맞는지는 컴포넌트가 실제로
무엇을 필요로 하는지에 달려 있다.

**프레임워크 라우팅을 우선한다.** 라우트 파라미터를 읽고 링크를 만들기만 하는
컴포넌트에는 라우터까지 필요하지 않다. `@backstage/frontend-plugin-api`의
`useRouteRef`, `useRouteRefParams`, `useAppHref`는 프레임워크에서 값을 얻으므로
어떤 페이지에서도 페이지 라우터가 필요 없다.

```tsx
import { useRouteRefParams } from '@backstage/frontend-plugin-api';
import { detailsRouteRef } from './routes';

const { name } = useRouteRefParams(detailsRouteRef);
```

콘텐츠가 실제로 라우팅 라이브러리로 라우팅한다면 **페이지의 라우터를 그대로 따른다**.
페이지가 `loader`에서 렌더링하는 것과 같은 컴포넌트로 엘리먼트를 감싸고,
`mountPath`를 페이지가 등록된 패턴으로 지정한다.

```tsx
import { renderInTestApp } from '@backstage/frontend-test-utils';
import { ReactRouterV6PageRouter } from '@backstage/frontend-adapter-react-router-v6';

renderInTestApp(
  <ReactRouterV6PageRouter>
    <EntityHeader />
  </ReactRouterV6PageRouter>,
  {
    mountPath: '/catalog/:namespace/:kind/:name',
    initialRouteEntries: ['/catalog/default/component/my-entity'],
  },
);
```

`mountPath`가 없으면 엘리먼트는 앱 루트에 마운트된 페이지로 취급된다.
페이지 라우터가 있으면 라이브러리 기준 상대 대상과 BUI 링크가 실제 앱에서처럼
패턴을 기준으로 해석된다. 프레임워크 내비게이션에는 앱 기준 절대 경로가
필요하다. `useRouteRefParams`는 패턴에 이름이 지정된 파라미터를 바인딩한다.

자체 페이지 라우터를 선언하는 컴포넌트는 테스트에서 별도 래퍼가 필요 없다.
일반 `render()` 테스트에서 React Router 페이지 라우터는 자식을 그대로
전달한다. TanStack 페이지에는 `renderInTestApp`을 사용한다. 페이지 마운트와
앱 히스토리가 없으면 라우터가 아무것도 렌더링하지 않기 때문이다.

**앱 크롬은 크롬으로 렌더링한다.** 사이드바 항목, 오류 페이지 등 `app/root`에
붙는 것은 페이지가 아니다. 이들은 모든 페이지 위에, 그리고 앱 자체의 루트
React Router 컨텍스트 안에서 렌더링되므로 여기서도 그 컨텍스트를 유지한다.

```tsx
await renderInTestApp(<MySidebarItem />, {
  renderAs: 'chrome',
  initialRouteEntries: ['/catalog/default/component/my-entity'],
});
```

크롬은 라우트에 마운트되지 않으므로 `mountPath`가 적용되지 않는다.

### 페이지의 라우팅 동작 검증

`renderTestApp`은 실제 앱 연결과 각 페이지가 선언한 페이지 라우터를
렌더링한다. 플러그인은 프로덕션 익스포트를 통해 앱 루트 아래 라우트에서
테스트한다. 내비게이션 후 예상 라우트 파라미터, 상대 링크 대상, 콘텐츠를
검증한다. 이렇게 관찰하면 페이지 라우터 누락을 잡아낼 수 있다. 페이지가
렌더링되었는지만 검증하는 테스트로는 라우팅이 동작한다고 확신할 수 없다.

콘텐츠를 따로 테스트할 때는 `renderInTestApp`에 넘기는 엘리먼트를
페이지 라우터로 감싼다. 프로덕션 페이지 선언이 페이지 라우터 설치를 담당한다면
그 선언에 대한 테스트를 적어도 하나는 유지한다.

라우팅 라이브러리를 직접 임포트하는 곳뿐 아니라 공유 의존성도 확인한다.
프로바이더가 로케이션을 읽을 수도 있고, 공유 링크가 React Router 컨텍스트를
사용할 수도 있다. 루트 v6 투영은 공유 UI를 지원하지만 페이지 자체의 매치를
대신하지는 않는다.

페이지나 플러그인 경계를 넘는 내비게이션은
[앱 히스토리와 프레임워크 라우팅](../architecture/37-app-history.md#absolute-and-cross-plugin-navigation)을,
같은 결정의 페이지 쪽 내용은
[페이지 라우터 선택](./10-page-routers.md)을 참고한다.

## 익스텐션 트리 스냅샷

따로 떼어 낸 페이지와 거기에 붙은 하위 페이지를 테스트하려면
`createExtensionTester(page).add(subPage).reactElement()`를 `renderInTestApp`에 넘긴다.
테스터는 앱과 같은 라우트 매칭을 사용하며 익스텐션 트리의 노드 식별자를
유지한다. URL이 활성 하위 페이지를 선택하며, 부모 인덱스로 이동하면 쿼리와
프래그먼트를 유지한 채 첫 번째 하위 페이지로 리다이렉트된다. 다른 마운트 패턴을
테스트하려면 `mountPath`를 지정한다. 생략하면 대상은 앱 루트에 마운트된다.
플러그인의 전체 프로덕션 라우트 등록을 테스트하려면 `renderTestApp`을 사용한다.

`ExtensionTester`의 `snapshot()` 메서드는 해석된 익스텐션 계층 구조를 트리 형태로 반환한다. Jest의 `toMatchInlineSnapshot()`과 함께 쓰면 테스트에서 익스텐션 구조를 검증하기 편하다.

## 빠진 내용이 있다면

문서에서 더 다뤄야 할 내용이 있거나 테스트 유틸리티가 지원하지 않는 부분이 있다고 생각되면 Backstage 리포지터리에 이슈를 만들어 주길 바란다. 기여도 언제나 환영한다!
