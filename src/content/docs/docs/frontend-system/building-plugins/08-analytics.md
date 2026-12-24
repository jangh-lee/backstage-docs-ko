---
title: 플러그인 분석(analytics)
slug: docs/frontend-system/building-plugins/analytics
description: Backstage 인스턴스의 사용량 측정
sidebar:
  label: 분석
---

Backstage 인스턴스를 구축하고 유지하며 개선하는 일에는 큰 투자가 들 수 있다. 이 투자의 효과를 측정할 수 있도록 Backstage는 이벤트 기반 분석 API를 제공한다. 앱 통합 담당자는 원하는 분석 도구로 Backstage 사용 현황을 수집하고 분석할 수 있고, 플러그인 개발자는 주요 사용자 상호작용을 계측하는 표준 인터페이스를 쓸 수 있다.

## 개념

- <strong>이벤트(event)</strong>는 최소한 `action`(예: `click`)과 `subject`(예: `클릭한 대상`)로 구성된다.
- <strong>속성(attribute)</strong>은 이벤트마다 추가로 제공할 수 있는 차원 데이터이며, 키/값 쌍으로 표현한다. 위 예에서 사용자가 클릭해 이동한 URL은 `{ "to": "/a/page" }`처럼 나타낼 수 있다.
- <strong>컨텍스트(context)</strong>는 이벤트가 발생한 더 넓은 맥락을 나타낸다. 기본적으로 `pluginId`와 `extensionId`를 포함한다.

이렇게 이벤트를 나눠 구성하면 여러 수준의 상세도로 분석할 수 있다. "특정 라우트에서 가장 많이 클릭된 대상은 무엇인가" 같은 아주 세부적인 질문과 "내 Backstage 인스턴스에서 가장 많이 쓰이는 플러그인은 무엇인가" 같은 상위 수준의 질문에 모두 답할 수 있다.

## 지원하는 분석 도구

이벤트를 받아 분석 도구로 전달하는 데 필요한 것은 [AnalyticsApi][analytics-api-type]의 구체적인 구현뿐이다. 널리 쓰이는 통합은 플러그인으로 패키징해 제공한다. 아래에서 사용하는 분석 도구를 찾을 수 있다.

| 분석 도구                             | 지원 상태      |
| ------------------------------------- | -------------- |
| [Google Analytics][ga]                | 지원 ✅        |
| [Google Analytics 4][ga4]             | 지원 ✅        |
| [New Relic Browser][newrelic-browser] | 커뮤니티 ✅    |
| [Matomo][matomo]                      | 커뮤니티 ✅    |
| [Quantum Metric][qm]                  | 커뮤니티 ✅    |
| [Generic HTTP][generic-http]          | 커뮤니티 ✅    |

