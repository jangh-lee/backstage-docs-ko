---
title: 아이콘 사용자 정의하기
description: Backstage 앱에서 아이콘을 사용자 정의하고 추가하는 방법을 알아본다.
sidebar:
  label: 아이콘
---

::::note
이 문서는 새 Backstage 앱의 기본값인 새 프론트엔드 시스템을 기준으로 쓴 것이다.
Backstage 앱이 아직 기존 프론트엔드 시스템을 쓴다면
[이 가이드의 기존 프론트엔드 시스템 버전](./icons--old.md)을 읽는다.
::::

Backstage에는 사이드바, 엔티티 링크, 카탈로그 `kind` 배지 등 앱 곳곳에서 쓰는 [기본 아이콘](https://github.com/backstage/backstage/blob/master/packages/app-defaults/src/defaults/icons.tsx) 세트가 들어 있다. 조직의 시각적 아이덴티티에 맞게 이 아이콘을 덮어쓰거나 아이콘을 더 등록할 수 있다.

## 사용자 정의 아이콘

기본 아이콘을 덮어쓰려면 `@backstage/plugin-app-react`의 `IconBundleBlueprint`로
아이콘 번들 익스텐션을 만든다. `icons` 객체의 각 항목은 아이콘 키를 JSX 요소에
대응시키며, 이 요소가 같은 키의 내장 아이콘을 대체한다.

### 요구 사항

- `.svg` 형식 파일 또는 React 컴포넌트로 렌더링할 수 있는 이미지 형식의 파일
- `IconElement` JSX 요소(예: `<MyIcon />`). Material UI 아이콘을 쓸 때는
  `fontSize="inherit"`를 설정한다.

### React 컴포넌트 만들기

프론트엔드 애플리케이션에서 `src` 폴더를 찾는다. `assets/icons` 디렉터리와
`customIcons.tsx` 파일을 만든다.

```tsx title="packages/app/src/assets/icons/customIcons.tsx"
import { SvgIcon, SvgIconProps } from '@material-ui/core';

export const ExampleIcon = (props: SvgIconProps) => (
  <SvgIcon {...props} viewBox="0 0 24 24">
    <path
      fill="currentColor"
      d="M11.6335 10.8398C11.6335 11.6563 12.065 12.9922 13.0863 12.9922C14.1075 12.9922 14.539 11.6563 14.539 10.8398C14.539 10.0234 14.1075 8.6875 13.0863 8.6875C12.065 8.6875 11.6335 10.0234 11.6335 10.8398V10.8398ZM2.38419e-07 8.86719C2.38419e-07 10.1133 0.126667 11.4336 0.692709 12.5781C2.19292 15.5703 6.3175 15.5 9.27042 15.5C12.2708 15.5 16.6408 15.6055 18.2004 12.5781C18.7783 11.4453 19 10.1133 19 8.86719C19 7.23047 18.4498 5.68359 17.3573 4.42969C17.5631 3.8125 17.6621 3.16406 17.6621 2.52344C17.6621 1.68359 17.4681 1.26172 17.0842 0.5C15.291 0.5 14.1431 0.851562 12.7775 1.90625C11.6296 1.63672 10.45 1.51562 9.26646 1.51562C8.19771 1.51562 7.12104 1.62891 6.08396 1.875C4.73813 0.832031 3.59021 0.5 1.81687 0.5C1.42896 1.26172 1.23896 1.68359 1.23896 2.52344C1.23896 3.16406 1.34188 3.80078 1.54375 4.40625C0.455209 5.67188 2.38419e-07 7.23047 2.38419e-07 8.86719V8.86719ZM2.54521 10.8398C2.54521 9.125 3.60208 7.61328 5.45458 7.61328C6.20271 7.61328 6.91917 7.74609 7.67125 7.84766C8.26104 7.9375 8.85083 7.97266 9.45646 7.97266C10.0581 7.97266 10.6479 7.9375 11.2417 7.84766C11.9819 7.74609 12.7063 7.61328 13.4583 7.61328C15.3108 7.61328 16.3677 9.125 16.3677 10.8398C16.3677 14.2695 13.1852 14.7969 10.4144 14.7969H8.50646C5.72375 14.7969 2.54521 14.2734 2.54521 10.8398V10.8398ZM5.81479 8.6875C6.83604 8.6875 7.2675 10.0234 7.2675 10.8398C7.2675 11.6563 6.83604 12.9922 5.81479 12.9922C4.79354 12.9922 4.36208 11.6563 4.36208 10.8398C4.36208 10.0234 4.79354 8.6875 5.81479 8.6875Z"
    />
  </SvgIcon>
);
```

### 사용자 정의 아이콘 쓰기

`packages/app/src/App.tsx`에서 아이콘 번들 익스텐션을 만들고 `app` 플러그인의
모듈로 설치해 사용자 정의 아이콘을 넘긴다.

```tsx title="packages/app/src/App.tsx"
import { createApp } from '@backstage/frontend-defaults';
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { IconBundleBlueprint } from '@backstage/plugin-app-react';
import { ExampleIcon } from './assets/icons/customIcons';

const customIconBundle = IconBundleBlueprint.make({
  name: 'custom-icons',
  params: {
    icons: {
      github: <ExampleIcon fontSize="inherit" />,
    },
  },
});

const app = createApp({
  features: [
    createFrontendModule({
      pluginId: 'app',
      extensions: [customIconBundle],
    }),
  ],
});

export default app.createRoot();
```

`icons` 객체는 아이콘 키를 JSX 요소에 대응시킨다. 이 예제에서는 내장 `github`
아이콘을 `ExampleIcon`으로 바꾼다. 객체에 항목을 더 추가하면 여러 아이콘을
한 번에 덮어쓸 수 있다.

아이콘 사용자 정의를 앱 설정과 분리해 두고 싶다면 모듈을 별도 모듈 패키지에
선언해도 된다.

## 아이콘 추가하기

[기본 아이콘](https://github.com/backstage/backstage/blob/master/packages/app-defaults/src/defaults/icons.tsx)으로 부족하면 아이콘을 더 등록해 엔티티 링크 같은 곳에서
참조할 수 있다. 이 예제에서는
[Remix Icon](https://remixicon.com/)의 `RiAlarmLine` 아이콘을 JSX 요소로 선언해 쓴다.

```tsx title="packages/app/src/App.tsx"
import { createApp } from '@backstage/frontend-defaults';
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { RiAlarmLine } from '@remixicon/react';
import { IconBundleBlueprint } from '@backstage/plugin-app-react';

const extraIcons = IconBundleBlueprint.make({
  name: 'extra-icons',
  params: {
    icons: {
      alert: <RiAlarmLine />,
    },
  },
});

const app = createApp({
  features: [
    createFrontendModule({
      pluginId: 'app',
      extensions: [extraIcons],
    }),
  ],
});

export default app.createRoot();
```

그러면 엔티티 링크에서 `alert`를 아이콘으로 참조할 수 있다.

```yaml
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: artist-lookup
  description: Artist Lookup
  links:
    - url: https://example.com/alert
      title: Alerts
      icon: alert
```

결과는 다음과 같다.

![Alert 아이콘이 붙은 링크 예시](../../assets/getting-started/add-icons-links-example.png)

### 플러그인 코드에서 아이콘 쓰기

런타임에 등록된 아이콘을 찾으려면 `IconsApi`를 쓴다.

```ts
import { useApi, iconsApiRef } from '@backstage/frontend-plugin-api';

const iconsApi = useApi(iconsApiRef);
const alertIcon = iconsApi.icon('alert');
```

플러그인 안의 여러 위치에서 같은 아이콘을 렌더링하려 할 때 유용하다.

:::note
아이콘 키가 기본 아이콘에도, 직접 추가한 아이콘에도 없으면 대체 아이콘을 쓴다.
:::
