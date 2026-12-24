---
title: 플러그인 분석
description: Backstage 인스턴스의 사용량을 측정한다.
---

:::caution[레거시 문서]

이 절은 레거시 플러그인 문서에 속한다. 새 프론트엔드 시스템 버전은 [플러그인 분석](../frontend-system/building-plugins/08-analytics.md)을 참고한다. 여기서 설명하는 개념과 이벤트는 기존 프론트엔드 시스템과 새 프론트엔드 시스템에 모두 적용된다.

:::

Backstage 인스턴스를 구축하고 운영하며 개선하는 일에는 큰 투자가 들 수 있다. 이 투자의 효과를 측정할 수 있도록 Backstage는 이벤트 기반 분석 API를 제공한다. 앱 통합 담당자는 이 API로 원하는 분석 도구에서 Backstage 사용 현황을 수집하고 분석할 수 있고, 플러그인 개발자는 주요 사용자 상호작용을 계측하는 표준 인터페이스를 쓸 수 있다.

## 개념

- <strong>이벤트(event)</strong>는 최소한 `action`(예: `click`)과 `subject`(예: `클릭한 대상`)로 구성된다.
- <strong>속성(attribute)</strong>은 이벤트마다 추가로 제공할 수 있는 차원 데이터로, 키/값 쌍 형태다. 위 예시를 이어 가면, 사용자가 클릭해서 이동한 URL은 `{ "to": "/a/page" }`처럼 나타낼 수 있다.
- <strong>컨텍스트(context)</strong>는 이벤트가 발생한 더 넓은 맥락을 나타낸다. 기본적으로 `pluginId`, `extension`, `routeRef` 같은 정보가 제공된다.

이렇게 이벤트를 나누어 구성하면 여러 수준으로 분석할 수 있다. "특정 라우트에서 가장 많이 클릭된 대상은 무엇인가" 같은 세밀한 질문에도, "Backstage 인스턴스에서 가장 많이 쓰이는 플러그인은 무엇인가" 같은 높은 수준의 질문에도 답할 수 있다.

## 지원하는 분석 도구

이벤트를 받아 분석 도구로 전달하는 데 필요한 것은 [AnalyticsApi][analytics-api-type]의 구체적인 구현뿐이다. 자주 쓰는 통합은 플러그인으로 패키징해 제공한다. 아래에서 사용하는 분석 도구를 찾아보자.

| 분석 도구                             | 지원 상태      |
| ------------------------------------- | -------------- |
| [Google Analytics 4][ga4]             | 지원 ✅        |
| [New Relic Browser][newrelic-browser] | 커뮤니티 ✅    |
| [Matomo][matomo]                      | 커뮤니티 ✅    |
| [Quantum Metric][qm]                  | 커뮤니티 ✅    |
| [Generic HTTP][generic-http]          | 커뮤니티 ✅    |

통합을 제안하려면 조직에서 쓰는 분석 도구를 지원해 달라고 [이슈를 등록][add-tool]한다. 직접 통합을 기여하고 싶다면 [통합 작성][int-howto]으로 이동한다.

[ga4]: https://github.com/backstage/community-plugins/blob/main/workspaces/analytics/plugins/analytics-module-ga4/README.md
[newrelic-browser]: https://github.com/backstage/community-plugins/blob/main/workspaces/analytics/plugins/analytics-module-newrelic-browser/README.md
[qm]: https://github.com/quantummetric/analytics-module-qm/blob/main/README.md
[matomo]: https://github.com/backstage/community-plugins/blob/main/workspaces/analytics/plugins/analytics-module-matomo/README.md
[add-tool]: https://github.com/backstage/backstage/issues/new?assignees=&labels=plugin&template=plugin_template.md&title=%5BAnalytics+Module%5D+THE+ANALYTICS+TOOL+TO+INTEGRATE
[int-howto]: #통합-작성
[analytics-api-type]: https://backstage.io/api/stable/types/_backstage_core-plugin-api.index.AnalyticsApi.html
[generic-http]: https://github.com/pfeifferj/backstage-plugin-analytics-generic/blob/main/README.md

