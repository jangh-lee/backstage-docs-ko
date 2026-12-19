---
title: 카탈로그 사용자 정의
description: Backstage 소프트웨어 카탈로그에 사용자 정의 필터나 인터페이스 요소를 추가하는 방법
---

::::note
이 문서는 새 Backstage 앱의 기본값인 새 프론트엔드 시스템을 기준으로 작성했다.
Backstage 앱이 아직 기존 프론트엔드 시스템을 쓴다면
[이 가이드의 기존 프론트엔드 시스템 버전](./catalog-customization--old.md)을
읽는다.
::::

Backstage 소프트웨어 카탈로그에는 기본 카탈로그 인덱스 페이지와 엔티티 페이지가 들어 있고, `app-config.yaml`로 폭넓게 설정할 수 있다. 이 가이드는 새 프론트엔드 시스템에서 카탈로그를 사용자 정의하는 방법을 다룬다.

## 카탈로그 인덱스 페이지

카탈로그 인덱스 페이지는 `app-config.yaml`의 익스텐션으로 설정할 수 있다. 예를 들어 페이지네이션을 켜려면 다음과 같이 한다.

```yaml title="app-config.yaml"
app:
  extensions:
    - page:catalog:
        config:
          pagination: true
```

추가 옵션으로 페이지네이션을 설정할 수도 있다.

```yaml title="app-config.yaml"
app:
  extensions:
    - page:catalog:
        config:
          pagination:
            mode: offset
            limit: 20
```

### 카탈로그 내보내기 설정

카탈로그 내보내기 기능은 새 프론트엔드 시스템에서 쓸 수 있고, `app-config.yaml`로 켤 수 있다.
켜면 버튼이 생기고, 기본적으로 카탈로그 표의 데이터를 CSV와 JSON 형식으로 내보내는 옵션이 들어 있다.
내보낼 때는 대화상자가 열려 사용자가 내보내기 형식과 포함할 열을 고를 수 있다.

#### 기본 설정

카탈로그 내보내기를 켜려면 다음 설정을 추가한다.

```yaml title="app-config.yaml"
app:
  extensions:
    - page:catalog:
        config:
          exportSettings:
            enabled: true
            # 선택 사항: 내장 CSV·JSON 형식을 숨기고 직접 제공한 내보내기만 보여 준다
            disableBuiltinExporters: false
```

이렇게 하면 카탈로그 인덱스 페이지에 "Export selection" 버튼이 나타나고, 사용자는 현재 필터링된 카탈로그 엔티티를 CSV나 JSON 형식으로 내보낼 수 있다.

#### 고급 설정

사용자 정의 내보내기 형식이나 열을 쓰려면 `pluginId: 'catalog'`인 프론트엔드
모듈에 내보내기 설정 익스텐션을 설치한다. 카탈로그 페이지는 자기 플러그인과
모듈에서 온 내보내기 설정만 받는다.

```tsx title="src/catalogExportExtension.tsx"
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import {
  CatalogExportConfigBlueprint,
  type CatalogExporter,
} from '@backstage/plugin-catalog';
import { catalogApiRef } from '@backstage/plugin-catalog-react';

// 스트리밍 비동기 제너레이터로 사용자 정의 내보내기 형식을 정의한다
const yamlExporter: CatalogExporter = ({ apis, columns, streamRequest }) => {
  const catalogApi = apis.get(catalogApiRef);

  // YAML 조각을 내보내는 비동기 제너레이터를 반환한다
  async function* generateYaml() {
    for await (const page of catalogApi.streamEntities(streamRequest)) {
      for (const entity of page) {
        // 각 엔티티를 YAML로 직렬화해 바로 내보낸다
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

// 블루프린트로 익스텐션을 만든다
const catalogExportExtension = CatalogExportConfigBlueprint.make({
  params: {
    exporters: {
      yaml: { exporter: yamlExporter, label: 'YAML' },
    },
    columns: [{ entityFilterKey: 'metadata.name', title: 'Name' }],
    onSuccess: () => {
      console.log('Export successful!');
    },
    onError: ({ error }) => {
      console.error('Export failed:', error);
    },
  },
});

// 이 익스텐션을 제공하는 모듈을 만든다
export default createFrontendModule({
  pluginId: 'catalog',
  extensions: [catalogExportExtension],
});
```

그다음 이 모듈을 앱 기능에 등록한다.

```tsx title="packages/app-next/src/App.tsx"
import catalogExportExtension from './catalogExportExtension';

const app = createApp({
  features: [
    // ... 다른 기능
    catalogExportExtension,
  ],
});
```

