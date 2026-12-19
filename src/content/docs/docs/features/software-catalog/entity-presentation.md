---
title: 엔티티 표시
description: 엔티티 이름을 표시하고 Backstage 인터페이스에서 엔티티가 표현되는 방식을 제어하는 방법
---

_엔티티 표시 API(Entity Presentation API)_ 는 Backstage 인터페이스 전반에서
카탈로그 엔티티가 표시되는 방식을 제어한다. 이 API는
`component:default/my-service` 같은 엔티티 참조를 그대로 렌더링하지 않고,
`metadata.title`, `spec.profile.displayName` 같은 필드에서 사람이 읽기 쉬운
표시 이름을 찾아낸다.

## 엔티티 이름 표시

엔티티 이름을 표시하는 방법은 상황에 따라 여러 가지다.

### `EntityDisplayName` 컴포넌트

React 컴포넌트에서 가장 간단하게 쓸 수 있는 방법이다. 스타일이 적용된 엔티티
이름을 렌더링하며, 아이콘과 툴팁은 선택 사항이다.

```tsx
import { EntityDisplayName } from '@backstage/plugin-catalog-react';

<EntityDisplayName entityRef="component:default/my-service" />;
```

엔티티 참조 문자열, `Entity` 오브젝트, `CompoundEntityRef` 중 하나를 넘길 수
있다. 이 컴포넌트는 선택적 prop인 `hideIcon`과 `disableTooltip`을 지원한다.

### `useEntityPresentation` 훅

React 컴포넌트에서 가공하지 않은 표시 데이터가 필요할 때, 예를 들어 사용자 정의
레이아웃에 제목을 렌더링할 때 이 훅을 쓴다.

```tsx
import { useEntityPresentation } from '@backstage/plugin-catalog-react';

function MyComponent({ entityRef }: { entityRef: string }) {
  const { primaryTitle, secondaryTitle, Icon } =
    useEntityPresentation(entityRef);

  return (
    <span>
      {Icon && <Icon fontSize="inherit" />}
      {primaryTitle}
    </span>
  );
}
```

이 훅은 `EntityPresentationApi`를 구독하고 스냅샷을 반환한다. 백그라운드에서
추가 데이터를 가져오면 스냅샷은 시간이 지나면서 갱신될 수 있다.

### API 직접 사용(비동기, React 밖에서 권장)

데이터 로더, `useAsync` 콜백, 이벤트 핸들러처럼 `await`를 쓸 수 있는 React 밖의
**비동기** 컨텍스트에서는 `entityPresentationApiRef` API를 `.promise`와 함께
직접 사용하면 가장 풍부한 표시 정보를 얻을 수 있다.

```ts
const presentation = await entityPresentationApi.forEntity(entity, {
  defaultKind: 'group',
}).promise;
const title = presentation.primaryTitle;
```

`.promise` 경로는 카탈로그에서 가져온 데이터까지 포함할 수 있는 완전한 표시
정보를 반환한다. **비동기 컨텍스트를 쓸 수 있다면 언제나 이 방법을 권장한다.**

### `entityPresentationSnapshot` 헬퍼(동기 대안)

정렬 비교 함수, 컬럼 팩토리, 필터 콜백처럼 동기 반환값이 필요하고 `await`를
쓸 수 없을 때는 대안으로 `entityPresentationSnapshot`을 쓴다. 이 함수는
`Entity`, `CompoundEntityRef`, 문자열 참조를 입력으로 받는다. 표시 API가 있으면
그것을 쓰고, 없으면 `defaultEntityPresentation`으로 대체한다.

```ts
import {
  entityPresentationSnapshot,
  entityPresentationApiRef,
} from '@backstage/plugin-catalog-react';

// API 인스턴스(등록되지 않았다면 undefined)가 있는
// 컬럼 팩토리나 정렬 비교 함수 안에서:
const title = entityPresentationSnapshot(
  entity,
  {
    defaultKind: 'Component',
  },
  entityPresentationApi,
).primaryTitle;
```

이 함수는 동기 함수이므로 표시 API에 캐시된 데이터를 쓴다. 이전에 본 적 있는
엔티티라면 스냅샷에 완전히 해석된 제목이 들어 있다. 그렇지 않으면 참조에서
뽑아낼 수 있는 정보로 대체한다.

## 엔티티 표시 사용자 정의

엔티티가 렌더링되는 방식을 바꾸려면 `EntityPresentationApi` 인터페이스를 직접
구현하고 앱의 API 팩토리에 등록한다.

```ts
import {
  entityPresentationApiRef,
  type EntityPresentationApi,
} from '@backstage/plugin-catalog-react';
import { createApiFactory } from '@backstage/core-plugin-api';

const myPresentationApi: EntityPresentationApi = {
  forEntity(entityOrRef, context) {
    // snapshot, update$, promise를 담은 EntityRefPresentation을 반환한다
  },
};

createApiFactory({
  api: entityPresentationApiRef,
  deps: {},
  factory: () => myPresentationApi,
});
```

표시 스냅샷에는 `primaryTitle`, 툴팁용 `secondaryTitle`(선택), `Icon`
컴포넌트(선택)가 들어 있다. `update$` 옵저버블로 갱신된 스냅샷을 시간에 따라
내보낼 수도 있다.

## `humanizeEntityRef`에서 마이그레이션하기

`humanizeEntityRef`와 `humanizeEntity` 함수는 사용 중단(deprecated)되었다. 이
함수들은 축약된 엔티티 참조 문자열만 만들 뿐, `metadata.title`이나
`spec.profile.displayName`에서 표시 이름을 찾아내지 않는다.

다음과 같이 바꾼다.

| 기존 코드                                              | 대체 코드                                                              |
| :---------------------------------------------------- | :--------------------------------------------------------------------- |
| JSX 안의 `humanizeEntityRef(entity)`                  | `<EntityDisplayName entityRef={entity} />`                             |
| React 컴포넌트 안의 `humanizeEntityRef(entity)`       | `useEntityPresentation(entity).primaryTitle`                           |
| 비동기 로더 안의 `humanizeEntityRef(entity)`          | `(await entityPresentationApi.forEntity(entity).promise).primaryTitle` |
| 정렬·필터 콜백 안의 `humanizeEntityRef(entity)`       | `entityPresentationSnapshot(entity, ctx, api).primaryTitle`            |
| `humanizeEntity(entity, fallback)`                    | `useEntityPresentation(entity).primaryTitle`                           |