통합을 제안하려면 조직에서 쓰는 분석 도구로 [이슈를 열어][add-tool] 주길 바란다. 직접 통합을 기여하려면 [통합 작성](#통합-작성)으로 이동한다.

[ga]: https://github.com/backstage/community-plugins/blob/main/workspaces/analytics/plugins/analytics-module-ga/README.md
[ga4]: https://github.com/backstage/community-plugins/blob/main/workspaces/analytics/plugins/analytics-module-ga4/README.md
[newrelic-browser]: https://github.com/backstage/community-plugins/blob/main/workspaces/analytics/plugins/analytics-module-newrelic-browser/README.md
[qm]: https://github.com/quantummetric/analytics-module-qm/blob/main/README.md
[matomo]: https://github.com/backstage/community-plugins/blob/main/workspaces/analytics/plugins/analytics-module-matomo/README.md
[add-tool]: https://github.com/backstage/backstage/issues/new?assignees=&labels=plugin&template=plugin_template.md&title=%5BAnalytics+Module%5D+THE+ANALYTICS+TOOL+TO+INTEGRATE
[int-howto]: #통합-작성
[analytics-api-type]: https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.AnalyticsApi.html
[generic-http]: https://github.com/pfeifferj/backstage-plugin-analytics-generic/blob/main/README.md

## 주요 이벤트

설치한 플러그인에 따라 수집될 수 있는 이벤트를 다음 표에 정리했다.

| Action      | Subject | 기타 참고 |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `navigate`  | 이동한 페이지의 URL.                                                                                                                         | 라우트 위치가 바뀌면 즉시 발생한다. 단, 연관된 플러그인/라우트 데이터가 불분명하면 그 데이터가 확정된 뒤, 다음 이벤트나 문서 언로드 직전에 발생한다. 현재 라우트의 파라미터가 속성으로 포함된다. |
| `click`     | 클릭한 링크의 텍스트.                                                                                                                          | `to` 속성은 클릭해 이동한 URL이다.                                                                                                                                                                                                                                                   |
| `create`    | 생성 중인 소프트웨어의 `name`. 해당 소프트웨어 템플릿이 `name` 속성을 요청하지 않으면 `new {templateName}` 문자열을 대신 쓴다. | 컨텍스트에 템플릿의 참조(예: `template:default/template-name`)로 설정된 `entityRef`가 들어 있다. `value`는 템플릿 실행으로 절약한 시간(분)이며, 템플릿에 `backstage.io/time-saved` 어노테이션이 있으면 그 값을 기준으로 한다.                                       |
| `search`    | 검색창 컴포넌트에 입력한 검색어.                                                                                                               | 컨텍스트에 검색 범위를 제한하는 `types`를 나타내는 `searchTypes`가 들어 있다. `value`는 쿼리의 전체 검색 결과 수다. 권한 프레임워크를 쓰면 이 값이 보이지 않을 수 있다.                                                                          |
| `discover`  | 클릭한 검색 결과의 제목                                                                                                                 | `value`는 결과 순위다. `to` 속성도 함께 제공된다.                                                                                                                                                                                                                                  |
| `not-found` | 찾을 수 없음 페이지가 표시된 리소스의 경로                                                                                                         | 최소한 TechDocs에서 발생시킨다.                                                                                                                                                                                                                                                                         |

수집하고 싶은 이벤트가 있다면, 원하는 이벤트와 그 이벤트로 답하고 싶은 질문을 적어 [이슈를 열어](https://github.com/backstage/backstage/issues/new?assignees=&labels=enhancement&template=feature_template.md&title=[Analytics%20Event]:%20THE+EVENT+TO+CAPTURE) 주길 바란다. 직접 계측을 기여하려면 [이벤트 수집](#이벤트-수집)으로 이동한다.

_OSS 플러그인 메인테이너는 위 표에 자신의 이벤트를 자유롭게 문서화해도 된다._

## 통합 작성

분석 이벤트 전달은 Backstage [유틸리티 API](../utility-apis/01-index.md)로 구현한다. 제공하는 API에는 `AnalyticsEvent` 객체를 받는 `captureEvent` 메서드 하나만 있으면 된다.

통합을 제공하려면 `@backstage/plugin-app-react`의 `AnalyticsImplementationBlueprint`를 사용한다. 같은 패키지가 통합에 명시적으로 타입을 지정하는 `AnalyticsImplementation`과 그 팩토리용 `AnalyticsImplementationFactory`도 내보낸다. `AnalyticsImplementation`은 `@backstage/frontend-plugin-api`가 아니라 이 패키지에서 가져온다. 이벤트 타입, 분석 API, `useAnalytics`, `AnalyticsContext`는 계속 `@backstage/frontend-plugin-api`에 있다.

`AnalyticsImplementationBlueprint`를 사용한 간단한 구현은 다음과 같다.

```ts
import { AnalyticsImplementationBlueprint } from '@backstage/plugin-app-react';

export const acmeAnalyticsImplementation =
  AnalyticsImplementationBlueprint.make({
    name: 'acme',
    params: define =>
      define({
        deps: {},
        factory() {
          return {
            captureEvent: event => {
              window._AcmeAnalyticsQ.push(event);
            },
          };
        },
      }),
  });
```

실제로는 인스턴스 생성 로직을 캡슐화하고 일부 값을 설정에서 가져오는 편이 좋다. 더 완전한 예시는 다음과 같다.

```ts
import {
  AnalyticsApi,
  AnalyticsEvent,
  configApiRef,
} from '@backstage/frontend-plugin-api';
import { AnalyticsImplementationBlueprint } from '@backstage/plugin-app-react';
import { AcmeAnalytics } from 'acme-analytics';

class AcmeAnalyticsImpl implements AnalyticsApi {
  private constructor(accountId: number) {
    AcmeAnalytics.init(accountId);
  }

  static fromConfig(config) {
    const accountId = config.getString('app.analytics.acme.id');
    return new AcmeAnalyticsImpl(accountId);
  }

  captureEvent(event: AnalyticsEvent) {
    const { action, ...rest } = event;
    AcmeAnalytics.send(action, rest);
  }
}

export const acmeAnalyticsImplementation =
  AnalyticsImplementationBlueprint.make({
    name: 'acme',
    params: define =>
      define({
        deps: { configApi: configApiRef },
        factory: ({ configApi }) => AcmeAnalyticsImpl.fromConfig(configApi),
      }),
  });
```

내부 도구가 아니라 외부 분석 서비스와 통합한다면 API 구현을 플러그인으로 기여하는 것도 고려해 보자.

관례상 이런 패키지의 이름은 `@backstage/analytics-module-[name]`으로 짓고, 설정은 `app.analytics.[name]` 아래에 둔다.

### 사용자 아이덴티티 처리

연동하는 분석 플랫폼에 사용자 아이덴티티라는 개념이 있다면 다음 관례에 따라 이를 (선택적으로) 지원할 수 있다.

- 구현을 인스턴스화할 때 `identityApi`를 의존성 중 하나로 받을 수 있게 한다.
- `identityApi`의 `getBackstageIdentity()` 메서드가 반환하는 `userEntityRef`를 분석 플랫폼에 보낼 사용자 ID의 기준으로 쓴다.

## 이벤트 수집

컴포넌트에서 이벤트를 계측하려면 먼저 `@backstage/frontend-plugin-api`가 제공하는 `useAnalytics()` 훅으로 분석 트래커를 가져온다. 트래커의 `captureEvent` 메서드는 `action`과 `subject`를 인자로 받는다.

```ts
import { useAnalytics } from '@backstage/frontend-plugin-api';

const analytics = useAnalytics();
analytics.captureEvent('deploy', serviceName);
```

수집하는 이벤트는 일반적인 클릭이나 UI 라이프사이클 이벤트가 아니라, 사용자의 의도와 해당 플러그인이 고유하게 책임지는 도메인 액션을 반영해야 한다. `@backstage/ui`의 많은 컴포넌트(`Link`, `ButtonLink`, `Tab`, `MenuItem`, `Tag`, `Table` 행 등)는 `click` 이벤트를 자동으로 수집하는 경우가 많아서, 내비게이션 성격의 클릭을 직접 계측할 일은 드물다. 이런 컴포넌트가 알맞은 UI 요소이지만 기본 이벤트가 원하는 것과 다르다면 `noTrack` prop으로 기본 이벤트를 끄고, 직접 만든 클릭 핸들러에서 `captureEvent`를 호출한다.

### 추가 속성 제공

이벤트와 관련이 있다면 세 번째 인자인 `options`로 차원 `attributes`와 숫자 `value`를 추가로 제공할 수 있다.

```ts
analytics.captureEvent('merge', pullRequestName, {
  value: pullRequestAgeInMinutes,
  attributes: {
    org,
    repo,
  },
});
```

위 예시에서는 다음과 비슷한 이벤트가 수집된다.

```json
{
  "action": "merge",
  "subject": "Name of Pull Request",
  "value": 60,
  "attributes": {
    "org": "some-org",
    "repo": "some-repo"
  }
}
```

### 이벤트에 컨텍스트 제공

`attributes` 옵션은 계측 중인 컴포넌트 안에서 얻을 수 있는 세부 정보를 수집하는 데 알맞다. React 트리의 상위에서만 알 수 있는 메타데이터를 수집하거나, 앱 통합 담당자가 공통 값으로 서로 다른 이벤트를 집계하게 하려면 `<AnalyticsContext>`를 사용한다.

```tsx
import { AnalyticsContext, useAnalytics } from '@backstage/frontend-plugin-api';

const MyComponent = ({ value }) => {
  const analytics = useAnalytics();
  const handleClick = () => analytics.captureEvent('check', value);
  return <SomeThing value={value} onClick={handleClick} />;
};

const MyWrapper = () => {
  return (
    <AnalyticsContext attributes={{ segment: 'xyz' }}>
      <MyComponent value={'Some Value'} />
    </AnalyticsContext>
  );
};
```

위 예시에서 `<SomeThing />`을 클릭하면 다음과 비슷한 분석 이벤트가 발생한다.

```json
{
  "action": "check",
  "subject": "Some Value",
  "context": {
    "segment": "xyz"
  }
}
```

위 예시에서는 간결하게 보이려고 Backstage 코어가 제공하는 컨텍스트 키(`pluginId`, `extensionId`)를 생략했다. 실제로는 이 값들이 직접 제공한 컨텍스트와 함께 포함된다.

분석 컨텍스트는 중첩할 수 있다. 값은 React 트리를 따라 내려가며 병합되고, 같은 키는 덮어쓴다.

### 이벤트 이름 짓기

이벤트는 여러 수준의 세분성으로 분석할 수 있도록 구성 요소별로 나뉜다. 분석할 때도 이 유연성을 유지하려면 각 수준의 상세 정보를 분리해 두는 것이 중요하다.

- 지나치게 구체적인 `action`은 피한다. 예를 들어 `filterEntityTable` 대신 `filter`만 action으로 쓰고, `EntityTable`은 이벤트의 `context`로 지정되게 한다. 대개 `filter` 이벤트를 수집한 `extensionId`의 일부로 자동 지정된다.

- 반대로 이벤트에 `attributes`를 추가하거나 `context`를 두를 때는 기존 이벤트를 살펴보고, 수집하려는 데이터가 기존 이벤트의 `attributes`나 `context`와 의도, 타입, 내용까지 맞는지 확인한다. 예를 들어 카탈로그와 관련된 이벤트는 흔히 `entityRef` 컨텍스트 키를 포함한다. 같은 키와 값을 쓰면 여러 플러그인에서 계측한 이벤트를 쉽게 집계할 수 있다.

### 이벤트 수집 단위 테스트

`@backstage/frontend-test-utils` 패키지의 `mockApis.analytics()` 헬퍼를 단위 테스트에서 사용하면 수집된 분석 이벤트를 감시하고 검증할 수 있다.

다음과 같이 사용한다.

```tsx
import { render, fireEvent, waitFor } from '@testing-library/react';
import { analyticsApiRef } from '@backstage/frontend-plugin-api';
import {
  mockApis,
  TestApiProvider,
  wrapInTestApp,
} from '@backstage/frontend-test-utils';

describe('SomeComponent', () => {
  it('should capture event on click', () => {
    const apiSpy = mockApis.analytics();

    const { getByText } = render(
      wrapInTestApp(
        <TestApiProvider apis={[[analyticsApiRef, apiSpy]]}>
          <SomeComponentUnderTest />
        </TestApiProvider>,
      ),
    );

    fireEvent.click(getByText('some component text'));

    await waitFor(() => {
      expect(apiSpy.getEvents()[0]).toMatchObject({
        action: 'expected action',
        subject: 'expected subject',
        attributes: {
          foo: 'bar',
        },
      });
    });
  });
});
```