`CatalogExportConfigBlueprint`는 다음 속성을 지원한다.

- **`exporters`** - 사용자 정의 내보내기 형식 설정(예: XML, YAML)의 Record. 각 설정은 `exporter` 함수와 선택적 `label`로 이루어진 `CatalogExporterConfig` 형태를 쓴다
- **`columns`** - 내보내기에 포함할 사용자 정의 열. 각 열은 엔티티 필드 경로(`entityFilterKey`)와 선택적 표시 `title`을 지정한다. 지정하지 않으면 기본값은 Name, Type, Owner, Description이다
- **`onSuccess`** - 내보내기가 성공하면 호출되는 콜백 함수
- **`onError`** - 내보내기가 실패하면 호출되는 콜백 함수. `{ error: Error }`를 받는다

<a id="catalog-filters"></a>

### 카탈로그 필터

카탈로그 인덱스 페이지에는 기본 필터 묶음(kind, type, owner, lifecycle, tag, namespace, processing status)이 들어 있다. 이 필터는 익스텐션으로 설정할 수 있다. 예를 들어 처음 선택되는 kind 필터를 정하려면 다음과 같이 한다.

```yaml title="app-config.yaml"
app:
  extensions:
    - catalog-filter:catalog/kind:
        config:
          initialFilter: domain
```

처음 선택되는 목록 필터를 "owned" 대신 "all"로 하려면 다음과 같이 한다.

```yaml title="app-config.yaml"
app:
  extensions:
    - catalog-filter:catalog/list:
        config:
          initialFilter: all
```

### 사용자 정의 필터

`@backstage/plugin-catalog-react/alpha`의 `CatalogFilterBlueprint`로 사용자 정의 카탈로그 필터를 만들 수 있다. 예를 들어 사용자 정의 보안 등급 필터를 추가하려면 다음과 같이 한다.

```tsx title="packages/app/src/catalog/SecurityTierFilter.tsx"
import { CatalogFilterBlueprint } from '@backstage/plugin-catalog-react/alpha';

export const securityTierFilter = CatalogFilterBlueprint.make({
  name: 'security-tier',
  params: {
    loader: async () => {
      const { EntitySecurityTierPicker } = await import(
        './EntitySecurityTierPicker'
      );
      return <EntitySecurityTierPicker />;
    },
  },
});
```

그다음 프론트엔드 모듈로 설치한다.

```tsx title="packages/app/src/catalog/catalogCustomizations.tsx"
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { securityTierFilter } from './SecurityTierFilter';

export default createFrontendModule({
  pluginId: 'catalog',
  extensions: [securityTierFilter],
});
```

그리고 앱에 모듈을 등록한다.

```tsx title="packages/app/src/App.tsx"
import { createApp } from '@backstage/frontend-defaults';
import catalogCustomizations from './catalog/catalogCustomizations';

const app = createApp({
  features: [catalogCustomizations],
});

export default app.createRoot();
```

### 기본 필터 빼기

`app-config.yaml`에서 기본 필터를 `false`로 설정하면 끌 수 있다.

```yaml title="app-config.yaml"
app:
  extensions:
    - catalog-filter:catalog/lifecycle: false
    - catalog-filter:catalog/tag: false
    - catalog-filter:catalog/processing-status: false
```

<a id="customizing-columns-actions-and-table-options"></a>

## 열, 액션, 표 옵션 사용자 정의

기존 프론트엔드 시스템에서는 카탈로그 표의 열, 행 액션, 표 옵션을
`CatalogIndexPage` 컴포넌트에 prop으로 직접 넘겨 사용자 정의했다. 새
프론트엔드 시스템에서는 `page:catalog` 익스텐션을 오버라이드해서 사용자
정의한다.

예를 들어 사용자 정의 열이나 액션으로 카탈로그 인덱스 페이지를 바꾸려면
프론트엔드 모듈로 페이지 익스텐션을 오버라이드하면 된다.

```tsx title="packages/app/src/catalog/customCatalogPage.tsx"
import {
  PageBlueprint,
  createFrontendModule,
  createRouteRef,
} from '@backstage/frontend-plugin-api';

const customCatalogPage = PageBlueprint.make({
  params: {
    path: '/catalog',
    routeRef: createRouteRef({ aliasFor: 'catalog.catalogIndex' }),
    loader: async () => {
      const { CustomCatalogPage } = await import('./CustomCatalogPage');
      return <CustomCatalogPage />;
    },
  },
});

export default createFrontendModule({
  pluginId: 'catalog',
  extensions: [customCatalogPage],
});
```

