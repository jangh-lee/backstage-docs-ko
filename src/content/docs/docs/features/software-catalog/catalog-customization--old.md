---
title: 카탈로그 사용자 정의(기존 프론트엔드 시스템)
description: Backstage 소프트웨어 카탈로그에 사용자 정의 필터나 인터페이스 요소를 추가하는 방법
---

::::note
이 문서는 아직 기존 프론트엔드 시스템을 쓰는 Backstage 앱을 위한 것이다.
앱이 새 프론트엔드 시스템을 쓴다면
[현재 가이드](./catalog-customization.md)를 읽는다.
::::

Backstage 소프트웨어 카탈로그에는 카탈로그 엔티티를 필터링하고 찾는 기본 `CatalogIndexPage`가 들어 있다. 이 페이지는 `@backstage/create-app`이 기본으로 설정해 둔다. 처음 선택되는 필터를 정하거나, 열을 조정하거나, 액션을 추가하거나, 카탈로그에 사용자 정의 필터를 추가하는 등 기본 인덱스 페이지를 바꾸고 싶다면 아래 절에서 방법을 설명한다.

## 페이지네이션

`CatalogIndexPage`의 페이지네이션 초기 지원은 Backstage v1.21.0에서 추가되었다. 이 기능을 쓰려면 그 버전 이상인지 확인한다. 페이지네이션을 켜려면 다음처럼 `pagination` prop만 넘기면 된다.

```tsx title="packages/app/src/App.tsx"
<Route path="/catalog" element={<CatalogIndexPage pagination />} />
```

## 내보내기

카탈로그 내보내기를 켜려면 `exportSettings` prop에 `enabled: true`를 넘긴다.

```tsx title="packages/app/src/App.tsx"
<Route
  path="/catalog"
  element={<CatalogIndexPage exportSettings={{ enabled: true }} />}
/>
```

이렇게 하면 버튼이 생기고, 기본적으로 카탈로그 표의 데이터를 CSV와 JSON 형식으로 내보내는 옵션이 들어 있다. 내보낼 때는 대화상자가 열려 사용자가 내보내기 형식과 포함할 열을 고를 수 있다.

### 내보내기 사용자 정의

`CatalogExportSettings` 인터페이스의 여러 옵션으로 `exportSettings` prop을 설정해 내보내기 동작을 사용자 정의할 수 있다.

```tsx
export interface CatalogExportSettings {
  enabled?: boolean;
  /**
   * 내보내기에 포함할 열의 배열.
   *
   * 각 열에는 `entityFilterKey`(카탈로그 API가 반환하는 엔티티 객체 안을 가리키는 점으로 구분된 경로)가 필요하고, 표시용 `title`은 선택 사항이다.
   * `title`을 생략하면 `entityFilterKey`를 표시 제목으로 쓴다.
   *
   * 기본 열은 name, type, owner, description이다.
   **/
  columns?: CatalogExportSettingsColumn[];
  /**
   * 사용자 정의 내보내기 형식 핸들러의 맵.
   *
   * 각 맵 항목은 내보내기 함수와 선택적 표시 레이블을 제공한다.
   * 사용자 정의 형식은 내보내기 대화상자에 내장 CSV·JSON 옵션과 함께 나타난다.
   **/
  exporters?: Record<string, CatalogExporterConfig>;
  /** 내보내기가 성공적으로 끝난 뒤 호출되는 콜백 함수. 알림을 표시하거나 내보내기 후 작업을 실행할 때 유용하다. */
  onSuccess?: () => void;
  /** 내보내기가 실패하면 호출되는 콜백 함수. 오류 처리와 사용자 알림을 위해 Error를 담은 객체를 받는다. */
  onError?: (options: { error: Error }) => void;
  /** true이면 내장 CSV·JSON 내보내기 옵션을 숨긴다. 사용자 정의 내보내기만 쓰게 할 때 유용하다. */
  disableBuiltinExporters?: boolean;
}
```

