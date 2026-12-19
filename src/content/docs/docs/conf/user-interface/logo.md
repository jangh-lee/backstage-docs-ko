---
title: 로고 사용자 정의
description: 로고를 사용자 정의하는 방법을 알아본다.
sidebar:
  label: 로고
---

사용자 정의 테마 외에 사이트 왼쪽 맨 위에 표시되는 로고도 사용자 정의할 수 있다.

프론트엔드 앱에서 `src/components/Root/` 폴더를 찾는다. 이 폴더에 컴포넌트 두 개가 있다.

- `LogoFull.tsx` - 사이드바 내비게이션이 열려 있을 때 쓰는 큰 로고
- `LogoIcon.tsx` - 사이드바 내비게이션이 닫혀 있을 때 쓰는 작은 로고

이미지를 바꾸려면 두 컴포넌트의 해당 코드를 원시 SVG 정의로 바꾸기만 하면 된다.

PNG 같은 다른 웹 이미지 형식도 가져와서(import) 쓸 수 있다. 새 이미지를 `src/components/Root/logo/my-company-logo.png`처럼 새 하위 디렉터리에 넣고 다음 코드를 추가한다.

```tsx
import MyCustomLogoFull from './logo/my-company-logo.png';

const LogoFull = () => {
  return <img src={MyCustomLogoFull} />;
};
```
