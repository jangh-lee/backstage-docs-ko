---
title: 앱 히스토리와 프레임워크 라우팅
slug: docs/frontend-system/architecture/app-history
description: 앱 히스토리와 프레임워크 라우팅
sidebar:
  label: 앱 히스토리
---

## 소개

[라우트 문서](./36-routes.md)에서는 플러그인끼리 서로 링크할 수 있도록 라우트
참조를 만들고 바인딩하는 방법을 설명한다. 이 페이지는 그 참조 아래에서 일어나는 일을 다룬다.
앱이 브라우저 히스토리를 소유하는 방식, 프레임워크 라우팅이 모든 페이지에서 내비게이션을
해석하는 방식, 라우트를 가진 익스텐션을 마운트하고 매칭하는 방식, 그리고 이 모델의 한계와
호환성 규칙이다.

라우팅 라이브러리 자체의 API를 쓰려는 페이지는 자신의 콘텐츠 안에서
[페이지 라우터](../building-plugins/10-page-routers.md)를 렌더링한다.
페이지 라우터는 앱 히스토리를 대체하지 않으며, 그 위에 라이브러리 범위의 라우팅을
더할 뿐이다.

## 앱 히스토리

앱은 내비게이션에 `AppHistoryApi` 하나를 사용한다. 기본적으로 이 API가 브라우저
히스토리를 소유하며, 앱은 사용자 정의 히스토리 구현을 등록할 수 있다.

`AppHistoryApi`는 `getSnapshot()`과 `subscribe(listener)`로 동기식 외부 스토어를
노출한다. 스냅샷에는 앱 기준 상대 `location`과, 선택적으로 히스토리 `action`, `entry`(불투명한
키와 선택적 인덱스), `length`가 들어 있다. 인덱스와 길이는 호스트가 추적하는 같은 히스토리
범위를 나타내며, 이 범위가 브라우저의 세션 히스토리 전체를 포함할 필요는 없다. 알 수 없는
메타데이터는 추측한 값으로 채우지 않고 생략한다.

스냅샷은 불변이며 내비게이션이 발행될 때까지 캐시된다. 같은 URL로 push하거나 replace하는
경우를 포함해, 커밋된 내비게이션마다 새 스냅샷이 발행된다. 중첩된 location은 필드가
바뀌지 않는 한 동일성을 유지한다. push는 새 엔트리 키를 만들고, replace는 키를 유지하며,
탐색(traversal)은 선택한 엔트리의 키를 복원한다.

```text
push        creates a new entry key
replace     preserves the current entry key
traversal   restores the selected entry's key
```

React Router 페이지 라우터는 별도의 location 키를 관리한다. push와 replace는 새 location 키를
만들고, 탐색은 키를 복원한다. 구독자는 알림을 받으면 갱신된 스냅샷을 읽는다. 구독한다고 해서
리스너가 즉시 호출되지는 않는다. 스토어 함수는 동일성이 안정적이어서
`useSyncExternalStore`에 바로 넘길 수 있다. 일반적인 플러그인 코드는 스냅샷의 location을
반환하는 `useAppLocation`을 쓰면 된다. 이 훅은 메타데이터만 바뀌는 갱신을 포함해 히스토리
변경을 관찰하며, 반환된 location은 필드가 바뀌지 않으면 동일성을 유지한다.

스냅샷을 읽거나 컴포넌트를 다시 렌더링해도 브라우저 히스토리 쓰기가 발행되지는 않는다.
기본 히스토리는 pathname과 hash가 바뀌지 않는 직접 `replaceState` 호출을 조용히 넘긴다.
덕분에 플러그인은 내비게이션 없이 쿼리 파라미터를 저장할 수 있다. Navigation API를
지원하는 브라우저에서는 서드파티의 `pushState` 호출과 pathname이나 hash를 바꾸는 replace가
관찰된다. 이 API가 없으면 원시 히스토리 쓰기는 브라우저 탐색이나 네이티브 해시 내비게이션이
일어날 때까지 보고되지 않는다. `AppHistoryApi`와 페이지 라우터를 거친 내비게이션은 쿼리만
바꾸는 replace를 포함해 항상 관찰된다.

구독자는 다른 페이지로 리디렉션하는 등 동기적으로 내비게이션할 수 있다.
기본 히스토리는 지나치게 깊은 동기 내비게이션 체인을 진단 오류와 함께 거부해
구독자 순환이 폭주하는 것을 막는다. 서로 독립된 내비게이션 요청에는 영향이 없다. 이 보호
장치는 알림을 지연하거나 예약하지 않는다.

기존 페이지는 명시적 페이지 라우터로 마이그레이션하는 동안 암묵적인 React Router v6 매치를
유지한다. 루트 React Router v6 컨텍스트는 공유 UI를 위해 계속 사용할 수 있다.