## 주요 이벤트

다음 표는 설치한 플러그인에 따라 캡처될 수 있는 이벤트를 정리한 것이다.

| Action      | Subject                                                                                                                                  | 기타 참고                                                                                                                                                                                                                                                                     |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `navigate`  | 이동한 페이지의 URL.                                                                                                                     | 라우트 위치가 바뀌면 즉시 발생한다. 연결된 플러그인·라우트 데이터가 불분명하면, 해당 데이터가 파악된 뒤 다음 이벤트 직전이나 문서 언로드 직전에 발생한다. 현재 라우트의 파라미터가 속성으로 포함된다. |
| `click`     | 클릭한 링크의 텍스트.                                                                                                                    | `to` 속성은 클릭해서 이동한 URL이다.                                                                                                                                                                                                                                          |
| `create`    | 생성하는 소프트웨어의 `name`. 소프트웨어 템플릿에서 `name` 속성을 요청하지 않으면 `new {templateName}` 문자열을 대신 쓴다.                 | 컨텍스트에 템플릿의 참조(예: `template:default/template-name`)로 설정된 `entityRef`가 들어 있다. `value`는 템플릿 실행으로 절약한 시간(분)이며, 템플릿에 `backstage.io/time-saved` 어노테이션이 있으면 그 값을 기준으로 한다. |
| `search`    | 검색창 컴포넌트에 입력한 검색어.                                                                                                         | 컨텍스트에 검색을 제한하는 `types`를 나타내는 `searchTypes`가 들어 있다. `value`는 쿼리의 전체 검색 결과 수다. 권한 프레임워크를 쓰면 이 값이 보이지 않을 수 있다.                  |
| `discover`  | 클릭한 검색 결과의 제목                                                                                                                  | `value`는 결과 순위다. `to` 속성도 함께 제공된다.                                                                                                                                                                                                                             |
| `not-found` | 페이지를 찾을 수 없음으로 이어진 리소스의 경로                                                                                           | 최소한 TechDocs에서 발생시킨다.                                                                                                                                                                                                                                               |

