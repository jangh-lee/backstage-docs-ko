---
title: "ADR010: Luxon 날짜 라이브러리 사용"
slug: docs/architecture-decisions/adrs-adr010
description: Luxon 날짜 라이브러리에 관한 아키텍처 결정 기록(ADR)
---

## 배경

날짜 형식 지정(예: `a day ago`)과 날짜 계산은 Backstage에서 흔히 쓰인다.
이런 유용한 기능 중 일부는 JavaScript 표준 `Date` 오브젝트가 지원하지 않는다.
이 공백을 메우려고 널리 쓰인 [Moment.js](https://momentjs.com/) 라이브러리는
번들 크기가 크고 상태가 변경 가능하다는(mutable) 문제가 있다. 게다가 `momentjs`는
[지원 종료 단계에 있고](https://momentjs.com/docs/#/-project-status/) 프로젝트
측에서도 더 현대적인 대체 라이브러리 중 하나를 쓰라고 권장한다.

[[RFC] Standardized Date & Time Library](https://github.com/backstage/backstage/issues/3401)를
참고한다.

## 결정

Backstage의 표준 날짜 라이브러리로 [Luxon](https://moment.github.io/luxon/index.html)을
사용한다.

`Luxon`은 `Moment.js`와 비슷한 기능과 API를 제공하면서도 불변성(immutability)과
현대 JavaScript API(예: `Intl`)를 활용해 설계를 개선했다. 그 결과 전체 기능을
제공하면서도 번들 크기가 작고, 일반적인 날짜·시간 작업에 추가 라이브러리를
쓸 필요가 없다.

## 결과

- Backstage의 모든 코어 패키지와 플러그인은 네이티브 JavaScript `Date` 오브젝트로
  쉽게 처리할 수 없는 날짜 조작이나 형식 지정에 `Luxon`을 사용해야 한다.
- 날짜 라이브러리를 하나만 쓰면 여러 라이브러리 API를 익히지 않아도 된다.
- 날짜 라이브러리를 하나만 쓰면 번들 크기가 줄어든다.
