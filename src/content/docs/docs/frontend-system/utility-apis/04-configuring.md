---
title: 유틸리티 API 설정하기
slug: docs/frontend-system/utility-apis/configuring
description: 유틸리티 API 설정, 확장, 오버라이드
sidebar:
  label: 설정하기
---

유틸리티 API는 익스텐션이므로 설정 가능성과, 다른 익스텐션이 붙을 수 있는 입력을 선택적으로 더할 수 있다. 이 절에서는 이런 유틸리티 API를 사용하는 입장에서 이 기능을 활용하는 방법을 설명한다.

## 설정하기

유틸리티 API 익스텐션을 설정하려면 먼저 그 ID를 알아야 한다. ID는 API 참조 ID로 만들어진다. 자세한 내용은 [이름 짓기 패턴 문서](../architecture/50-naming-patterns.md)를 참고한다.

[만들기 절](./02-creating.md)의 work API 예제는 ID가 `api:plugin.example.work`다. 이 API를 비롯한 모든 익스텐션은 app-config의 `app.extensions` 절에서 설정한다.

```yaml title="in e.g. app-config.yaml or app-config.production.yaml"
app:
  extensions:
    - api:plugin.example.work:
        config:
          goSlow: false
    -  # ... 다른 익스텐션
```

`extensions`는 목록이라는 점(앞의 `-`에 주의), 그리고 `api:plugin.example.work` 항목이 객체여서 `config` 키를 그 아래로 들여 써야 한다는 점이 중요하다. 이 두 가지를 제대로 하지 않으면 애플리케이션이 제대로 시작되지 않을 수 있다.

어떤 파라미터를 지원하는지는 익스텐션 설정 스키마에 나온다. 여기서는 `goSlow` 익스텐션 설정 값을 오버라이드해 기본값을 대체한다.

## 입력에 익스텐션 붙이기

다른 익스텐션 유형과 마찬가지로, 유틸리티 API에 입력 첨부를 더하려면 그 첨부의 `attachTo` 절이 유틸리티 API의 ID와 입력 이름을 가리키도록 선언한다.

잘 만든 입력 지원 익스텐션에는 이런 첨부를 만들도록 돕는 익스텐션 생성 함수가 있는 경우가 많다. 이런 함수는 보통 `attachTo` 절을 대신 올바르게 설정해 주므로 직접 알아낼 필요가 없다.

## 유틸리티 API 구현 교체하기

다른 익스텐션 유형과 마찬가지로, [익스텐션 오버라이드](../architecture/25-extension-overrides.md)를 써서 유틸리티 API를 사용자 정의 구현으로 교체한다.

유틸리티 API는 원래 그 API를 제공한 플러그인의 모듈로만 오버라이드할 수 있다는 점에 주의한다. 다른 플러그인이나 다른 플러그인의 모듈로 API를 오버라이드하려 하면 충돌 오류가 난다.

```tsx title="in your app"
/* highlight-add-start */
import { createFrontendModule } from '@backstage/frontend-plugin-api';

class CustomWorkImpl implements WorkApi {
  /* ... */
}

const workModule = createFrontendModule({
  pluginId: 'work',
  extensions: [
    ApiBlueprint.make({
      params: {
        factory: createApiFactory({
          api: workApiRef,
          factory: () => new CustomWorkImpl(),
        }),
      },
    }),
  ],
});
/* highlight-add-end */

// 오버라이드를 createApp에 넘기는 것을 잊지 않는다
export default createApp({
  features: [
    // ... 다른 기능
    /* highlight-add-next-line */
    workModule,
  ],
});
```

이 예제에서는 오버라이드하는 익스텐션을 최소한으로 유지했지만, 다른 익스텐션과 마찬가지로 `deps`, 설정 가능성, 입력을 가질 수 있다. 자세한 내용은 [만들기 절](./02-creating.md)을 참고한다.

대체 익스텐션을 만들 때는 대개 해당하는 경우 원래 익스텐션의 설정 스키마나 입력 형태를 따라 하는 편이 좋다. 원래 익스텐션과 같은 방식으로 확장에 반응하므로 앱에 끼워 넣기가 더 쉬워진다.