캡처되기를 바라는 이벤트가 있으면 원하는 이벤트와 그 이벤트로 답하고 싶은 질문을 적어 [이슈를 등록](https://github.com/backstage/backstage/issues/new?assignees=&labels=enhancement&template=feature_template.md&title=[Analytics%20Event]:%20THE+EVENT+TO+CAPTURE)한다. 직접 계측을 기여하고 싶다면 [이벤트 캡처](#이벤트-캡처)로 이동한다.

_OSS 플러그인 메인테이너는 위 표에 자신의 이벤트를 자유롭게 문서화해도 된다._

## 통합 작성

분석 이벤트 전달은 Backstage 유틸리티 API로 구현한다. 오류나 SCM 인증에 사용자 정의 API 구현을 제공할 수 있듯이, 분석도 마찬가지다.

제공할 API는 `AnalyticsEvent` 객체를 받는 `captureEvent` 메서드 하나만 있으면 된다.

```ts
import {
  analyticsApiRef,
  AnalyticsEvent,
  AnyApiFactory,
  createApiFactory,
} from '@backstage/core-plugin-api';

export const apis: AnyApiFactory[] = [
  createApiFactory(analyticsApiRef, {
    captureEvent: (event: AnalyticsEvent) => {
      window._AcmeAnalyticsQ.push(event);
    },
  }),
];

// 새 프론트엔드 시스템용으로 빌드하는 경우:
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

실제로는 인스턴스 생성 로직을 캡슐화하고 일부 정보는 설정에서 가져오는 편이 좋다. 더 완전한 예시는 다음과 같다.

```ts
import {
  AnalyticsApi,
  analyticsApiRef,
  AnalyticsEvent,
  AnyApiFactory,
  configApiRef,
  createApiFactory,
} from '@backstage/core-plugin-api';
import { AcmeAnalytics } from 'acme-analytics';

class AcmeAnalytics implements AnalyticsApi {
  private constructor(accountId: number) {
    AcmeAnalytics.init(accountId);
  }

  static fromConfig(config) {
    const accountId = config.getString('app.analytics.acme.id');
    return new AcmeAnalytics(accountId);
  }

  captureEvent(event: AnalyticsEvent) {
    const { action, ...rest } = event;
    AcmeAnalytics.send(action, rest);
  }
}

export const apis: AnyApiFactory[] = [
  createApiFactory({
    api: analyticsApiRef,
    deps: { configApi: configApiRef },
    factory: ({ configApi }) => AcmeAnalytics.fromConfig(configApi),
  }),
];

// 새 프론트엔드 시스템용으로 빌드하는 경우:
import { AnalyticsImplementationBlueprint } from '@backstage/plugin-app-react';

export const acmeAnalyticsImplementation =
  AnalyticsImplementationBlueprint.make({
    name: 'acme',
    params: define =>
      define({
        deps: { configApi: configApiRef },
        factory: ({ configApi }) => AcmeAnalytics.fromConfig(configApi),
      }),
  });
```

분석 서비스(내부 도구가 아닌)와 통합한다면 API 구현을 플러그인으로 기여하는 것을 고려해 보자.

관례상 이런 패키지의 이름은 `@backstage/analytics-module-[name]`으로 짓고, 설정은 `app.analytics.[name]` 아래에 둔다.

### 사용자 아이덴티티 처리

통합하려는 분석 플랫폼에 사용자 아이덴티티라는 개념이 있다면, 다음 관례를 따라 (선택적으로) 이를 지원할 수 있다.

- `fromConfig` 정적 메서드에서 옵션 중 하나로 `identityApi`를 받아 구현을 인스턴스화할 수 있게 한다.
- 분석 플랫폼에 보내는 사용자 ID의 기준으로 `identityApi`의 `getBackstageIdentity()` 메서드가 반환하는 `userEntityRef`를 쓴다.

예시는 다음과 같다.

```typescript
import {
  AnalyticsApi,
  analyticsApiRef,
  AnyApiFactory,
  configApiRef,
  createApiFactory,
  identityApiRef,
  IdentityApi,
} from '@backstage/core-plugin-api';

// userId로 선택적으로 초기화하는 구현.
class AcmeAnalytics implements AnalyticsApi {
  private constructor(accountId: number, identityApi?: IdentityApi) {
    if (identityApi) {
      identityApi.getBackstageIdentity().then(identity => {
        AcmeAnalytics.init(accountId, {
          userId: identity.userEntityRef,
        });
      });
    } else {
      AcmeAnalytics.init(accountId);
    }
  }

  static fromConfig(config, options) {
    const accountId = config.getString('app.analytics.acme.id');
    return new AcmeAnalytics(accountId, options.identityApi);
  }
}

// 구현은 다음과 같이 인스턴스화한다:
export const apis: AnyApiFactory[] = [
  createApiFactory({
    api: analyticsApiRef,
    deps: { configApi: configApiRef, identityApi: identityApiRef },
    factory: ({ configApi, identityApi }) =>
      AcmeAnalytics.fromConfig(configApi, {
        identityApi,
      }),
  }),
];
```

## 이벤트 캡처

컴포넌트에서 이벤트를 계측하려면 먼저 `@backstage/core-plugin-api`가 제공하는 `useAnalytics()` 훅으로 분석 트래커를 가져온다. 트래커의 `captureEvent` 메서드는 `action`과 `subject`를 인자로 받는다.

```ts
import { useAnalytics } from '@backstage/core-plugin-api';

const analytics = useAnalytics();
analytics.captureEvent('deploy', serviceName);
```

### 추가 속성 제공

이벤트와 관련이 있다면 세 번째 인자인 `options`로 차원 데이터 `attributes`와 숫자 `value`를 추가로 제공할 수 있다.

```ts
analytics.captureEvent('merge', pullRequestName, {
  value: pullRequestAgeInMinutes,
  attributes: {
    org,
    repo,
  },
});
```

위 예시에서는 다음과 비슷한 객체가 이벤트로 캡처된다.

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

### 이벤트의 컨텍스트 제공

`attributes` 옵션은 계측하는 컴포넌트 안에서 알 수 있는 세부 정보를 캡처하는 데 알맞다. React 트리의 위쪽에서만 알 수 있는 메타데이터를 캡처하거나, 앱 통합 담당자가 공통 값으로 서로 다른 이벤트를 집계하도록 하려면 `<AnalyticsContext>`를 쓴다.

```tsx
import { AnalyticsContext, useAnalytics } from '@backstage/core-plugin-api';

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

위 예시에서는 간결하게 보이도록 Backstage 코어가 제공하는 컨텍스트 키(`pluginId`, `extension`, `routeRef`)를 생략했다. 실제로는 이 정보가 사용자가 제공한 추가 컨텍스트와 함께 포함된다.

분석 컨텍스트는 중첩할 수 있다. 값은 React 트리를 따라 내려가며 병합되고, 키는 덮어쓸 수 있다.

### 이벤트 이름 짓기 고려 사항

이벤트를 구성 요소로 나누는 것은 다양한 세분화 수준에서 분석하기 위해서다. 분석할 때도 이 유연성을 유지하려면 각 수준의 정보를 분리해 두는 것이 중요하다.

- 지나치게 구체적인 `action`은 피한다. 예를 들어 `filterEntityTable` 대신 `filter`를 action으로 쓰고, `EntityTable`은 이벤트의 `context`로 지정하게 한다(`filter` 이벤트가 캡처된 `extension`의 일부로 대개 자동으로 지정된다).

- 반대로 이벤트에 `attributes`나 `context`를 추가할 때는 기존 이벤트를 살펴보고, 캡처하려는 데이터가 기존 이벤트의 `attributes`나 `context`와 의도, 타입, 심지어 내용까지 일치하는지 확인한다. 예를 들어 카탈로그와 관련된 이벤트는 컨텍스트 키로 `entityRef`를 포함하는 경우가 많다. 이벤트에서 같은 키와 값을 쓰면 여러 플러그인에서 계측한 이벤트를 쉽게 집계할 수 있다.

### 이벤트 캡처 단위 테스트

`@backstage/test-utils` 패키지에는 `MockAnalyticsApi` 구현이 들어 있다. 단위 테스트에서 이 구현으로 캡처된 분석 이벤트를 감시하고 검증할 수 있다.

사용법은 다음과 같다.

```tsx
import { render, fireEvent, waitFor } from '@testing-library/react';
import { analyticsApiRef } from '@backstage/core-plugin-api';
import {
  MockAnalyticsApi,
  TestApiProvider,
  wrapInTestApp,
} from '@backstage/test-utils';

describe('SomeComponent', () => {
  it('should capture event on click', () => {
    // 목 분석 API로 이벤트 캡처를 감시한다.
    const apiSpy = new MockAnalyticsApi();

    // 테스트 대상 컴포넌트를 렌더링한다
    const { getByText } = render(
      wrapInTestApp(
        <TestApiProvider apis={[[analyticsApiRef, apiSpy]]}>
          <SomeComponentUnderTest />
        </TestApiProvider>,
      ),
    );

    // 이벤트 캡처를 일으키는 이벤트를 발생시킨다.
    fireEvent.click(getByText('some component text'));

    // 이벤트가 기대한 데이터로 캡처됐는지 검증한다.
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