#### 사용자 정의 내보내기 열

기본적으로 내보내기에는 name, type, owner, description 열이 들어간다.
내보내기 대화상자가 열리면 설정된 모든 열이 체크박스로 표시되고 미리 선택되어 있다.
사용자는 내보내기를 확정하기 전에 빼고 싶은 열의 선택을 해제할 수 있다.
사용할 수 있는 열은 다음처럼 사용자 정의할 수 있다.

```tsx title="packages/app/src/App.tsx"
import { CatalogIndexPage } from '@backstage/plugin-catalog';

const customColumns = [
  { entityFilterKey: 'metadata.name', title: 'Name' },
  { entityFilterKey: 'metadata.namespace', title: 'Namespace' },
  { entityFilterKey: 'spec.owner', title: 'Owner' },
];

<CatalogIndexPage
  exportSettings={{
    enabled: true,
    columns: customColumns,
  }}
/>;
```

#### 사용자 정의 내보내기 형식

사용자 정의 내보내기 함수를 제공하면 CSV와 JSON 외의 내보내기 형식을 추가할 수 있다.
사용자 정의 내보내기 함수는 스트리밍 다운로드를 위해 **비동기 제너레이터(async generator)**를 쓴다.
지원하는 브라우저에서는 데이터가 생성되는 대로 디스크에 기록되므로 내보낼 전체 데이터를 메모리에 버퍼링하지 않는다.

```tsx title="packages/app/src/App.tsx"
import {
  CatalogIndexPage,
  CatalogExporter,
  CatalogExporterConfig,
} from '@backstage/plugin-catalog';
import { catalogApiRef } from '@backstage/plugin-catalog-react';

// 스트리밍을 위해 비동기 제너레이터를 쓰는 사용자 정의 내보내기 함수
const xmlExporter: CatalogExporter = ({ apis, columns, streamRequest }) => {
  const catalogApi = apis.get(catalogApiRef);

  // XML 조각을 내보내는 비동기 제너레이터를 반환한다
  async function* generateXml() {
    yield '<?xml version="1.0" encoding="UTF-8"?>\n<entities>\n';

    for await (const page of catalogApi.streamEntities(streamRequest)) {
      for (const entity of page) {
        // 각 엔티티를 XML로 직렬화해 바로 내보낸다
        yield serializeEntityToXml(entity, columns);
      }
    }

    yield '</entities>';
  }

  return {
    generator: generateXml(),
    contentType: 'application/xml',
  };
};

const yamlExporter: CatalogExporter = ({ apis, columns, streamRequest }) => {
  const catalogApi = apis.get(catalogApiRef);

  async function* generateYaml() {
    for await (const page of catalogApi.streamEntities(streamRequest)) {
      for (const entity of page) {
        yield serializeEntityToYaml(entity, columns);
        yield '---\n'; // YAML 문서 구분자
      }
    }
  }

  return {
    generator: generateYaml(),
    contentType: 'application/x-yaml',
  };
};

const exporters: Record<string, CatalogExporterConfig> = {
  xml: { exporter: xmlExporter, label: 'XML' },
  yaml: { exporter: yamlExporter, label: 'YAML' },
};

<CatalogIndexPage
  exportSettings={{
    enabled: true,
    exporters,
  }}
/>;
```

사용자 정의 내보내기 형식을 제공하면 내보내기 대화상자에 내장 CSV·JSON 옵션과 함께 나타난다.

#### 성공·오류 콜백

내보내기 성공이나 실패를 처리하는 콜백도 제공할 수 있다.

```tsx title="packages/app/src/App.tsx"
<CatalogIndexPage
  exportSettings={{
    enabled: true,
    onSuccess: () => {
      // 내보내기 성공 처리
      notificationApi.success({ message: 'Export completed!' });
    },
    onError: ({ error }) => {
      // 내보내기 오류 처리
      notificationApi.error({
        message: `Export failed: ${error.message}`,
      });
    },
  }}
/>
```

