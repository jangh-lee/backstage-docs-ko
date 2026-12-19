---
title: 플러그인 설치
slug: docs/frontend-system/building-apps/installing-plugins
description: Backstage 앱에 프론트엔드 플러그인을 설치하는 방법
---

프론트엔드 플러그인은 앱 패키지의 의존성으로 추가해 Backstage 앱에 설치한다. 대부분은 이것으로 충분하다. 앱이 플러그인을 자동으로 찾아 설치하기 때문이다.

## 플러그인 패키지 설치

플러그인을 설치하려면 앱 패키지에 의존성으로 추가한다. 예를 들어 카탈로그 플러그인은 다음과 같이 설치한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/app add @backstage/plugin-catalog
```

앱에 [기능 디스커버리](#feature-discovery)가 설정되어 있으면 플러그인이 자동으로 감지되어 앱에 설치된다. 코드를 더 고칠 필요가 없다.

<a id="feature-discovery"></a>

## 기능 디스커버리

기능 디스커버리(feature discovery)는 앱 패키지의 의존성에서 플러그인을 자동으로 찾아 설치하는 기능이다. `app-config.yaml`에서 `app.packages`를 `all`로 설정하면 켜진다.

```yaml title="app-config.yaml"
app:
  packages: all
```

권장하는 설정이며, 모든 새 Backstage 앱의 기본값이다. 이 설정을 켜면 앱 패키지의 의존성으로 추가한 플러그인을 모두 자동으로 찾아 설치한다. include나 exclude 필터로 어떤 패키지를 찾을지 정할 수 있다.

```yaml title="app-config.yaml"
app:
  packages:
    include:
      - '@backstage/plugin-catalog'
      - '@backstage/plugin-scaffolder'
```

```yaml title="app-config.yaml"
app:
  packages:
    exclude:
      - '@backstage/plugin-catalog'
```

기능 디스커버리를 쓰려면 앱을 `@backstage/cli`로 빌드해야 한다. 모든 Backstage 앱은 기본적으로 이렇게 빌드한다. 코드에서 직접 설치하는 패키지를 제외할 필요는 없다. 앱이 플러그인 인스턴스의 중복을 제거하기 때문이다.

기능 디스커버리가 내부에서 어떻게 동작하는지는 [기능 디스커버리](../architecture/10-app.md#feature-discovery) 아키텍처 문서를 참고한다.

## 수동 설치

앱에서 [기능 디스커버리](#feature-discovery)를 켜지 않았거나 플러그인 설치를 더 세밀하게 제어해야 하면 플러그인을 직접 설치할 수 있다. 플러그인을 가져와 `createApp`에 넘기면 된다.

```tsx title="packages/app/src/App.tsx"
import { createApp } from '@backstage/frontend-defaults';
import catalogPlugin from '@backstage/plugin-catalog/alpha';

const app = createApp({
  features: [catalogPlugin],
});

export default app.createRoot();
```

라우트 우선순위를 조정할 때처럼 플러그인 순서를 제어해야 하는 경우에도 수동 설치가 필요할 수 있다. 수동으로 설치한 플러그인은 자동으로 찾은 플러그인과 중복이 제거되므로, 같은 플러그인을 수동 설치와 기능 디스커버리 양쪽으로 설치해도 충돌하지 않는다.

새 프론트엔드 시스템을 아직 지원하지 않는 서드파티 플러그인을 써야 하면 `@backstage/core-compat-api`의 변환 유틸리티로 감쌀 수 있다. 자세한 내용은 [서드파티 플러그인 변환](./06-plugin-conversion.md)을 참고한다.

## 설치한 플러그인 설정

플러그인을 설치한 뒤에는 `app-config.yaml`의 `app.extensions` 섹션에서 익스텐션을 설정할 수 있다. 자세한 내용은 [익스텐션 설정](./02-configuring-extensions.md)을 참고한다.
