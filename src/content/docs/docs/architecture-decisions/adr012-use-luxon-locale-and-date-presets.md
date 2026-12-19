---
title: "ADR012: Luxon.toLocaleString과 날짜·시간 프리셋 사용"
slug: docs/architecture-decisions/adrs-adr012
description: 날짜와 시간을 표시할 때 Luxon의 toLocaleString 메서드와 날짜·시간 프리셋을 사용하는 것에 관한 아키텍처 결정 기록(ADR)
---

## 배경

사용자의 로캘마다 날짜를 읽는 방식이 다르다. 날짜가 익숙한 형식으로 표시되지
않으면 직관에 어긋난다. 사용자는 날짜가 무엇인지 더 고민해야 하고, 날짜를 잘못
해석할 수도 있다(예: 05/03/2021은 사용자가 있는 곳에 따라 3월 5일일 수도, 5월
3일일 수도 있다). 현재 플러그인은 사용자 정의 형식과 `toFormat` 메서드로 날짜와
시간을 정의하고 있어서, 형식이 일관되지 않고 낯설다.

## 결정

사용자의 위치와 관계없이 UI를 일관되고 익숙하게 유지하기 위해, `toLocaleString`과
Luxon의
[다양한 날짜·시간 프리셋 목록](https://github.com/moment/luxon/blob/master/docs/formatting.md#presets)을
사용하기로 했다.

예시는 다음과 같다.

```typescript
const date = new luxon.DateTime();

/* 이렇게 하지 않는다: */
date.toFormat('yyyy LLL dd'); // 2014 Aug 06
date.toFormat('yyyy LLL dd hh:mm'); // 2014 Aug 06 12:01

/* 대신 이렇게 한다: */
date.toLocaleString(luxon.DateTime.DATE_MED); // US: Oct 14, 1983 | FR: 14 oct. 1983
date.toLocaleString(luxon.DateTime.DATETIME_MED); // US: Oct 14, 1983, 9:30 | FR: 14 oct. 1983 9:30
```

## 결과

- UI에서 날짜·시간을 표시하는 현재 위치를 점검하고 이 ADR을 따르도록 고쳐야
  한다.
- 앞으로 PR을 리뷰할 때 이 ADR을 따르는지 염두에 두거나, 리뷰 과정에서 이를
  자동화할 린트 규칙을 찾거나 만들어야 한다.