#### 종합 예시

다음은 모든 사용자 정의 옵션을 함께 쓰는 예시다.

```tsx title="packages/app/src/App.tsx"
<CatalogIndexPage
  exportSettings={{
    enabled: true,
    columns: [
      { entityFilterKey: 'metadata.name', title: 'Name' },
      { entityFilterKey: 'spec.type', title: 'Type' },
      { entityFilterKey: 'spec.owner', title: 'Owner' },
      { entityFilterKey: 'metadata.namespace', title: 'Namespace' },
    ],
    exporters: {
      xml: { exporter: xmlExporter, label: 'XML' },
      yaml: { exporter: yamlExporter, label: 'YAML' },
    },
    onSuccess: () => {
      notificationApi.success({ message: 'Export completed!' });
    },
    onError: ({ error }) => {
      notificationApi.error({
        message: `Export failed: ${error.message}`,
      });
    },
  }}
/>
```

## 처음 선택되는 필터

기본적으로 처음 선택되는 필터는 Owned다. 카탈로그를 아직 채우는 중이라면 처음에 빈 목록이 보일 수 있다. 기본값을 All로 바꾸고 싶다면 다음처럼 한다.

```tsx title="packages/app/src/App.tsx"
<Route
  path="/catalog"
  element={<CatalogIndexPage initiallySelectedFilter="all" />}
/>
```

가능한 옵션은 owned, starred, all이다.

## 처음 선택되는 kind

카탈로그를 볼 때 처음 선택되는 `kind`는 기본적으로 Component지만, 다르게 하고 싶은 이유가 있을 수 있다. 조직에서 항상 Domain을 기본으로 하고 싶다면 다음처럼 한다.

```tsx title="packages/app/src/App.tsx"
<Route path="/catalog" element={<CatalogIndexPage initialKind="domain" />} />
```

가능한 옵션은 모든 [기본 `kind`](system-model.md)와 직접 추가한 사용자 정의 `kind`다.

## 소유자 선택기 모드

소유자(Owner) 필터에는 기본적으로 카탈로그에서 실제로 엔티티를 소유한 User와 Group만 목록에 나온다. 이를 바꿀 이유가 있다면 다음처럼 한다.

```tsx title="packages/app/src/App.tsx"
<Route path="/catalog" element={<CatalogIndexPage ownerPickerMode="all" />} />
```

가능한 옵션은 owners-only, all이다.

## 표 옵션

