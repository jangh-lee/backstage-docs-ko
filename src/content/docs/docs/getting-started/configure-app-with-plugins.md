---
title: 플러그인으로 앱 설정하기
description: 플러그인으로 앱을 설정하는 방법을 다룬 문서
---

::::note
이 문서는 새 Backstage 앱의 기본값인 새 프론트엔드 시스템을 기준으로 작성했다.
Backstage 앱이 아직 기존 프론트엔드 시스템을 쓴다면 대신
[이 가이드의 기존 프론트엔드 시스템 버전](./configure-app-with-plugins--old.md)을
읽는다.
::::

대상: 개발자

:::note
Backstage 플러그인은 주로 [TypeScript](https://www.typescriptlang.org), [Node.js](https://nodejs.org), [React](https://reactjs.org)로 작성한다. 이 기술을 이해하고 있으면 Backstage를 원하는 대로 바꿔 나갈 때 도움이 된다!
:::

## 요약

Backstage 플러그인은 필요에 맞게 앱을 바꿔 준다. [플러그인 디렉터리](https://backstage.io/plugins)에는
CI/CD, 모니터링, 감사 등 흔히 필요한 인프라 기능을 위한
플러그인이 있다.

## 앱에 기존 플러그인 추가하기

다음 단계는 [Backstage 앱을 만들었고](./index.md)
여기에 기존 플러그인을 추가하려 한다고
가정한다.

Backstage용 플러그인은 [커뮤니티 플러그인 리포지터리](https://github.com/backstage/community-plugins)나 [Backstage 플러그인 디렉터리](https://backstage.io/plugins) 등에서 많이 찾을 수 있다.

Backstage 앱에 플러그인을 추가하는 과정은 대개 간단하다. 각 플러그인에는 설치와 설정 방법을 담은 문서가 따로 있는 것이 이상적이다. 이 예시에서는 Backstage 앱에 [Tech Radar 플러그인](https://github.com/backstage/community-plugins/tree/main/workspaces/tech-radar/plugins/tech-radar)을 추가한다.

### 1. 플러그인 패키지 설치

플러그인의 npm 패키지를 리포지터리에 추가한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/app add @backstage-community/plugin-tech-radar
```

플러그인은 루트 `package.json`이 아니라 `app` 패키지에 추가한다는 점에
주의한다. Backstage 앱은 [Yarn 워크스페이스](https://classic.yarnpkg.com/en/docs/workspaces/)를 쓰는
모노레포로 구성된다. 프론트엔드 UI 플러그인은 보통 `app` 폴더에, 백엔드 플러그인은 `backend` 폴더에 추가한다.

### 2. 플러그인을 쓸 수 있는지 확인

새 프론트엔드 시스템에서는 [기능 디스커버리](../frontend-system/building-apps/05-installing-plugins.md#feature-discovery)로 플러그인을 자동으로 찾아 앱에 설치한다. 이 기능은 기본 `app-config.yaml` 설정으로 켜져 있다.

```yaml title="app-config.yaml"
app:
  packages: all
```

패키지를 설치하면 코드를 바꾸지 않아도 플러그인을 바로 쓸 수 있다! `yarn start`로 앱을 시작하고 `/tech-radar`로 이동해 플러그인이 동작하는 모습을 확인한다.

이것은 하나의 예시일 뿐이다. Tech Radar 플러그인 추가를 이어 가려면 [여기](https://github.com/backstage/community-plugins/tree/main/workspaces/tech-radar/plugins/tech-radar)를 참고한다. Backstage 인스턴스마다 필요에 따라 여러 페이지, 탭 등에 콘텐츠나 카드를 통합할 수 있다는 점을 기억한다. 또한 이 예시처럼 단독으로 쓰도록 설계된 플러그인도 있지만, 특정 소프트웨어 카탈로그 엔티티에 주석을 달거나 이를 지원하려고 만든 플러그인도 있다. 이런 플러그인은 앱의 다른 곳에 추가한다.

### 3. 선택 사항: 플러그인 설정

`app-config.yaml` 설정으로 플러그인을 더 세밀하게 조정할 수 있다. 예를 들어 `app.extensions` 섹션 아래에서 익스텐션 설정을 지정할 수 있다.

```yaml title="app-config.yaml"
app:
  extensions:
    - page:tech-radar:
        config:
          path: /tech-radar
```

어떤 설정 옵션이 있는지는 플러그인 자체 문서나 [익스텐션 설정](../frontend-system/building-apps/02-configuring-extensions.md) 가이드를 참고한다.

### 4. 선택 사항: 플러그인 수동 설치

플러그인 설치를 더 세밀하게 제어해야 하거나 [기능 디스커버리](../frontend-system/building-apps/05-installing-plugins.md#feature-discovery)가 켜져 있지 않다면, 플러그인을 가져와 `createApp`에 넘겨 수동으로 설치할 수 있다.

```tsx title="packages/app/src/App.tsx"
import { createApp } from '@backstage/frontend-defaults';
import techRadarPlugin from '@backstage-community/plugin-tech-radar/alpha';

const app = createApp({
  features: [techRadarPlugin],
});

export default app.createRoot();
```

자세한 내용과 다른 설치 방법은 [플러그인 설치](../frontend-system/building-apps/05-installing-plugins.md)를 참고한다.

## 사이드바 동작 방식

새 프론트엔드 시스템에서는 페이지를 제공하는 플러그인이 사이드바에 내비게이션 항목을 자동으로 등록한다. 대부분의 플러그인은 `SidebarItem` 요소를 직접 추가할 필요가 없다.

항목 순서 변경, 그룹 묶기, 사용자 정의 항목 추가처럼 사이드바 동작을 바꾸려면 내장 `app/nav` 익스텐션을 오버라이드하면 된다. 사용자 정의 사이드바 레이아웃을 만드는 방법은 [마이그레이션 가이드의 사이드바 절](../frontend-system/building-apps/08-migrating.md#app-root-sidebar)을 참고한다.
