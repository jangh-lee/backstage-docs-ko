---
title: 프론트엔드 통합
description: Backstage 프론트엔드 컴포넌트를 인가 뒤에 두는 방법
---

:::note
[새로 설치한 Backstage](https://backstage.io/docs/getting-started/)에는 아래 코드 예제가 이미 구현되어 있으므로 실제로 바꿀 코드는 없다.
:::

[권한 정책을 작성하는 방법](./writing-a-policy.md)을 알았으니, 프론트엔드에서도 정책을 인가 확인으로 보완해야 하는 경우를 살펴보자.

대부분은 여러 플러그인에 있는 실제 기능을 플러그인 작성자가 이미 인가 뒤에 두었다. 권한 백엔드가 권한 정책으로 인가 결과를 반환하면, 플러그인 프론트엔드가 그에 맞춰 해당 UI 컴포넌트를 표시하거나 숨기거나 비활성화한다.

하지만 통합 담당자가 프론트엔드에서 정책을 보완해야 하는 경우도 있다. 앱 수준 라우팅이 한 예이다.

Backstage 권한 정책이 `catalogEntityCreatePermission`을 요청한 사용자에게 `DENY`를 반환할 수 있다면, 예를 들어 `/catalog-import` 페이지 접근을 완전히 없애는 것이 합리적일 수 있다.

```tsx title="packages/app/src/App.tsx"
import { RequirePermission } from '@backstage/plugin-permission-react';
import { catalogEntityCreatePermission } from '@backstage/plugin-catalog-common/alpha';

const routes = (
  <FlatRoutes>
    <Route
      path="/catalog-import"
      element={
        {/* highlight-next-line */}
        <RequirePermission permission={catalogEntityCreatePermission}>
          <CatalogImportPage />
        </RequirePermission>
      }
    />
    {/* ... */}
  </FlatRoutes>
);
```

이렇게 바꾸면 `catalogEntityCreatePermission`이 거부된 사용자는 `/catalog-import` 페이지에 접근할 수 없다.