Backstage에서 쓰는 표는 [`@material-table/core`](https://material-table-core.github.io/)를 바탕으로 만들어졌다. `CatalogIndexPage`에는 기반 표를 어느 정도 사용자 정의할 수 있는 `tableOptions` prop이 있지만, Backstage에 하드코딩되어 바꿀 수 없는 설정도 있다. 다음은 이 prop으로 표 헤더의 검색 필터 입력란을 끄는 예시다.

```tsx title="packages/app/src/App.tsx"
<Route
  path="/catalog"
  element={<CatalogIndexPage tableOptions={{ search: false }} />}
/>
```

`tableOptions`로 설정할 수 있는 옵션은 많다. 전체 설정 목록은 [`@material-table/core` `Options` 인터페이스](https://github.com/material-table-core/core/blob/v3.1.0/types/index.d.ts#L323)에서 볼 수 있다(현재 Backstage가 쓰는 버전이 `v3.1.0`이므로 이 링크는 `@material-table/core`의 `v3.1.0`을 가리킨다).

## 열 사용자 정의

`CatalogIndexPage`에 보이는 열은 대부분의 경우 좋은 출발점이 되도록 골랐다. 하지만 기존 `kind`나 사용자 정의 `kind`에서 열을 추가하거나 빼고 싶을 때가 있다.

### 기존 kind에 열 추가하기

카탈로그의 `User` `kind`에 User Email 열을 새로 추가한다고 하자. `App.tsx`에서 `CatalogIndexPage` 컴포넌트에 넘기는 `columns`를 오버라이드하면 된다. 먼저 오버라이드할 엔티티 `kind`를 맞춰 보고, 보여 줄 열을 정의한다.

```tsx title="packages/app/src/App.tsx"
{/* prettier-ignore */ /* highlight-add-start */}
const myColumnsFunc: CatalogTableColumnsFunc = entityListContext => {
  if (entityListContext.filters.kind?.value === 'user') {
    return [
      // 기존 열을 렌더링한다
      ...CatalogTable.defaultColumnsFunc(entityListContext),
      // 새 열을 여기에 추가한다
    ];
  }

  return CatalogTable.defaultColumnsFunc(entityListContext);
};
{/* prettier-ignore */ /* highlight-add-end */}
```

그다음 `createUserEmailColumn` 함수를 구현해 열 목록에 추가한다. `field`는 엔티티의 데이터에 접근할 때 쓰고, `render`로는 데이터를 표시하는 방식을 사용자 정의한다.

```tsx title="packages/app/src/App.tsx"
{/* highlight-add-start */}
const createUserEmailColumn = (): TableColumn<CatalogTableRow> => ({
  title: 'User Email',
  field: 'entity.spec.profile.email',
  render: ({ entity }) => (
    <OverflowTooltip
      text={entity.spec?.profile?.['email'] || 'N/A'}
      placement="bottom-start"
    />
  ),
});
{/* highlight-add-end */}

const myColumnsFunc: CatalogTableColumnsFunc = entityListContext => {
  if (entityListContext.filters.kind?.value === 'user') {
    return [
      // 기존 열을 렌더링한다
      ...CatalogTable.defaultColumnsFunc(entityListContext),
      // 새 열을 여기에 추가한다
      {/* highlight-add-next-line */}
      createUserEmailColumn(),
    ];
  }

  return CatalogTable.defaultColumnsFunc(entityListContext);
};
```

마지막으로 `myColumnsFunc`를 `CatalogIndexPage` 컴포넌트에 넘긴다.

```tsx title="packages/app/src/App.tsx"
const routes = (
  <FlatRoutes>
    <Route
      path="/catalog"
      element={
        <CatalogIndexPage
          pagination={{ mode: 'offset', limit: 20 }}
          {/* highlight-add-next-line */}
          columns={myColumnsFunc}
        />
      }
    />
    {/* Other routes */}
  </FlatRoutes>
)
```

### 사용자 정의 kind나 특정 kind에 열 추가하기

사용자 정의 `Kind`를 추가할 때도 열을 사용자 정의할 수 있다. 이 기능은 Backstage `v1.23.0` 이상에서 쓸 수 있다. 예를 들면 다음과 같다.

```tsx title="packages/app/src/App.tsx"
import {
  CatalogEntityPage,
  CatalogIndexPage,
  catalogPlugin,
  {/* highlight-add-start */}
  CatalogTable,
  CatalogTableColumnsFunc,
  {/* highlight-add-end */}
} from '@backstage/plugin-catalog';

{/* highlight-add-start */}
const myColumnsFunc: CatalogTableColumnsFunc = entityListContext => {
  if (entityListContext.filters.kind?.value === 'MyKind') {
    return [
      CatalogTable.columns.createNameColumn(),
      CatalogTable.columns.createOwnerColumn(),
    ];
  }

  return CatalogTable.defaultColumnsFunc(entityListContext);
};
{/* highlight-add-end */}

{/* highlight-remove-next-line */}
<Route path="/catalog" element={<CatalogIndexPage />} />
{/* highlight-add-next-line */}
<Route path="/catalog" element={<CatalogIndexPage columns={myColumnsFunc} />} />
```

:::note

위 예시에서는 간단히 보이려고 파일 내용을 줄였다.

:::

## 액션 사용자 정의

`CatalogIndexPage`에는 보기(view), 편집(edit), 즐겨찾기(star) 세 가지 기본 액션이 있다. 액션을 더 추가하고 싶을 수 있다.

기존 Material UI v4 컴포넌트는 스크린 리더 전용 레이블을 제공한다. 앱에 컴포넌트 패키지가 설치되어 있는지 확인한다.

```sh
yarn --cwd packages/app add @material-ui/core @material-ui/icons
```

그다음 아래처럼 한다.

```tsx title="packages/app/src/App.tsx"
import {
  AlertDisplay,
  OAuthRequestDialog,
  SignInPage,
  {/* highlight-add-next-line */}
  TableProps,
} from '@backstage/core-components';

import {
  CatalogEntityPage,
  CatalogIndexPage,
  {/* highlight-add-next-line */}
  CatalogTableRow,
  catalogPlugin,
} from '@backstage/plugin-catalog';

{/* highlight-add-start */}
import Typography from '@material-ui/core/Typography';
import OpenInNew from '@material-ui/icons/OpenInNew';
{/* highlight-add-end */}

{/* highlight-add-start */}
const customActions: TableProps<CatalogTableRow>['actions'] = [
  ({ entity }) => {
    const url = 'https://backstage.io/';
    const title = `View - ${entity.metadata.name}`;

    return {
      icon: () => (
        <>
          <Typography variant="srOnly">{title}</Typography>
          <OpenInNew fontSize="small" />
        </>
      ),
      tooltip: title,
      disabled: !url,
      onClick: () => {
        if (!url) return;
        window.open(url, '_blank');
      },
    };
  },
];
{/* highlight-add-end */}

{/* highlight-remove-next-line */}
<Route path="/catalog" element={<CatalogIndexPage />} />
{/* highlight-add-next-line */}
<Route path="/catalog" element={<CatalogIndexPage actions={customActions} />} />
```

:::note

위 예시에서는 간단히 보이려고 `App.tsx` 내용을 줄였다.

:::

위 사용자 정의는 기존 액션을 오버라이드한다. 현재 기존 액션을 유지하면서 직접 만든 액션을 추가하는 유일한 방법은 [`defaultActions`](https://github.com/backstage/backstage/blob/57397e7d6d2d725712c439f4ab93f2ac6aa27bf8/plugins/catalog/src/components/CatalogTable/CatalogTable.tsx#L113-L168)에서 기존 액션을 복사해 배열에 함께 넣는 것이다.

## 필터 사용자 정의

필터를 사용자 정의하는 방법은 여러 가지다. prop으로 기존 필터를 조정하거나, 기본 필터를 추가하거나 빼거나, 완전히 새로운 사용자 정의 필터를 만들 수 있다. 아래 절에서 이런 경우를 다룬다.

### 기본 필터 prop

사용할 수 있는 기본 필터 묶음이 있고, 이 필터는 이 문서 앞에서 다룬 prop을 모두 노출한다. 다음처럼 쓸 수 있다.

```tsx title="packages/app/src/App.tsx"
import { DefaultFilters } from '@backstage/plugin-catalog-react';

<Route
  path="/catalog"
  element={
    <CatalogIndexPage
      filters={
        <>
          <DefaultFilters
            initialKind="Domain"
            initiallySelectedFilter="all"
            ownerPickerMode="all"
          />
        </>
      }
    />
  }
/>;
```

### 기본 필터 빼기

라이프사이클(Lifecycle), 태그(Tag), 처리 상태(Processing Status) 필터를 쓰지 않을 이유가 있다면 다음 예시처럼 뺄 수 있다.

```tsx title="packages/app/src/App.tsx"
import {
  EntityKindPicker,
  EntityTypePicker,
  UserListPicker,
  EntityOwnerPicker,
  EntityNamespacePicker,
} from '@backstage/plugin-catalog-react';

<Route
  path="/catalog"
  element={
    <CatalogIndexPage
      filters={
        <>
          <EntityKindPicker />
          <EntityTypePicker />
          <UserListPicker />
          <EntityOwnerPicker />
          <EntityNamespacePicker />
        </>
      }
    />
  }
/>;
```

### 사용자 정의 필터

사용자 정의 필터를 추가할 수 있다. 예를 들어 엔티티에 추가한 사용자 정의 어노테이션 `company.com/security-tier`로 필터링하고 싶다고 하자. 이런 요구를 지원하는 필터는 다음처럼 만든다.

먼저 `EntityFilter` 인터페이스를 구현하는 새 필터를 만든다.

```ts
import { EntityFilter } from '@backstage/plugin-catalog-react';
import { Entity } from '@backstage/catalog-model';

class EntitySecurityTierFilter implements EntityFilter {
  constructor(readonly values: string[]) {}
  filterEntity(entity: Entity): boolean {
    const tier = entity.metadata.annotations?.['company.com/security-tier'];
    return tier !== undefined && this.values.includes(tier);
  }
}
```

`EntityFilter` 인터페이스로는 `catalog-backend`에 전달되는 백엔드 필터나, 백엔드에서 엔티티를 불러온 뒤 적용되는 프론트엔드 필터를 만들 수 있다.

이 필터로 기본 필터를 타입 안전하게 확장한다. 이 필터 옆 적당한 곳에 기본 필터를 확장하는 사용자 정의 필터 형태를 만든다.

```ts
export type CustomFilters = DefaultEntityFilters & {
  securityTiers?: EntitySecurityTierFilter;
};
```

이 필터를 제어하려면 보안 등급별 체크박스를 보여 주는 React 컴포넌트를 만들면 된다. 이 컴포넌트는 `useEntityList` 훅을 쓰는데, 이 훅은 확장한 필터 타입을 [제네릭](https://www.typescriptlang.org/docs/handbook/2/generics.html) 파라미터로 받는다.

```tsx
export const EntitySecurityTierPicker = () => {
  // CustomFilter 제네릭 덕분에 securityTiers 키를 인식한다
  const {
    filters: { securityTiers },
    updateFilters,
  } = useEntityList<CustomFilters>();

  // 이미 선택되어 있는지에 따라 값을 토글한다
  function onChange(value: string) {
    const newTiers = securityTiers?.values.includes(value)
      ? securityTiers.values.filter(tier => tier !== value)
      : [...(securityTiers?.values ?? []), value];
    updateFilters({
      securityTiers: newTiers.length
        ? new EntitySecurityTierFilter(newTiers)
        : undefined,
    });
  }

  const tierOptions = ['1', '2', '3'];
  return (
    <FormControl component="fieldset">
      <Typography variant="button">Security Tier</Typography>
      <FormGroup>
        {tierOptions.map(tier => (
          <FormControlLabel
            key={tier}
            control={
              <Checkbox
                checked={securityTiers?.values.includes(tier)}
                onChange={() => onChange(tier)}
              />
            }
            label={`Tier ${tier}`}
          />
        ))}
      </FormGroup>
    </FormControl>
  );
};
```

이제 컴포넌트를 `CatalogIndexPage`에 추가한다.

```tsx title="packages/app/src/App.tsx"
{/* prettier-ignore */ /* highlight-add-start */}
import { DefaultFilters } from '@backstage/plugin-catalog-react';
{/* prettier-ignore */ /* highlight-add-end */}

const routes = (
  <FlatRoutes>
    <Navigate key="/" to="catalog" />
    {/* highlight-remove-next-line */}
    <Route path="/catalog" element={<CatalogIndexPage />} />
    {/* highlight-add-start */}
    <Route
      path="/catalog"
      element={
        <CatalogIndexPage
          filters={
            <>
              <DefaultFilters />
              <EntitySecurityTierPicker />
            </>
          }
        />
      }
    />
    {/* highlight-add-end */}
    {/* ... */}
  </FlatRoutes>
);
```

같은 방법으로 _기본_ 필터를 다른 인터페이스로 사용자 정의할 수도 있다. 이때는 필터 형태가 기본값과 같으므로 제네릭 인자가 필요 없다.

## 고급 사용자 정의

위 방법 중 어느 것도 요구에 맞지 않는다면 `CatalogIndexPage`를 완전히 직접 만드는 방법을 택할 수 있다.

```tsx title="packages/app/src/components/catalog/CustomCatalogIndex.tsx"
import {
  PageWithHeader,
  Content,
  ContentHeader,
  SupportButton,
} from '@backstage/core-components';
import { useApi, configApiRef } from '@backstage/core-plugin-api';
import { CatalogTable } from '@backstage/plugin-catalog';
import {
  EntityListProvider,
  CatalogFilterLayout,
  EntityKindPicker,
  EntityLifecyclePicker,
  EntityNamespacePicker,
  EntityOwnerPicker,
  EntityProcessingStatusPicker,
  EntityTagPicker,
  EntityTypePicker,
  UserListPicker,
} from '@backstage/plugin-catalog-react';

export const CustomCatalogPage = () => {
  const orgName =
    useApi(configApiRef).getOptionalString('organization.name') ?? 'Backstage';

  return (
    <PageWithHeader title={orgName} themeId="home">
      <Content>
        <ContentHeader title="">
          <SupportButton>All your software catalog entities</SupportButton>
        </ContentHeader>
        <EntityListProvider pagination>
          <CatalogFilterLayout>
            <CatalogFilterLayout.Filters>
              <EntityKindPicker />
              <EntityTypePicker />
              <UserListPicker />
              <EntityOwnerPicker />
              <EntityLifecyclePicker />
              <EntityTagPicker />
              <EntityProcessingStatusPicker />
              <EntityNamespacePicker />
            </CatalogFilterLayout.Filters>
            <CatalogFilterLayout.Content>
              <CatalogTable />
            </CatalogFilterLayout.Content>
          </CatalogFilterLayout>
        </EntityListProvider>
      </Content>
    </PageWithHeader>
  );
};
```

위 코드는 완전히 직접 만든 `CatalogIndexPage`의 아주 기본적인 형태다. 여러 prop으로 무엇을 할 수 있는지 살펴보는 것이 좋다. 이 예시는 [`DefaultCatalogPage`](https://github.com/backstage/backstage/blob/master/plugins/catalog/src/components/CatalogPage/DefaultCatalogPage.tsx)에 쓰인 구성 요소를 바탕으로 만들었다.

:::note

카탈로그 인덱스 페이지는 쉽게 사용자 정의할 수 있도록 코드를 최소한으로 유지하게 설계되었다. 하지만 복제본을 만들면 시간이 지나면서 원본과 어긋나 뒤처질 수 있다. 카탈로그 [CHANGELOG](https://github.com/backstage/backstage/blob/master/plugins/catalog/CHANGELOG.md)를 주기적으로 확인한다.

:::

`CustomCatalogPage`라고 이름 붙인 이 사용자 정의 `CatalogIndexPage`를 쓰려면 다음과 같이 바꿔야 한다.

```tsx title="packages/app/src/App.tsx"
const routes = (
  <FlatRoutes>
    <Navigate key="/" to="catalog" />
    {/* highlight-remove-next-line */}
    <Route path="/catalog" element={<CatalogIndexPage />} />
    {/* highlight-add-start */}
    <Route path="/catalog" element={<CatalogIndexPage />}>
      <CustomCatalogPage />
    </Route>
    {/* highlight-add-end */}
    {/* ... */}
  </FlatRoutes>
);
```