기본 히스토리는 처음 요청될 때 만들어진다. 앱을 준비하기만 하고 히스토리를 쓰지 않으면
브라우저 히스토리 리스너가 연결되지 않는다. 앱이 제공했거나 다른 세션에서 재사용한
히스토리는 계속 제공한 쪽이 소유한다.

설계 배경은
[RFC #33603](https://github.com/backstage/backstage/issues/33603)을 참고한다.

## 프레임워크 라우팅이 제공하는 것

라우트 참조는 라우팅 라이브러리가 있든 없든 모든 페이지에서 동작한다. `useRouteRef`는
라우트 참조를 경로로 해석하고, `useRouteRefParams`는 라우트 패턴에 이름이 있는 파라미터를
읽으며, `useAppHref`는 앱 기준 절대 경로를 브라우저에서 바로 쓸 수 있는 href로 바꾼다.
셋 다 페이지 라우터가 필요 없으므로, 이 훅만 쓰는 플러그인에는 어댑터 패키지가 필요 없다.

`useRouteRefParams`는 넘겨받은 라우트 참조에 선언된 파라미터 이름만 정확히 반환한다.
현재 location이 바인딩하지 않는 파라미터의 값은 `undefined`다. 선언되지 않은 스플랫 `*`는
포함되지 않는다. 콘텐츠에 매칭된 나머지 부분이 필요하면 페이지 라우터 자체의 파라미터 API를
쓴다. 기존 프론트엔드 시스템에서는 이 훅이 React Router에서 파라미터를 읽는다. 매칭된
익스텐션 파라미터가 하위 라우트 경로에서 추론한 값보다 우선하므로, 하위 페이지 안에서 더
깊이 이동해도 바인딩된 파라미터가 유지된다.

`useAppLocation`은 앱 기준 절대 location을 읽고, `useAppSearchParams`는 쿼리 파라미터를
읽고 갱신한다. 둘 다 새 프론트엔드 시스템에서는 앱 히스토리를 쓰고, 기존 프론트엔드
시스템에서는 React Router로 폴백한다.

프레임워크 목적지는 배포 basename을 뺀 `/`로 시작해야 한다.
`useRouteRef`가 반환한 경로는 `useAppNavigate`, `useAppHref`,
Backstage UI(BUI) 컨트롤, 페이지 라우터의 네이티브 내비게이션 API에 넘길 수 있다.
`/catalog`는 다른 플러그인의 페이지 라우터 안에서도 항상 앱 루트 기준의 그 경로를 뜻한다.

`AppHistoryApi.navigate`는 이런 목적지나, 뒤로 가기와 앞으로 가기를 위한 숫자 히스토리
델타를 받는다. 외부 목적지는 브라우저 내비게이션을 쓰며, `replace`는 반영되고 `state`는
무시된다. `AppHistoryApi.createHref`는 배포 basename을 붙인다. 두 메서드 모두 실행 가능한
URL 스킴을 `about:blank`로 바꾸고 경고를 남긴다.

비어 있는 대상, 쿼리만 있는 대상, 해시만 있는 대상은 현재 pathname을 유지한다. 비어 있는
대상은 쿼리와 해시를 지운다. `details`, `.`, `../edit` 같은 경로 기준 상대 대상은 명시적
프레임워크 훅을 포함해 프레임워크 내비게이션에서 거부된다. 대신 `RouterLink`와
`useRoutingIntegration`은 상대 내비게이션이 필요할 때 가장 가까운 페이지 라우터를 따른다.
페이지 라우터는 BUI 컨트롤에도 자기 라이브러리의 상대 경로 동작 방식을 제공한다.

`RouteResolutionApi.resolvePath`는 어댑터와 파라미터를 사용하는 쪽에 매칭된 조상 정보를
제공한다. 링크 목적지는 해석하지 않는다. 사용자 정의 프레임워크 통합에서는
`AppHistoryApi.createHref`와 `navigate`를 직접 쓸 수 있다.

React Router 자체 API인 `useParams`, `useNavigate`, `useLocation`, `<Routes>`,
상대 `Link` 대상은 React Router 컨텍스트를 읽는다. 기존 v6 페이지는 암묵적인 페이지 매치를
유지하며, 명시적 페이지 라우터를 두면 이 폴백에서 벗어난다.
[페이지에 맞는 라우터 고르기](../building-plugins/10-page-routers.md)를 참고한다.

<a id="absolute-and-cross-plugin-navigation"></a>

## 절대 내비게이션과 플러그인 간 내비게이션

페이지 라우터는 상대 내비게이션의 범위를 자기 페이지로 한정한다. 라우트 참조에서 해석한
경로를 포함한 앱 기준 절대 목적지는 플러그인 간 내비게이션도 지원한다.

경계를 넘는 내비게이션을 위해 `@backstage/frontend-plugin-api`는
`useAppNavigate`와 `useAppHref`를 export한다. 이 둘은
[React Aria `RouterProvider`](https://react-spectrum.adobe.com/react-aria/routing.html)의
`navigate`와 `useHref` 프롭에 대응한다.
`useAppNavigate`는 앱에 `AppHistoryApi`가 등록되어 있으면 그것을 읽고, 없으면
React Router로 폴백한다. 그래서 같은 플러그인 코드가 새 프론트엔드 시스템과 기존 프론트엔드
시스템 양쪽에서 동작한다. 아래 예제가 `@backstage/core-plugin-api`에서 `useRouteRef`를
import하는 것도 이 폴백 때문이다. 이 훅은 두 시스템 모두에서 라우트 참조를 해석한다.

```tsx
import { useRouteRef } from '@backstage/core-plugin-api';
import { useAppNavigate } from '@backstage/frontend-plugin-api';
import { rootRouteRef } from '../routes';

export function useNavigateToSearchQuery() {
  const searchRoute = useRouteRef(rootRouteRef);
  const navigate = useAppNavigate();

  return (query: string) => {
    navigate(`${searchRoute()}?query=${encodeURIComponent(query)}`);
  };
}
```

`useAppHref`는 그 짝으로, 일반 `<a>` 등에 쓸 수 있도록 경로를 브라우저에서 바로 쓸 수 있는
href로 해석한다. React Router 폴백도 똑같이 적용된다.

선언적인 플러그인 간 링크는 `useRouteRef`로 라우트 참조를 해석하고
그 경로를 BUI `Link`에 넘긴다.

```tsx
import { useRouteRef } from '@backstage/frontend-plugin-api';
import { entityRouteRef } from '@backstage/plugin-catalog-react';
import { Link } from '@backstage/ui';

export function EntityNameLink(props: {
  kind: string;
  namespace: string;
  name: string;
}) {
  const entityHref = useRouteRef(entityRouteRef);
  if (!entityHref) {
    return <>{props.name}</>;
  }

  return (
    <Link
      href={entityHref({
        kind: props.kind,
        namespace: props.namespace,
        name: props.name,
      })}
    >
      {props.name}
    </Link>
  );
}
```

`useRouteRef`와 `useAppNavigate`를 함께 쓰면 프로그래밍 방식 내비게이션을 할 수 있다.
플러그인이 이미 `@backstage/plugin-catalog-react`의 `EntityRefLink`에 의존한다면,
그 링크는 새 프론트엔드 시스템에서는 앱 히스토리를 쓰고 기존 프론트엔드 시스템에서는
React Router 내비게이션을 유지한다.

## 페이지 마운트와 오류

자식을 어떻게 렌더링할지는 여전히 각 부모 익스텐션이 정한다. 라우트 매칭이 매칭되는
익스텐션을 모두 자동으로 렌더링하거나 부모 레이아웃을 대체하지는 않는다.

매칭된 페이지가 자체 오류 경계 밖에서 예외를 던지면, 앱은 설정된 오류 화면을 플러그인,
오류, 재시도 액션과 함께 렌더링한다. 이는 일치하는 라우트가 없을 때 쓰는 not-found 페이지와
별개다. 다른 구체적인 페이지 마운트로 이동하면 이전 실패가 지워지며, 일반적인 파라미터
변경으로는 정상 페이지가 다시 마운트되지 않는다.

페이지 콘텐츠는 앱 셸이 다시 렌더링될 때나 같은 페이지가 제공하는 URL 사이를 이동할 때도
마운트된 상태를 유지한다. 그래서 열린 대화 상자나 작성 중인 폼 입력 같은 로컬 상태가
보존된다. 페이지 헤더는 콘텐츠를 로드하는 동안이나 오류를 표시하는 동안에도 계속 보인다.

페이지 경로가 하위 페이지 라우트와 겹치면 설치 순서와 관계없이 명시적으로 등록한 페이지
경로가 이기고, 앱은 경고를 로그에 남긴다. 자체 인덱스 콘텐츠가 없는 페이지는 루트를 첫 번째
라우팅된 탭으로 리디렉션하므로, 부모 페이지에서도 자신의 탭에 도달할 수 있다.

암묵적인 React Router v6 호환성은 `ExtensionBoundary`와 별개로, 라우트를 가진 각
익스텐션의 출력에서 제공된다. 앱은 앱 크롬(chrome)을 위해 루트 호환성 프로젝션도 유지한다.
이 프로젝션 중 어느 것도 별도의 브라우저 히스토리를 소유하지 않는다. 명시적 페이지 라우터는
출력 안에서 이 호환성을 오버라이드한다.

## 테스트

`@backstage/frontend-test-utils`의 `renderInTestApp`과 `renderTestApp`은
메모리 내 `AppHistoryApi`를 구동하고, 내비게이션과 location 검증을 위해 렌더링 결과의
`apis.get(coreApis.appHistory)`로 이를 노출한다. 자세한 내용은
[테스트](../building-plugins/02-testing.md#navigation-and-app-history)를
참고한다.

## 모델의 한계

새 프론트엔드 시스템용으로 작성된 서드파티 크롬이 React Router v6 컨텍스트를 읽을 수 있기
때문에, 앱 루트는 여전히 이 컨텍스트를 프로젝션한다. 레거시 core-components도
React Router 의존성을 유지한다. 이 프로젝션은 임시다. 기존 프론트엔드 시스템과 레거시
core-components가 완전히 사용 중단(deprecated)되면 앱 루트는 더 이상 React Router v6
컨텍스트를 프로젝션하지 않는다.

페이지 라우터는 컴포넌트 라이브러리에 중립적인 `RoutingProvider`를 제공한다. 이 프로바이더의
훅은 각 사용처의 라우트 범위에서 실행되며 href 생성, 내비게이션, 현재 브라우저 pathname을
반환한다. 생성된 href와 pathname에는 배포 basename이 포함된다. 내비게이션은 작성한 원래
대상을 받는다. 명시적이든 암묵적이든 페이지 라우터 밖에서는 기본값이 엄격한 프레임워크
동작 방식으로 앱 히스토리를 쓴다.

Backstage UI는 `BUIProvider`로 `useNavigation` 훅을 받는다. 앱은 이 훅을 공개
`useRoutingIntegration` 계약에 바인딩한다. 다른 컴포넌트 라이브러리도 BUI 의존성이나 중복된
해석 없이 같은 계약을 사용할 수 있다. 별도로 고정된 V2 BUI 통합은 오래된 사용처를 위해
React Router 동작을 유지하며, 중첩 프로바이더로 보존된다.

BUI 컨트롤은 이 통합을 로컬 React Aria 프로바이더에 바인딩한다. 링크 활성화와 브라우저
네이티브 동작은 React Aria가 맡는다. BUI는 라우팅 라이브러리를 감지하거나 수정 키를 누른
클릭을 직접 처리하지 않는다. 이 통합은 BUI 컨트롤에 적용된다. React Aria를 직접 쓰는
플러그인은 공개 라우팅 API로
[RouterLink와 조합](../building-plugins/10-page-routers.md#use-react-aria-components-directly)할
수 있다.

앱은 React 루트가 해체되거나 핫 리프레시가 기존 루트 안에서 앱을 교체할 때 브라우저 히스토리
리스너를 해제한다. 교체된 앱은 자체 부트스트랩 흐름을 시작한다. React StrictMode에서 같은
앱의 effect를 다시 실행해도 리스너는 활성 상태로 유지된다.

`AppHistoryApi`에는 공유 차단(blocker) 계약이 없으므로, 라우터 라이브러리는 자기 페이지
안에서 시작된 내비게이션은 막을 수 있지만 다른 곳에서 시작된 내비게이션은 막을 수 없다.

## 리디렉션 호환성

설정된 리디렉션과 페이지는 구체성 순위를 공유한다. 더 구체적인 페이지가 넓은 리디렉션보다
우선한다. 패턴이 같으면 리디렉션이 이긴다.
리디렉션 목적지는 URL 템플릿이다. 이름 있는 파라미터를 세그먼트 안에 넣을 수 있고,
스플랫은 경로, 쿼리, 프래그먼트 어디에나 둘 수 있다.
파라미터 값은 URL 인코딩되며, 스플랫의 경로 구분자는 유지된다.

끝의 슬래시는 유지된다. 생략한 쿼리와 프래그먼트 구성 요소는 들어오는 값을 물려받는다.
명시적으로 비운 구성 요소(`?`와 `#`)는 값을 지운다.

배포 basename 매칭은 대소문자를 구분하지 않으며, 나머지 경로의 철자는 바꾸지 않는다.
기존 React Router 앱을 업그레이드하면, 저장된 브라우저 히스토리 엔트리는 새로 고침할 때나
뒤로 가기·앞으로 가기로 도달할 때 모두 사용자 상태를 유지한다. 앱이 소유한 내비게이션 상태는
형태가 레거시 라우터 메타데이터와 비슷하더라도, 브라우저 Navigation API 유무와 관계없이
그대로 보존된다.
