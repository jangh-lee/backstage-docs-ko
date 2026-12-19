---
title: 유틸리티 API 만들기
slug: docs/frontend-system/utility-apis/creating
description: 플러그인과 앱에서 새 유틸리티 API 만들기
sidebar:
  label: API 만들기
---

이 절에서는 유틸리티 API를 처음부터 만드는 방법과 기존 유틸리티 API에 설정 가능성과 입력을 더하는 방법을 설명한다. 기존 유틸리티 API를 기존 프론트엔드 시스템에서 마이그레이션하려면 [API 마이그레이션 절](../building-plugins/05-migrating.md#migrating-apis)을 참고한다.

## 유틸리티 API 계약 만들기

유틸리티 API를 노출하는 첫 단계는 TypeScript 계약과, 소비자가 구현에 접근할 때 쓰는 API 참조를 정의하는 것이다. 다른 플러그인도 API에 접근하게 하려면 따로 가져올 수 있도록 [플러그인의 `-react` 패키지](../../architecture-decisions/adr011-plugin-package-structure.md)에 정의해야 한다. 자기 플러그인 안에서만 쓸 API라면 플러그인 안에 정의해도 괜찮다. 이 예제에서는 어떤 작업을 수행하는 유틸리티 API를 노출하려는 Example 플러그인이 있다.

```tsx title="in @internal/plugin-example-react"
import { createApiRef } from '@backstage/frontend-plugin-api';

/**
 * Example 플러그인의 작업 인터페이스.
 * @public
 */
export interface WorkApi {
  /**
   * 작업을 수행한다.
   */
  doWork(): Promise<void>;
}

/**
 * {@link WorkApi}의 API 참조.
 * @public
 */
export const workApiRef = createApiRef<WorkApi>({
  id: 'plugin.example.work',
});
```

두 가지 모두 패키지에서 제대로 공개 내보내기를 해서 소비자가 쓸 수 있게 한다.

프론트엔드 시스템은 `ApiRef` id로 API를 소유한 플러그인을 추론한다. 그러므로
`plugin.<plugin-id>.*` 패턴을 써서 소유권을 명확히 드러낸다. 이렇게 하면 다른 플러그인이 실수로 여러분의 API를 오버라이드하지 못한다.

## 플러그인으로 익스텐션 제공하기

이제 플러그인 자신이 이 API와 기본 구현을 API 익스텐션 형태로 제공하려 한다. 이렇게 하면 사용자가 Example 플러그인을 설치할 때 Work 유틸리티 API 인스턴스도 앱에서 자동으로 쓸 수 있게 된다. Example 플러그인 자신뿐 아니라 다른 플러그인도 쓸 수 있다. 이 작업은 `-react` 패키지가 아니라 메인 플러그인 패키지에서 한다.

```tsx title="in @internal/plugin-example"
import {
  ApiBlueprint,
  createFrontendPlugin,
  storageApiRef,
  StorageApi,
} from '@backstage/frontend-plugin-api';
import { WorkApi, workApiRef } from '@internal/plugin-example-react';

class WorkImpl implements WorkApi {
  constructor(options: { storageApiRef: StorageApi }) {
    /* TODO */
  }
  async doWork() {
    /* TODO */
  }
}

const workApi = ApiBlueprint.make({
  name: 'work',
  params: defineParams =>
    defineParams({
      api: workApiRef,
      deps: { storageApi: storageApiRef },
      factory: ({ storageApi }) => {
        return new WorkImpl({ storageApi });
      },
    }),
});

/**
 * Example 플러그인.
 * @public
 */
export default createFrontendPlugin({
  pluginId: 'example',
  extensions: [exampleWorkApi],
});
```

설명을 위해 뼈대만 있는 구현 클래스와 API 익스텐션, 팩토리를 한 파일에 만들었다. 이것은 플러그인 패키지의 공개 영역으로 내보내지 않는다. 기본 내보내기인 플러그인만 내보낸다. 이제 플러그인을 설치한 사용자는 유틸리티 API도 자동으로 얻는다.

이 코드는 API 팩토리가 다른 유틸리티 API(여기서는 코어 스토리지 API)에 대한 의존성을 선언하는 방법도 보여 준다. 그 유틸리티 API의 인스턴스가 팩토리 함수에 전달된다.

work API의 익스텐션 ID는 종류 `api:` 뒤에 네임스페이스인 플러그인 ID, 구분자 `/`, 마지막으로 익스텐션에 붙인 이름이 이어진 형태다. 이 경우에는 `api:example/work`가 된다. 동작 방식은 [이름 짓기 패턴 문서](../architecture/50-naming-patterns.md)에서 자세히 볼 수 있다. 이제 이 ID로 app-config 등에서 API를 가리킬 수 있다. 플러그인 기능의 중심이 되는 API가 하나뿐이라면(대개 API 클라이언트) 익스텐션 이름을 생략해 `api:<pluginId>`만 남길 수도 있다.

## 지연 API 구현

API 구현을 비동기로 불러오려면 값을 프로미스로 선언한다.

```ts
export const workApiRef = createApiRef<Promise<WorkApi>>().with({
  id: 'plugin.example.work',
});
```

프로미스가 곧 API 값이다. 팩토리, 홀더 직접 조회, 의존성 모두
선언한 타입을 그대로 유지한다. `@backstage/frontend-plugin-api`의
`useApi` 훅은 프로미스를 풀어내고, 이행될 때까지 일시 중단(suspend)한다.

예를 들어 동적 import를 써서 API가 처음 요청될 때까지 구현 로딩을
미룰 수 있다.

```ts
import { ApiBlueprint, coreApis } from '@backstage/frontend-plugin-api';
import { workApiRef } from '@internal/plugin-example-react';

const workApi = ApiBlueprint.make({
  name: 'work',
  params: defineParams =>
    defineParams({
      api: workApiRef,
      deps: { storageApi: coreApis.storage },
      factory: async ({ storageApi }) => {
        const { WorkImpl } = await import('./WorkImpl');
        return new WorkImpl({ storageApi });
      },
    }),
});
```

구현을 따로 불러올 수 있도록 플러그인 진입점의 정적 import에서 빼 둔다.
프레임워크는 필요할 때 팩토리를 호출하고, 프로미스를 포함한 반환값을 캐시한다.
반복 조회는 같은 프로미스와, 그 프로미스가 이행한 구현 또는 거부 결과를 공유한다.

이 API에 의존하는 팩토리는 `Promise<WorkApi>`를 받는다. 구현이 필요할 때
프로미스를 await하거나, 나중에 쓰려고 프로미스를 보관할 수 있다.
프레임워크는 팩토리 의존성을 await하지 않는다. 의존하는 팩토리도 프로미스를
반환한다면 그 API 값도 프로미스로 선언한다. 여러 의존성을 한꺼번에 await하려면
`Promise.all`을 쓴다.

<a id="changing-an-api-to-a-promise"></a>

### API를 프로미스로 바꾸기

`ApiRef<WorkApi>`를 `ApiRef<Promise<WorkApi>>`로 바꾸면 공개 계약이 바뀐다.
이제 직접 조회와 팩토리 의존성은 프로미스를 받고, `useApi` 소비자는
일시 중단될 수 있다. 소비자와 사용자 정의 팩토리를 함께 고쳐야 한다.
프로미스 값 API를 오버라이드하는 쪽도 프로미스를 반환해야 한다.

다른 플러그인이 쓰도록 의도한 API 참조는 라이브러리 패키지에서 내보내야 한다.
이런 참조나 다른 공개 소비자 계약으로 노출된 참조를 프로미스로 바꾸려면
호환성을 깨는(breaking) 릴리스가 필요하다.

내보내지 않은 참조, 또는 소유 플러그인 패키지가 그 플러그인을 사용자 정의할
용도로만 내보낸 참조는 플러그인 내부용이다. 플러그인이 자기 소비자와 기본 구현을
함께 고친다면 이런 참조에는 breaking-producers 예외가 적용된다. 사용자 정의 용도로
플러그인 패키지에서 참조를 내보낸다고 해서 플러그인 간 소비자 계약이 지원되는 것은 아니다.

`@backstage/core-plugin-api`의 `useApi` 훅은 기존 프론트엔드 시스템의 동작을
유지해 프로미스 값 API를 그대로 반환한다. 자동으로 풀어내는 동작은
`@backstage/frontend-plugin-api`의 훅에만 있다. 홀더와 레거시 변환 헬퍼는
API 값을 바꾸지 않고 그대로 전달한다.

Suspense와 오류 처리는 [프로미스 값 API 사용하기](./03-consuming.md#promise-valued-apis)를
참고한다.

## 설정 가능성 더하기

여기서는 유틸리티 API에 익스텐션 설정을 받는 기능을 더하는 방법을 설명한다. 익스텐션 설정은 [app-config](../../conf/writing.md)로 제어한다. API 익스텐션 팩토리 함수에 익스텐션 설정 스키마를 주면 된다. 위 예제가 설정도 받도록 리팩터링해 보자. 이를 위해 [블루프린트의 오버라이드 메서드](../architecture/23-extension-blueprints.md#creating-an-extension-from-a-blueprint-with-overrides)를 써야 한다.

```tsx title="in @internal/plugin-example"
import { z } from 'zod';

const exampleWorkApi = ApiBlueprint.makeWithOverrides({
  configSchema: {
    goSlow: z.boolean().default(false),
  },
  factory(originalFactory, { config }) {
    return originalFactory({
      factory: createApiFactory({
        api: workApiRef,
        deps: { storageApi: storageApiRef },
        factory: ({ storageApi }) => {
          return new WorkImpl({
            storageApi,
            goSlow: config.goSlow,
          });
        },
      }),
    });
  },
});
```

사용자가 API 인스턴스에 `goSlow` 익스텐션 설정 파라미터를 지정할 수 있게 하려고 새 설정 스키마에 이를 선언했다. 실제 익스텐션 설정 값은 타입 안전하게 블루프린트 `factory`로 전달되고, 그 안에서 이 값으로 API 팩토리를 만들어 블루프린트 파라미터로 넘길 수 있다.

여기서 말하는 "익스텐션 설정"은 전체 app-config에 접근하게 해 주는 `configApi`와 같은 것이 _아니다_. 여기서 다루는 익스텐션 설정은 유틸리티 API 인스턴스에 주어지는 개별 설정이다. 자세한 내용은 [설정 절](./04-configuring.md)에서 다룬다.

또한 익스텐션 설정 스키마에 `goSlow` 필드의 기본값이 들어 있다는 점에 주목한다. 이는 중요한 고려 사항이다. API 사용자가 설정 방법을 깊이 파고들지 않고도 API를 최대한 활용할 수 있어야 한다. 그러므로 대개는 합리적인 기본값을 최대한 많이 제공하고, 사용자는 꼭 필요할 때만 분명한 목적을 갖고 드물게 오버라이드하게 하는 편이 좋다. 기본값이 없는 익스텐션 설정 스키마가 있으면, 사용자가 그 값을 명시적으로 설정하지 않은 한 프레임워크는 시작할 때 유틸리티 API 인스턴스 생성을 거부한다. 이 예제에서는 기본값이 있으므로 TypeScript 코드와 인터페이스가 방어적으로 `undefined`를 허용할 필요도 없다. 익스텐션 설정 데이터를 쓰기 시작할 때 기본값이나 오버라이드된 값 중 하나가 들어 있다는 것을 알기 때문이다.

## 입력 더하기

유틸리티 API에 입력을 더하는 방법은 다른 익스텐션 블루프린트와 같다.

- `.makeWithOverrides`를 쓰고 익스텐션의 `inputs`를 선언한다.
- 필요하면 그 입력에 쓸 사용자 정의 익스텐션 데이터 타입을 만든다.
- 필요하면 그 첨부 유형을 만들기 위한 [익스텐션 블루프린트](../architecture/23-extension-blueprints.md#creating-an-extension-blueprint)를 만들어 내보낸다.

고급 유스케이스이며 흔히 쓰이지는 않는다.

<!-- TODO: link to main article -->

## 다음 단계

이 새 유틸리티 API를 여러 방식으로 사용하는 방법은 [사용 절](./03-consuming.md)을 참고한다. 설정하고 입력을 더하려면 [설정 절](./04-configuring.md)을 참고한다.
