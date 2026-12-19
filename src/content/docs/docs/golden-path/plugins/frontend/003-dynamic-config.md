---
title: 동적 설정
slug: docs/golden-path/plugins/frontend/dynamic-config
description: 동적 설정으로 프론트엔드 플러그인 컴포넌트를 제어하는 방법
---

이 플러그인은 설정 우선(config-first) 방식인 프론트엔드 시스템용으로 생성되었다.
따라서 코드를 바꾸지 않고 `app-config.yaml`로 프론트엔드 컴포넌트를 제어할 수 있다.

## 익스텐션 비활성화하기

프론트엔드 시스템의 모든 익스텐션은 설정으로 켜고 끌 수 있다. 할 일 페이지를
완전히 비활성화하려면 `app-config.yaml`에 다음을 추가한다.

```yaml title="app-config.yaml"
app:
  extensions:
    - 'page:todo': false
```

앱을 시작하고 `/todo`로 이동해 보면 "page not found" 응답이 나온다. 이 줄을
지우거나 값을 `true`로 바꾸면 다시 나타난다.

## 익스텐션 설정하기

익스텐션 블루프린트마다 도입 조직이 `app-config.yaml`에서 지정할 수 있는 고유한
설정 옵션이 있다. `PageBlueprint`는 기본으로 `path`와 `title`을 지원한다. 페이지
제목을 바꾸려면 다음을 추가한다.

```yaml title="app-config.yaml"
app:
  extensions:
    - page:todo:
        config:
          title: My Custom Todo List
```

앱을 다시 시작하면 페이지 제목이 "My Custom Todo List"로 보여야 한다. 코드는
바꿀 필요가 없다. `PageBlueprint`가 `title` 설정을 읽어 페이지 헤더에 자동으로
전달한다.

## 사용자 정의 설정 추가하기

내장 설정 옵션으로 부족하면 자체 설정 스키마를 정의할 수 있다. 값은 자동으로
검증되어 익스텐션 팩토리에 전달되므로, 컴포넌트가 원시 설정을 직접 읽을 필요가
없다.

예를 들어 설정 가능한 부제목을 추가해 보자. `plugin.tsx`에서
`PageBlueprint.make`를 `PageBlueprint.makeWithOverrides`로 바꾸고 설정 스키마를
선언한다.

```tsx
import { z } from 'zod';

export const page = PageBlueprint.makeWithOverrides({
  configSchema: {
    subtitle: z.string().optional(),
  },
  factory(origFactory, { config }) {
    return origFactory({
      path: '/todo',
      routeRef: rootRouteRef,
      loader: () =>
        import('./components/TodoPage').then(m => (
          <m.TodoPage subtitle={config.subtitle} />
        )),
    });
  },
});
```

그다음 `TodoPage`가 새 prop을 받아 렌더링하도록 수정한다.

```tsx
export function TodoPage({ subtitle }: { subtitle?: string }) {
  // ... 기존 컴포넌트 코드
  return (
    <Container>
      {subtitle && <Typography variant="subtitle1">{subtitle}</Typography>}
      {/* 페이지의 나머지 부분 */}
    </Container>
  );
}
```

이제 도입 조직은 `app-config.yaml`에서 부제목을 지정할 수 있다.

```yaml title="app-config.yaml"
app:
  extensions:
    - page:todo:
        config:
          subtitle: Things to get done today
```

값은 설정에서 출발해 스키마 검증을 거쳐 팩토리 함수로 들어가고, 마지막으로
컴포넌트에 prop으로 전달된다. `configApiRef`는 필요 없다.

## 어떻게 동작하는가?

프론트엔드 시스템은 설정을 일급 개념으로 다룬다. 각 익스텐션은 고유 ID(예:
`page:todo`)로 앱에 등록된다. 앱은 설정의 `app.extensions` 섹션을 읽고 어떤
익스텐션을 활성화·비활성화하거나 다시 설정할지 결정한다.

익스텐션 블루프린트는 Standard Schema와 JSON Schema를 지원하는 검증기로
`configSchema`를 선언한다. 이 예제에서는 스키마를 소유한 플러그인 패키지가
[Zod v4](https://zod.dev/)를 가져온다. 앱이 시작되면 프레임워크가 설정을 파싱해
스키마로 검증한 뒤, 그 결과를 익스텐션 팩토리 함수에 전달한다. 그래서
컴포넌트는 런타임에 원시 설정 문자열을 읽는 대신 타입이 지정되고 검증된 값을
받는다.

이런 설정 우선 방식 덕분에 플러그인 도입 조직은 코드를 포크하지 않고도 동작을
사용자 정의할 수 있다. 설정 파일만 조정하면 된다.
