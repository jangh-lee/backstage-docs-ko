---
title: 컴포넌트 디자인 가이드라인
description: 디자인에 관한 문서
---

새 컴포넌트를 기여하든 플러그인 전용 컴포넌트를 만들든 이 가이드라인을 따르는 것이
좋다. 여기서는 컴포넌트의 전반적인 모양과 느낌을 결정하는 세 가지 주요 주제를 다룬다.
세 가지 모두 Material UI 테마 기능을 기반으로 한다.

- 레이아웃
- 색상 팔레트
- 타이포그래피

## 🏗️ 레이아웃

레이아웃은 콘텐츠를 배치하거나 쌓는 방식을 말한다. 가능하면 Backstage 컴포넌트(목록과
데모는 [Storybook][1]에서 확인)를 먼저 쓰고, 그렇지 않으면 Material UI 컴포넌트([Material UI 문서][2] 참고)로
대체한다.

이 중 어느 것도 레이아웃 요구 사항에 맞지 않으면 컴포넌트를 직접 만들 수 있다.
다만 HTML+CSS를 직접 쓰는 것은 권장하지 않는다. Material UI 레이아웃 컴포넌트를 써서
레이아웃이 테마를 인식하게 하는 편이 낫다. 그러면 누군가 테마를 바꿔도 코드를 고치지
않고 레이아웃이 그 변경에 맞춰 반응한다.

특히 여백, 패딩, 위치에 `theme.spacing()` 함수를 사용하고 색상 팔레트와 타이포그래피도
활용하는 다음 컴포넌트를 살펴보자.

- [Container][3] 주로 페이지 수준에서 사용
- [Box][4] 폭넓게 사용자 정의할 수 있는 div 같은 요소
- [Grid][5] 유연한 그리드 레이아웃용
- [Paper][6] 카드의 바탕. 배경, 테두리 안쪽 패딩 등
- [Card][7] 제목, 설명, 버튼, 이미지 등을 지원하는 카드

## 색상 팔레트

기존 컴포넌트를 쓰면서 애플리케이션 전체에서 그 컴포넌트가 쓰는 색상을 조정하고 싶다면
[사용자 정의 테마][10]로 해당 컴포넌트의 특정 스타일을 오버라이드할 수 있다. 여기에는
패딩, 여백, 색상이 포함된다.

반면 컴포넌트를 처음부터 만들 때는 테마를 최대한 참조해야 하며, 반드시 테마의 색상
팔레트를 사용해야 한다. 대부분의 Backstage 컴포넌트와 모든 Material UI 컴포넌트는 기본적으로
테마의 색상 팔레트를 사용해야 한다. 따라서 컴포넌트 색상을 명시적으로 제어해야 하는
경우(예를 들어 기본 색상을 쓰도록 설계된 컴포넌트에 보조 색상을 쓰고 싶은 경우)가
아니라면, 색상 팔레트에 접근하는 가장 쉬운 방법은 Backstage가 권장하는 대로
[컴포넌트 스타일 오버라이드][11]를 하는 것이다.

Material UI 컴포넌트에서 테마 색상을 오버라이드하는 일은 흔하지 않다. 하지만 사이드
메뉴 같은 곳에서 콘텐츠를 다른 색으로 강조하는 Paper 컴포넌트를 담은 사용자 정의 Sidebar
컴포넌트가 있다고 해 보자(보통은 elevation을 쓰지만, 디자이너가 화려한 앱을 원했을 수도
있다). 이럴 때는 다음과 같이 테마를 사용할 수 있다.

```tsx
import { makeStyles, Paper } from '@material-ui/core';

const useStyles = makeStyles((theme: Theme) => ({
  sidebarPaper: {
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
  },
}));

export function Sidebar({ children }) {
  const { sidebarPaper } = useStyles();
  return <Paper className={sidebarPaper}>{children}</Paper>;
}
```

사용할 수 있는 [기본 팔레트 값][8]을 참고한다. 토큰은 동일하고, 앱 테마의 색상 팔레트에 따라
토큰에 연결된 색상만 달라진다. 컴파일된 테마에서 참고할 수 있는 토큰을 살펴볼 수 있는
[기본 테마 탐색기][12]도 있다.

## 타이포그래피

Material UI 컴포넌트는 대부분 `<Typography />` 컴포넌트를 사용한다. 이 컴포넌트는 글꼴
패밀리, 크기, 굵기 같은 테마의 타이포그래피 속성과 해당 컴포넌트의 맥락에 맞는 팔레트
색상을 사용한다. 예를 들어 contained 버튼은 흰색 글꼴을 쓰고, outlined가 아닌 버튼은
적절한 대비를 위해 props로 전달된 색상을 쓴다(다크 테마의 버튼은 흰색 대신 어두운
글꼴을 써서 알맞게 적응한다).

하지만 부모 컴포넌트가 레이아웃 컴포넌트인 경우처럼 콘텐츠의 부모 컴포넌트가 텍스트를
처리하지 않는 경우에는 HTML 요소 대신 타이포그래피 컴포넌트를 사용한다. 보통 제목과
단락에 쓰지만 어떤 종류의 텍스트에도 쓸 수 있다.

설치 방법, 사용법, 시맨틱 요소 사용자 정의, 특히 접근성 권장 사항은
[Typography 문서][9]를 참고한다.

[1]: http://backstage.io/storybook
[2]: https://v4.mui.com/getting-started/supported-components/
[3]: https://v4.mui.com/components/container/
[4]: https://v4.mui.com/components/box/
[5]: https://v4.mui.com/components/grid/
[6]: https://v4.mui.com/components/paper/
[7]: https://v4.mui.com/components/cards/
[8]: https://v4.mui.com/customization/palette/#default-values
[9]: https://v4.mui.com/customization/typography/
[10]: https://backstage.io/docs/conf/user-interface
[11]: https://v4.mui.com/customization/components/
[12]: https://v4.mui.com/customization/default-theme/
