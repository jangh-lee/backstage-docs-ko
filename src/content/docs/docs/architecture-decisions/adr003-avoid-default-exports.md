---
title: "ADR003: 기본 내보내기를 피하고 이름 있는 내보내기를 선호한다"
slug: docs/architecture-decisions/adrs-adr003
description: 기본 내보내기를 피하고 이름 있는 내보내기를 선호하는 것에 관한 아키텍처 결정 기록(ADR) 로그
---

## 맥락

CommonJS가 주된 작성 형식이던 시절에는 `module.exports = ...` 형식으로
모듈에서 하나만 내보내는 것이 모범 사례였다. 이는 "한 가지 일을 잘하라"는
[UNIX 철학](https://en.wikipedia.org/wiki/Unix_philosophy)과도 맞았다.
모듈은 내부 구조를 몰라도
(`const localName = require('the-module');`) 형태로 사용할 수 있었다.

이제는 `ESModules`가 주된 작성 형식이다. ESModules에는 내보내기의 컴파일 시점
검증, 표준으로 정의된 시맨틱 등 여러 장점이 있다. 여기에도 "기본 내보내기
(default export)"라는 비슷한 메커니즘이 있어 사용하는 쪽에서
`import localName from 'the-module';`처럼 쓸 수 있다. 이는 암묵적으로
`import { default as localName } from 'the-module';`과 같다.

하지만 앞서 다른 사람들이 정리했듯이 기본 내보내기를 피해야 할 이유는 많다.

- <https://humanwhocodes.com/blog/2019/01/stop-using-default-exports-javascript-module/>

요약하면 다음과 같다.

- 개발자가 모듈에 지역 이름을 따로 짓게 만들어 간접 계층을 늘리고, 인지 부하를
  높이며 코드 이해를 더디게 한다.
  `import TheListThing from 'not-a-list-thing';`.
- 코드 이름을 자동으로 바꾸고 리팩터링하는 IDE 같은 도구를 방해한다.
- 가져온 멤버의 이름을 전적으로 사용하는 개발자가 정하므로 오타와 실수를
  부추긴다.
- 사용하는 쪽에서 default 속성을 직접 지정해야 하므로 CommonJS 상호 운용에서
  보기 흉하다. 이 문제는 Babel의 모듈 상호 운용이 감춰 주는 경우가 많다.
- 이름 충돌 때문에 다시 내보내기(re-export)가 깨지므로 개발자가 하나하나 이름을
  붙여야 한다.

이름 있는 내보내기(named export)를 쓰면 심볼 이름을 바꿀 필요가 없어지며, 여기에는
많은 이점이 있다. 몇 가지를 들면 다음과 같다.

- "Find All References", "Go To Definition" 같은 IDE 도구 기능.
- 고유한 심볼이 있으면 직접 코드베이스를 검색("grep" 등)하기가 더 쉽다.

## 결정

꼭 필요한 경우([`React.lazy`](https://18.react.dev/reference/react/lazy) 모듈 등)가
아니면 기본 내보내기를 쓰지 않는다.
`default`를 아예 쓰지 않으려는 경우를 위한 우회 방법도 있다.

```ts
const Component = React.lazy(() =>
  import('../path/to/Component').then(m => ({ default: m.Component })),
);
```

## 결과

코드베이스에서 기본 내보내기를 적극적으로 없애고, 최대한 명시적으로 작성한다.
연결된 컴포넌트가 있다면
`export const ConnectedComponent = connect(Component)`로 쓴다.

기본 내보내기에서 벗어나는 마이그레이션을 돕기 위해 린트 규칙 같은 도구를
추가한다.
