---
title: "ADR006: React.FC와 React.SFC를 피한다"
slug: docs/architecture-decisions/adrs-adr006
description: React.FC와 React.SFC를 피하는 것에 관한 아키텍처 결정 기록(ADR) 로그
---

## 맥락

Facebook은 TypeScript 프로젝트용 기본 템플릿에서 `React.FC`를 제거했다. 이점은
거의 없고 몇 가지 단점이 있는 불필요한 기능이라고 판단했기 때문이다.

주된 이유는 다음과 같다.

- **children props**가 암묵적으로 추가되었다
- children에 **제네릭 타입**을 지원하지 않았다

제거에 관한 자세한 내용은
[이 PR](https://github.com/facebook/create-react-app/pull/8177)을 참고한다.

## 결정

코드베이스를 최신 상태로 유지하기 위해, 새 코드를 추가할 때는 `React.FC`와
`React.SFC`를 피하기로 결정했다.

예시는 다음과 같다.

```typescript
/* 이렇게 하지 않는다: */
type BadProps = { text: string };
const BadComponent: FC<BadProps> = ({ text, children }) => (
  <div>
    <div>{text}</div>
    {children}
  </div>
);

/* 대신 이렇게 한다: */
type GoodProps = { text: string; children?: React.ReactNode };
const GoodComponent = ({ text, children }: GoodProps) => (
  <div>
    <div>{text}</div>
    {children}
  </div>
);

/* 특정 자식 타입이 필요 없다면 축약형으로 쓸 수도 있다 */
type GoodProps = PropsWithChildren<{ text: string }>;
const GoodComponent = ({ text, children }: GoodProps) => (
  <div>
    <div>{text}</div>
    {children}
  </div>
);
```

## 결과

코드베이스에서 현재 쓰이는 `React.FC`와 `React.SFC`를 점차 제거한다.
