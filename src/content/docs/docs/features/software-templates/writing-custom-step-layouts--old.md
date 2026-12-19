---
title: 사용자 정의 단계 레이아웃 작성(기존 프론트엔드 시스템)
description: 기본 단계 폼 레이아웃을 재정의하는 방법
---

::::note
이 문서는 아직 기존 프론트엔드 시스템을 쓰는 Backstage 앱을 위한 것이다.
앱이 새 프론트엔드 시스템을 쓴다면 [최신 가이드](./writing-custom-step-layouts.md)를
읽는다.
::::

프론트엔드에서 렌더링되는 각 단계의 폼은 [react-jsonschema-form](https://rjsf-team.github.io/react-jsonschema-form/docs/)의 기본 폼 레이아웃을 쓴다. 특정 단계에 `ui:ObjectFieldTemplate` 속성을 지정하면 이 동작을 재정의할 수 있다.

```yaml
parameters:
  - title: Fill in some steps
    ui:ObjectFieldTemplate: TwoColumn
```

[react-jsonschema-form](https://rjsf-team.github.io/react-jsonschema-form/docs/)에서 쓰는 것과 같은 [필드](https://rjsf-team.github.io/react-jsonschema-form/docs/advanced-customization/custom-templates#objectfieldtemplate)이지만, 위의 `TwoColumn` 문자열 값이 React 컴포넌트로 해석되도록 몇 가지 단계를 추가해야 한다.

## React 컴포넌트를 사용자 정의 단계 레이아웃으로 등록하기

[createScaffolderLayout](https://backstage.io/api/stable/functions/_backstage_plugin-scaffolder-react.index.createScaffolderLayout.html) 함수로 컴포넌트를 사용자 정의 단계 레이아웃으로 지정한다.

```tsx
import { scaffolderPlugin } from '@backstage/plugin-scaffolder';
import {
  createScaffolderLayout,
  LayoutTemplate,
} from '@backstage/plugin-scaffolder-react';
import { Grid } from '@material-ui/core';

const TwoColumn: LayoutTemplate = ({ properties, description, title }) => {
  const mid = Math.ceil(properties.length / 2);

  return (
    <>
      <h1>{title}</h1>
      <h2>In two column layout!!</h2>
      <Grid container justifyContent="flex-end">
        {properties.slice(0, mid).map(prop => (
          <Grid item xs={6} key={prop.content.key}>
            {prop.content}
          </Grid>
        ))}
        {properties.slice(mid).map(prop => (
          <Grid item xs={6} key={prop.content.key}>
            {prop.content}
          </Grid>
        ))}
      </Grid>
      {description}
    </>
  );
};

export const TwoColumnLayout = scaffolderPlugin.provide(
  createScaffolderLayout({
    name: 'TwoColumn',
    component: TwoColumn,
  }),
);
```

컴포넌트를 사용자 정의 레이아웃으로 등록했으면 `ScaffolderPage`에 `layouts`를 전달해야 한다.

```tsx
import { MyCustomFieldExtension } from './scaffolder/MyCustomExtension';
import { TwoColumnLayout } from './components/scaffolder/customScaffolderLayouts';

const routes = (
  <FlatRoutes>
    ...
    <Route path="/create" element={<ScaffolderPage />}>
      <ScaffolderLayouts>
        <TwoColumnLayout />
      </ScaffolderLayouts>
    </Route>
    ...
  </FlatRoutes>
);
```

## 사용자 정의 단계 레이아웃 사용하기

`ScaffolderLayouts` 컴포넌트의 자식으로 `ScaffolderPage`에 전달한 컴포넌트는 모두 템플릿 파일에서 `ui:ObjectFieldTemplate`으로 쓸 수 있다.

```yaml
parameters:
  - title: Fill in some steps
    ui:ObjectFieldTemplate: TwoColumn
```