사용자 정의 카탈로그 페이지 컴포넌트 안에서는 표의 열, 액션, 옵션을 모두
직접 제어할 수 있다. `@backstage/plugin-catalog`와
`@backstage/plugin-catalog-react`의 컴포넌트로 페이지를 구성할 수 있다.

```tsx title="packages/app/src/catalog/CustomCatalogPage.tsx"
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
    <EntityListProvider pagination>
      <PageWithHeader title={orgName} themeId="home">
        <Content>
          <ContentHeader title="">
            <SupportButton>All your software catalog entities</SupportButton>
          </ContentHeader>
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
        </Content>
      </PageWithHeader>
    </EntityListProvider>
  );
};
```

:::note

카탈로그 인덱스 페이지는 쉽게 사용자 정의할 수 있도록 코드를 최소한으로
유지하게 설계되었다. 하지만 복제본을 만들면 시간이 지나면서 원본과 어긋나
뒤처질 수 있다. 카탈로그
[CHANGELOG](https://github.com/backstage/backstage/blob/master/plugins/catalog/CHANGELOG.md)를
주기적으로 확인한다.

:::

익스텐션 오버라이드와 사용할 수 있는 여러 오버라이드 패턴은
[익스텐션 오버라이드](../../frontend-system/architecture/25-extension-overrides.md) 문서에서 자세히 볼 수 있다.

## 엔티티 페이지

### 엔티티 필터

카탈로그 엔티티 페이지에 붙는 익스텐션 중 상당수는 `filter` 설정을 받는다. `filter` 설정은 익스텐션을 어떤 엔티티에 적용하거나 표시할지 고르는 데 쓴다. 이런 익스텐션 대부분에는 기본 필터가 정의되어 있지만, 직접 필터를 제공해 오버라이드할 수 있다. 코드에서 필터를 정의할 때는 술어 함수(predicate function)나 엔티티 술어 쿼리를 쓸 수 있고, 설정에서는 엔티티 술어 쿼리만 쓸 수 있다.

<a id="entity-predicate-queries"></a>

### 엔티티 술어 쿼리

엔티티 술어(entity predicate) 문법은 카탈로그 엔티티를 필터링하는 JSON 기반의 최소한의 쿼리 언어다. [MongoDB 쿼리 문법](https://www.mongodb.com/docs/manual/tutorial/query-documents/)에서 느슨하게 영감을 받았으며, 동작은 대체로 같지만 연산자 묶음이 다르다.

가장 단순한 엔티티 술어는 키-값 매핑으로 이루어진 객체 표현식이다. 키는 엔티티 안의 값을 가리키는 점으로 구분된 전체 경로이고, 값은 대소문자를 구분하지 않고 비교할 값이다. 객체의 각 항목은 따로 평가되지만, 전체 술어가 일치하려면 모든 항목이 일치해야 한다. 예를 들어 다음은 유형이 `service`인 모든 Component 엔티티와 일치한다.

```json
{
  "filter": {
    "kind": "component",
    "spec.type": "service"
  }
}
```

YAML 문법으로 쓰면 다음과 같다.

```yaml
filter:
  kind: component
  spec.type: service
```

이 기본 문법 외에도 엔티티 술어는 논리 연산자를 지원한다. 논리 연산자는 중첩할 수 있고 객체 표현식을 감싸서 적용한다. 예를 들어 다음은 유형이 `service`나 `website`인 모든 Component 엔티티와 일치한다.

```json
{
  "filter": {
    "$all": [
      {
        "kind": "component"
      },
      {
        "$any": [{ "spec.type": "service" }, { "spec.type": "website" }]
      }
    ]
  }
}
```

YAML 문법으로 쓰면 다음과 같다.

```yaml
filter:
  $all:
    - kind: component
    - $any:
        - spec.type: service
        - spec.type: website
```

마지막으로 엔티티 술어는 객체 표현식의 값 자리에 쓸 수 있는 값 연산자도 지원한다. 예를 들어 다음은 앞의 예시를 더 간단히 표현한 것이다.

```json
{
  "filter": {
    "kind": "component",
    "spec.type": { "$in": ["service", "website"] }
  }
}
```

YAML 문법으로 쓰면 다음과 같다.

```yaml
filter:
  kind: component
  spec.type:
    $in: [service, website]
```

### 엔티티 술어 논리 연산자

이 절에서는 엔티티 술어의 모든 논리 연산자를 나열한다.

#### `$all`

`$all` 연산자의 문법은 다음과 같다.

```json
{ $all: [ { <expression1> }, { <expression2> }, ...] }
```

`$all` 연산자는 주어진 배열 안의 모든 표현식이 `true`이면 `true`로 평가된다. 빈 배열도 마찬가지이므로 `{ "$all": [] }`는 항상 `true`로 평가된다.

```yaml title="Example usage of $all"
filter:
  $all:
    - kind: component
    - $not:
        spec.type: service
```

#### `$any`

`$any` 연산자의 문법은 다음과 같다.

```json
{ $any: [ { <expression1> }, { <expression2> }, ...] }
```

`$any` 연산자는 주어진 배열 안의 표현식 중 하나 이상이 `true`이면 `true`로 평가된다. 빈 배열도 마찬가지이므로 `{ "$any": [] }`는 항상 `false`로 평가된다.

```yaml title="Example usage of $any"
filter:
  $any:
    - kind: component
    - metadata.annotations.github.com/project-slug: { $exists: true }
```

#### `$not`

`$not` 연산자의 문법은 다음과 같다.

```json
{ $not: { <expression> } }
```

`$not` 연산자는 주어진 표현식의 결과를 뒤집는다. 표현식이 `true`이면 `$not`은 false로 평가되고, 반대도 마찬가지다.

```yaml title="Example usage of $not"
filter:
  $not:
    kind: template
```

### 엔티티 술어 값 연산자

이 절에서는 엔티티 술어의 모든 값 연산자를 나열한다.

#### `$exists`

`$exists` 연산자의 문법은 다음과 같다.

```json
{ field: { $exists: <boolean> } }
```

`$exists` 연산자는 비교 대상 값의 존재 여부가 주어진 불리언과 일치하면 `true`로 평가된다. 즉 `{ $exists: true }`는 값이 정의되어 있을 때만 `true`로 평가되고, `{ $exists: false }`는 값이 정의되어 있지 않을 때만 `true`로 평가된다.

```yaml title="Example usage of $exists"
filter:
  metadata.annotations.github.com/project-slug: { $exists: true }
```

#### `$in`

`$in` 연산자의 문법은 다음과 같다.

```json
{ field: { $in: [ <primitive1>, <primitive2>, ... ] } }
```

`$in` 연산자는 비교 대상 값이 원시값 배열 안에 있으면 `true`로 평가된다. 비교는 대소문자를 구분하지 않으며 원시값끼리만 할 수 있다. 비교 대상 값이 객체나 배열이면 이 연산자는 항상 `false`로 평가된다.

```yaml title="Example usage of $in"
filter:
  kind:
    $in: [component, api]
```

#### `$contains`

`$contains` 연산자의 문법은 다음과 같다.

```json
{ field: { $contains: { <expression> } } }
```

`$contains` 연산자는 비교 대상 값이 배열이고, 배열 요소 중 하나 이상이 주어진 표현식과 완전히 일치하면 `true`로 평가된다. 비교 대상 값이 배열이 아니거나 배열이 비어 있으면 이 연산자는 항상 `false`로 평가된다.

배열과 비교하는 표현식에는 논리 연산자와 값 연산자를 포함해 유효한 엔티티 술어 표현식이라면 무엇이든 쓸 수 있다.

```yaml title="Example usage of $contains"
filter:
  relations:
    $contains:
      type: ownedBy
      targetRef:
        $in: [group:default/admins, group:default/viewers]
```

<a id="configure-groups-titles-and-icons"></a>

### 그룹, 제목, 아이콘 설정

엔티티 페이지에 나타나는 탭 그룹을 정의하고 사용자 정의할 수 있으며, 그룹과 개별 탭에 아이콘을 켤 수도 있다.

```yaml
app:
  extensions:
    # 엔티티 페이지(새 프론트엔드 시스템)
    - page:catalog/entity:
        config:
          # 그룹과 탭 제목 옆에 아이콘을 표시한다
          showNavItemIcons: true

          # 선택 사항: 기본 그룹과 그 아이콘을 오버라이드한다
          groups:
            - overview:
                title: Overview
                icon: dashboard
            - quality:
                title: Quality
                icon: verified
            - documentation:
                title: Docs
                icon: description
```

참고 사항:

- 그룹과 탭의 아이콘은 앱의 IconsApi로 찾는다. 문자열 아이콘 ID(예: `"dashboard"`)를 쓸 때는 해당 아이콘 번들이 앱에 켜져 있거나 설치되어 있는지 확인한다([IconBundleBlueprint 문서](https://backstage.io/api/stable/variables/_backstage_plugin-app-react.IconBundleBlueprint.html) 참고).
- 그룹 아이콘은 `showNavItemIcons`가 `true`일 때만 렌더링된다.

### 그룹 안의 콘텐츠 순서

기본적으로 각 그룹 안의 콘텐츠 항목은 제목의 알파벳순으로 정렬된다. `defaultContentOrder` 옵션으로 이를 바꿀 수 있으며, 두 가지 모드를 지원한다.

- **`title`**(기본값) — 콘텐츠 익스텐션의 제목 알파벳순으로 정렬한다(대소문자 구분 없음).
- **`natural`** — 익스텐션이 발견·등록된 원래 순서를 유지한다.

페이지 수준의 `defaultContentOrder`는 모든 그룹의 기본값을 정하고, 개별 그룹은 그룹별 `contentOrder`로 이를 오버라이드할 수 있다.

```yaml
app:
  extensions:
    - page:catalog/entity:
        config:
          # 모든 그룹의 기본 콘텐츠 순서
          defaultContentOrder: title

          groups:
            - documentation:
                title: Docs
                # 오버라이드: 이 그룹은 원래 순서를 유지한다
                contentOrder: natural
```

콘텐츠 순서는 그룹 안의 콘텐츠 항목에만 적용된다. 그룹에 속하지 않은 탭(어떤 그룹 정의와도 일치하지 않는 탭)은 항상 원래 순서를 유지한다.

### 그룹 별칭

그룹은 `aliases`, 즉 같은 그룹으로 취급할 다른 그룹 ID 목록을 선언할 수 있다. 별칭으로 지정된 그룹 ID를 대상으로 하는 엔티티 콘텐츠 익스텐션은 별칭을 선언한 그룹에 포함된다. 개별 익스텐션을 다시 설정하지 않고 그룹 이름을 바꾸거나 그룹을 합칠 때 유용하다.

```yaml
app:
  extensions:
    - page:catalog/entity:
        config:
          groups:
            - develop:
                title: Develop
                # 'development'를 대상으로 하는 콘텐츠가 이 그룹에 나타난다
                aliases:
                  - development
```

### 탭의 그룹 오버라이드하거나 해제하기(익스텐션별)

각 엔티티 콘텐츠 익스텐션(엔티티 페이지의 탭)은 코드에서 기본 `group`을 선언할 수 있다. 설치마다 `app-config.yaml`의 익스텐션 설정으로 이를 오버라이드하거나 해제할 수 있다.

```yaml
app:
  extensions:
    # ...
    # 엔티티 콘텐츠 익스텐션 인스턴스 ID 예시
    - entity-content:example/my-content:
        config:
          # 이 탭을 위에서 정의한 사용자 정의 그룹으로 옮긴다
          group: custom
          # 이 엔티티 콘텐츠 페이지에 아이콘을 표시한다. 단, `page:catalog/entity` 익스텐션에 `showNavItemIcons`가 켜져 있을 때만 표시된다
          icon: my-icon

    # 어떤 그룹에도 속하지 않게 하고 독립된 탭으로 표시한다
    - entity-content:example/another-content:
        config:
          group: false
```

### 엔티티 콘텐츠의 탭 아이콘

엔티티 콘텐츠 익스텐션은 `icon` 파라미터도 선언할 수 있다. 문자열로 주면 IconsApi에서 아이콘 ID를 찾는다. 아이콘이 렌더링되려면 다음 조건을 갖춰야 한다.

- 엔티티 페이지에 `showNavItemIcons: true`가 있어야 한다(위 설정 참고).
- 아이콘 ID가 앱에서 켠 아이콘 번들 안에 있어야 한다.

### 엔티티 컨텍스트 메뉴

`EntityContextMenuItemBlueprint`로 컨텍스트 메뉴 항목을 설정할 수 있다. 현재 항목은 [여기](https://github.com/backstage/backstage/blob/master/plugins/catalog/src/alpha/contextMenuItems.tsx#L54-L151)에 정의되어 있다.

새 컨텍스트 항목을 추가하려면 다음과 같이 하면 된다.

```tsx
import { EntityContextMenuItemBlueprint } from '@backstage/plugin-catalog-react';
const customEntityMenuItem = EntityContextMenuItemBlueprint.make({
  name: 'open-dialog',
  params: {
    icon: <ExampleIcon />,
    useProps() {
      const dialogApi = useApi(dialogApiRef);
      const { entity } = useEntity();
      return {
        title: 'Open Custom Dialog',
        disabled: false,
        // href: '/example-path'를 써도 된다
        onClick: async () => {
          dialogApi.open(({ dialog }) => (
            <AsyncEntityProvider entity={entity} loading={false}>
              <CustomDialog open onClose={() => dialog.close()} />
            </AsyncEntityProvider>
          ));
        },
      };
    },
  },
});
```
