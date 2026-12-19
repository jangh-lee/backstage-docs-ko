---
title: "ADR004: 모듈 내보내기 구조"
slug: docs/architecture-decisions/adrs-adr004
description: 모듈 내보내기 구조에 관한 아키텍처 결정 기록(ADR) 로그
---

## 맥락

`@backstage/core-components` 같은 패키지의 내보내기가 늘어나면서 다음과 같은
질문에 답하기가 점점 어려워지고 있다.

> 이 모듈의 내보내기를 패키지에서도 내보내는가?

또는

> 이 디렉터리에서는 무엇을 내보내는가?

현재 내보내기를 구성하는 패턴이 따로 없다. 디렉터리 트리 깊숙한 곳까지
패키지 수준에서 다시 내보내는 경우, 디렉터리마다 얕게 다시 내보내는 경우,
`*`를 쓰는 내보내기와 심볼을 하나하나 명시하는 목록 등이 뒤섞여 있다. 이렇게
섞여 있고 예측하기 어려우면 모듈의 경계를 파악하기 어렵고, 예를 들어 특정
파일에서 심볼을 내보내도 안전한지 알기도 어렵다.

## 결정

내보내는 모든 심볼을 index 파일을 따라 패키지 루트인 `src/index.ts`까지 추적할
수 있게 한다. 각 index 파일은 자신의 바로 아래 자식 디렉터리·파일에서만 다시
내보내고, 다시 내보내기는 index 파일에만 둔다. 그러면 파일 트리는 다음과 같은
모습이 된다.

```text
index.ts
components/index.ts
          /ComponentX/index.ts
                     /ComponentX.tsx
                     /SubComponentY.tsx
lib/index.ts
   /UtilityX/index.ts
            /UtilityX.ts
            /helper.ts
```

예를 들어 `SubComponentY`를 패키지에서 내보내는지 확인하려면, 바로 옆 index
파일에서 시작해 루트 쪽으로 index 파일을 따라 올라갈 수 있어야 한다. 이전
파일을 내보내지 않는 index 파일이 하나라도 있으면 그 심볼은 공개적으로
내보내지 않는 것이다. 예를 들어 `components/ComponentX/index.ts`가
`SubComponentY`를 내보내더라도 `components/index.ts`가 `./ComponentX`를 다시
내보내지 않으면, `SubComponentY`는 패키지 밖으로 내보내지 않는다고 확신할 수
있어야 한다. 예를 들어 루트 `index.ts`가 `./components/ComponentX`를 다시
내보내면 이 규칙이 깨진다.

또한 다른 index 파일을 다시 내보내는 index 파일은 항상 와일드카드 형식을
사용한다.

```ts
// in components/index.ts
export * from './ComponentX';
```

index가 아닌 파일의 심볼을 다시 내보내는 index 파일은 항상 모든 내보내기를
나열한다.

```ts
// in components/ComponentX/index.ts
export { ComponentX } from './ComponentX';
export type { ComponentXProps } from './ComponentX';
```

index가 아닌 모듈에서 index 모듈로 디렉터리를 넘나드는 내부 import는 허용한다.
예:

```ts
// in components/ComponentX/ComponentX.tsx
import { UtilityX } from '../../lib/UtilityX';
```

index 파일을 건너뛰는 import는 권장하지 않지만 때로는 필요할 수 있다. 예:

```ts
// in components/ComponentX/ComponentX.tsx
import { helperFunc } from '../../lib/UtilityX/helper';
```

## 결과

코드베이스의 내보내기 구조를 적극적으로 재정비하며, `@backstage/core-components`,
`@backstage/backend-common` 같은 라이브러리 패키지를 우선한다.

가능하면 내보내기 구조를 강제하는 데 도움이 되도록 린트 규칙 같은 도구를
추가한다.
