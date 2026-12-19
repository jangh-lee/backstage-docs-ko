---
title: 카탈로그 모델 레이어
description: 카탈로그 모델 레이어로 카탈로그 엔티티의 kind, 관계, 메타데이터를 선언하고 확장한다
sidebar:
  label: 카탈로그 모델 레이어(알파)
---

:::caution[알파 기능]

카탈로그 모델 레이어는 **알파** 기능이다. 이 페이지의 API는 각 패키지의 `/alpha` 진입점에서 오며, 릴리스 사이에 호환되지 않게 바뀔 수 있다. 모델 소스를 하나도 등록하지 않으면 카탈로그는 지금까지와 똑같이 동작한다.

:::

_카탈로그 모델 레이어_ 는 카탈로그 모델의 일부를 선언적으로 기술한 것이다. 새 `kind`를 검증하고 관계를 내보내는 사용자 정의 프로세서를 작성하는 대신, JSON Schema로 `kind`를 기술하고 관계를 만들어 내는 필드를 나열한다. 그러면 카탈로그가 이 기술을 바탕으로 엔티티를 검증하고 관계를 내보낸다.

레이어는 다음을 제공할 수 있다.

- 엔티티 `kind`. 여러 버전과 `spec.type`별 변형 포함
- `ownedBy`와 `ownerOf` 같은 관계 쌍
- 잘 알려진 어노테이션, 레이블, 태그

카탈로그는 등록된 모든 레이어를 하나의 모델로 컴파일하고, 이 모델을 검증, 관계 생성, AI 에이전트에 제공하는 모델 설명에 쓴다.

## 모델 레이어를 쓰는 경우

다음과 같은 경우 모델 레이어를 쓴다.

- 프로세서를 작성하지 않고 스키마가 있는 새 엔티티 `kind`를 추가할 때
- 기존 `kind`에 자체 스키마가 있는 새 `spec.type` 변형을 추가할 때
- 내장 `kind`의 스키마나 관계 필드를 바꿀 때
- 내장 `kind`와 직접 만든 `kind` 사이의 관계가 유효하다고 선언해 카탈로그가 역관계를 내보내게 할 때
- 조직에서 쓰는 어노테이션, 레이블, 태그를 기계가 읽을 수 있는 방식으로 문서화할 때

프로세서로 카탈로그를 확장하는 배경 지식은 [모델 확장하기](extending-the-model.md)를 참고한다.

## 동작 방식

이 기능은 다음 요소로 이루어진다.

| 요소                         | 패키지                                 | 용도                                                                |
| ---------------------------- | -------------------------------------- | ------------------------------------------------------------------- |
| `createCatalogModelLayer`    | `@backstage/catalog-model/alpha`       | 빌더로 레이어를 만든다                                              |
| `defaultCatalogEntityModel`  | `@backstage/catalog-model/alpha`       | 모든 내장 `kind`, 관계, 어노테이션을 담은 레이어                     |
| `CatalogModelSources`        | `@backstage/catalog-model/alpha`       | 레이어에서 모델 소스를 만드는 헬퍼                                  |
| `catalogModelExtensionPoint` | `@backstage/plugin-catalog-node/alpha` | 백엔드 모듈이 카탈로그에 모델 소스를 추가할 수 있게 한다            |
| `provideStaticCatalogModel`  | `@backstage/plugin-catalog-node/alpha` | 정적 레이어를 등록하는 기성 백엔드 모듈                             |

카탈로그 백엔드는 시작할 때 등록된 모든 모델 소스를 읽고 그 레이어를 하나의 모델로 컴파일한다. 모델 소스가 하나라도 등록되면 처리 방식이 다음과 같이 바뀐다.

- 모델 기반 프로세서가 내장 `kind` 프로세서(`BuiltinKindsEntityProcessor`)를 대체한다.
- 카탈로그는 각 엔티티를 `kind`, `apiVersion`, `spec.type`이 일치하는 `kind`의 JSON Schema로 검증한다.
- 카탈로그는 `kind`에 선언된 관계 필드에서 관계를 생성한다. 역관계는 관계 쌍이 원본 `kind`, 대상 `kind`, 관계 유형을 선언한 경우에만 내보낸다.
- 설치된 다른 프로세서는 모델 기반 프로세서와 함께 계속 실행된다. 이 프로세서는 모델이 선언하지 않은 `kind`를 여전히 처리하며, 모델이 선언한 `kind`도 검증하고 관계를 내보낼 수 있다. 예를 들어 스캐폴더(Scaffolder)의 엔티티 프로세서는 계속 `Template` 엔티티를 처리한다. 모델을 사용자 정의해도 이런 프로세서의 동작은 오버라이드되지 않는다.

`provideStaticCatalogModel`과 `CatalogModelSources.static`은 항상 기본 모델을 추가하므로, 이 둘을 쓸 때는 그 위에 얹을 레이어만 제공하면 된다. 이 헬퍼를 쓰지 않는 모델 소스를 작성한다면 그 소스에 `defaultCatalogEntityModel`을 직접 포함하거나, 이를 포함하는 다른 소스를 등록해야 한다. 그렇지 않으면 카탈로그가 더 이상 내장 `kind`를 인식하지 못한다.

:::note

모델 소스를 하나라도 등록하면, 설치한 플러그인 모듈이 추가한 소스라도, 내장 `kind`가 모델 기반 처리로 바뀐다. 카탈로그가 사용자 정의 `kind`로 향하는 역관계를 내보내는 데 의존한다면 [사용자 정의 kind로의 관계](#relations-to-custom-kinds)를 참고한다.

:::

<a id="enabling-model-layers"></a>

## 모델 레이어 켜기

이 기능을 쓰려면 백엔드에 `provideStaticCatalogModel`을 추가한다. 인자 없이 쓰면 기본 모델만 등록한다.

```ts title="packages/backend/src/index.ts"
import { provideStaticCatalogModel } from '@backstage/plugin-catalog-node/alpha';

backend.add(provideStaticCatalogModel());
```

레이어를 더 포함하려면 `layers` 옵션에 넘긴다.

```ts title="packages/backend/src/index.ts"
import { provideStaticCatalogModel } from '@backstage/plugin-catalog-node/alpha';
import { scaffolderCatalogModelLayer } from '@backstage/plugin-scaffolder-common/alpha';

backend.add(
  provideStaticCatalogModel({
    layers: [scaffolderCatalogModelLayer],
  }),
);
```

백엔드가 시작되면 카탈로그는 불러온 레이어마다 로그를 남긴다. 예: `Loaded catalog model layer: scaffolder.backstage.io/kind-template`.

## 레이어 만들기

레이어는 `createCatalogModelLayer`로 만든다. 레이어마다 변하지 않는 고유한 `layerId`가 필요하다. 직접 관리하는 도메인 이름을 접두사로 붙인다. `backstage.io` 도메인은 Backstage 프로젝트용으로 예약되어 있다.

### 새 kind 추가하기

이 예시는 `apiVersion`이 `example.com/v1alpha1`인 `Widget` `kind`를 선언한다.

```ts
import { createCatalogModelLayer } from '@backstage/catalog-model/alpha';

export const widgetModelLayer = createCatalogModelLayer({
  layerId: 'example.com/kind-widget',
  builder: model => {
    model.addKind({
      group: 'example.com',
      names: {
        kind: 'Widget',
        singular: 'widget',
        plural: 'widgets',
      },
      description: 'A widget that is produced by the factory.',
      versions: [
        {
          name: 'v1alpha1',
          relationFields: [
            {
              selector: { path: 'spec.owner' },
              relation: 'ownedBy',
              defaultKind: 'Group',
              defaultNamespace: 'inherit',
              allowedKinds: ['Group', 'User'],
            },
          ],
          schema: {
            jsonSchema: {
              type: 'object',
              required: ['spec'],
              properties: {
                spec: {
                  type: 'object',
                  required: ['owner', 'size'],
                  properties: {
                    owner: { type: 'string', minLength: 1 },
                    size: { type: 'number' },
                  },
                },
              },
            },
          },
        },
      ],
    });

    // 기본 소유권 쌍은 Widget을 다루지 않으므로, 소유자가
    // 역관계 ownerOf를 받도록 관계 쌍을 선언한다.
    model.addRelationPair({
      fromKind: 'Widget',
      toKind: ['Group', 'User'],
      description: 'A widget is owned by a group or user.',
      forward: { type: 'ownedBy', title: 'owned by' },
      reverse: { type: 'ownerOf', title: 'owner of' },
    });
  },
});
```

이 예시에서는 다음과 같다.

- `kind`의 `group`과 버전의 `name`이 합쳐져 `apiVersion`이 된다. `['v1alpha1', 'v1beta1']`처럼 이름 배열을 넘기면 같은 정의를 여러 버전에 적용할 수 있다.
- JSON Schema는 `apiVersion`, `kind`, `metadata`를 _제외한_ 엔티티를 기술한다. 이 세 필드의 스키마는 카탈로그가 생성하지만, 값은 여전히 엔티티마다 적어야 한다.
- `kind` 스키마에는 다음 제약이 있으며, 스키마가 이를 어기면 백엔드가 시작할 때 실패한다.
  - 루트 `type`은 `object`이거나 생략해야 한다.
  - 루트에는 `properties` 객체가 있어야 하고, 그 안에 `apiVersion`, `kind`, `metadata`를 선언하면 안 된다.
  - 루트와 루트 `properties` 바로 아래의 각 스키마에는 `allOf`, `anyOf`, `oneOf`, `if`, `then`, `else`, `not`, `$ref`를 쓰면 안 된다.
- 각 관계 필드는 엔티티의 `selector.path`에서 엔티티 참조 하나나 그 목록을 읽어 지정한 `relation`을 내보낸다. 축약형 참조를 채우려면 `defaultKind`와 `defaultNamespace`를 쓴다.
- `allowedKinds`는 어떤 대상 `kind`가 관계를 만들지 제한한다. 참조를 검증하거나 엔티티를 거부하지는 않는다. 참조가 목록에 없는 `kind`를 가리키면 카탈로그는 아무 말 없이 그 관계를 건너뛴다.
- `addRelationPair` 호출은 카탈로그가 소유자에 역관계 `ownerOf`를 내보내게 한다. 이 호출이 없으면 카탈로그는 `ownedBy`만 내보낸다. [사용자 정의 kind로의 관계](#relations-to-custom-kinds)를 참고한다.

이 `kind`의 엔티티는 다음과 같다.

```yaml
apiVersion: example.com/v1alpha1
kind: Widget
metadata:
  name: blue-widget
spec:
  owner: team-a
  size: 3
```

레이어를 등록해도 카탈로그의 수집(ingestion) 규칙은 바뀌지 않는다. 기본적으로 등록된 로케이션에서 읽은 엔티티는 `Component`, `API`, `Location` `kind`만 가질 수 있으므로 카탈로그는 이 `Widget`을 거부한다. `catalog.rules`에서 새 `kind`를 허용한다.

```yaml title="app-config.yaml"
catalog:
  rules:
    - allow: [Component, API, Location, Widget]
```

`catalog.rules` 목록을 명시하면 기본값을 대체하므로, 계속 허용할 모든 `kind`를 포함한다. 자세한 내용은 [카탈로그 규칙](configuration.md#catalog-rules)을 참고한다.

### spec type별 변형

어떤 `kind`에는 `spec.type`에 따라 달라지는 필드가 있다. `specType`마다 버전 항목을 하나씩 선언하면 변형마다 자체 스키마와 관계 필드를 줄 수 있다. `specType`이 없는 버전 항목은 type이 없는 엔티티나, 다른 어떤 항목도 선언하지 않은 type의 엔티티에 적용된다.

내장 `AiResource` `kind`는 이 방식으로 `skill` 리소스와 `rule` 리소스에 서로 다른 필수 필드를 준다.

```ts
model.addKind({
  group: 'backstage.io',
  names: { kind: 'AiResource', singular: 'airesource', plural: 'airesources' },
  description: 'Contextual information consumed by AI coding tools.',
  versions: [
    { name: 'v1alpha1', schema: { jsonSchema: defaultSchema } },
    {
      name: 'v1alpha1',
      specType: 'skill',
      schema: { jsonSchema: skillSchema },
    },
    { name: 'v1alpha1', specType: 'rule', schema: { jsonSchema: ruleSchema } },
  ],
});
```

### 기존 kind에 변형 추가하기

다른 레이어가 선언한 `kind`에 새 버전이나 `spec.type` 변형을 추가하려면 `addKindVersion`을 쓴다. 내장 `API` `kind`에 `mcp-server` API 유형을 추가하는 방식이 이렇다.

```ts
export const mcpServerApiEntityModel = createCatalogModelLayer({
  layerId: 'catalog.backstage.io/kind-api-mcp-server',
  builder: model => {
    model.addKindVersion({
      kind: 'API',
      versions: [
        {
          name: ['v1alpha1', 'v1beta1'],
          specType: 'mcp-server',
          description: 'An MCP server exposed as an API entity.',
          relationFields: [
            /* ... */
          ],
          schema: { jsonSchema: mcpServerSchema },
        },
      ],
    });
  },
});
```

### 메타데이터 추가하기

레이어는 조직에서 쓰는 어노테이션, 레이블, 태그를 선언할 수 있다. 어노테이션과 레이블에는 값에 대한 JSON Schema도 둘 수 있다.

```ts
createCatalogModelLayer({
  layerId: 'example.com/metadata',
  builder: model => {
    model.addAnnotation({
      name: 'example.com/cost-center',
      title: 'Cost center',
      description: 'The cost center that pays for this entity.',
      schema: { jsonSchema: { type: 'string', pattern: '^[0-9]{4}$' } },
    });
    model.addLabel({
      name: 'example.com/tier',
      description: 'The service tier, from 1 (most critical) to 3.',
    });
    model.addTag({
      name: 'pci',
      description: 'The entity handles payment card data.',
    });
  },
});
```

### 레이어 조합하기

레이어는 `import`로 다른 레이어를 포함할 수 있다. 기본 모델이 이렇게 동작한다. 기본 모델은 내장 `kind`마다 레이어를 하나씩 가져온다.

`import`는 가져온 레이어의 선언을 가져오는 레이어에 복사한다. 가져온 레이어의 `layerId`는 남지 않으므로 카탈로그가 중복을 제거할 수 없다. 각 레이어는 한 번만 가져오고, 등록된 다른 레이어가 가져온 레이어를 따로 등록하지 않는다. 그렇지 않으면 그 `kind`가 두 번 선언되어 백엔드가 시작할 때 실패한다. `layerId`에 따른 중복 제거는 직접 등록한 레이어에만 적용된다. 같은 레이어를 두 번 등록하는 것은 안전하다.

```ts
export const myOrganizationModel = createCatalogModelLayer({
  layerId: 'example.com/organization-model',
  builder: model => {
    model.import(widgetModelLayer);
    model.import(metadataLayer);
  },
});
```

## 기존 kind 사용자 정의

빌더로 내장 `kind`를 포함한 모델의 일부를 갱신하거나 제거할 수도 있다. 컴파일할 때는 모든 선언이 갱신이나 제거보다 먼저 적용되므로, 등록 순서와 관계없이 레이어가 다른 레이어에서 선언한 `kind`를 갱신할 수 있다.

| 메서드                                         | 용도                                                   |
| ---------------------------------------------- | ------------------------------------------------------ |
| `updateKind`                                   | `kind`의 설명, 이름, 버전 스키마를 바꾼다              |
| `removeKind`                                   | 모델에서 `kind`를 제거한다                             |
| `updateRelationPair`                           | 관계 쌍의 제목이나 설명을 바꾼다                       |
| `updateAnnotation`, `updateLabel`, `updateTag` | 메타데이터의 설명, 제목, 스키마를 바꾼다               |
| `removeAnnotation`, `removeLabel`, `removeTag` | 모델에서 메타데이터를 제거한다                         |

`updateKind`는 넘긴 스키마를 기존 스키마에 깊은 병합(deep merge)한다. 객체는 키별로 병합되지만 `required` 같은 배열은 상속된 배열을 대체한다. 예를 들어 `v1alpha1` 버전의 모든 `Component`에 `spec.system`을 필수로 하려면 이미 필수인 필드도 다시 적는다.

```ts
createCatalogModelLayer({
  layerId: 'example.com/strict-components',
  builder: model => {
    model.updateKind({
      names: { kind: 'Component' },
      versions: [
        {
          name: 'v1alpha1',
          schema: {
            jsonSchema: {
              properties: {
                spec: {
                  // 배열은 상속된 값을 대체하므로 필수 필드를 모두 나열한다
                  required: ['type', 'lifecycle', 'owner', 'system'],
                  properties: {
                    system: { type: 'string', minLength: 1 },
                  },
                },
              },
            },
          },
        },
      ],
    });
  },
});
```

같은 `kind`를 두 번 선언하거나, 같은 버전과 spec type을 두 번 선언하거나, 존재하지 않는 `kind`를 갱신하는 등 레이어가 잘못된 변경을 하면 시작할 때 오류와 함께 컴파일이 실패한다.

<a id="relations-to-custom-kinds"></a>

## 사용자 정의 kind로의 관계

모델은 관계 쌍이 원본 `kind`, 대상 `kind`, 관계 유형을 다룰 때만 역관계를 내보낸다. 기본 모델은 내장 `kind` 사이의 관계는 다루지만 직접 만든 `kind`는 다루지 않는다. 예를 들어 `Component`에 `spec.dependsOn: ['technology:react']`가 있어도, 관계 쌍을 선언하기 전까지 카탈로그는 `Technology` 엔티티에 역관계 `dependencyOf`를 내보내지 않는다.

```ts
createCatalogModelLayer({
  layerId: 'example.com/technology-relations',
  builder: model => {
    model.addRelationPair({
      fromKind: ['Component', 'Resource'],
      toKind: 'Technology',
      description: 'A component or resource depends on a technology.',
      forward: { type: 'dependsOn', title: 'depends on' },
      reverse: { type: 'dependencyOf', title: 'dependency of' },
    });
  },
});
```

관계 쌍은 관계 필드의 `allowedKinds`를 오버라이드하지 않는다. 이 경우는 [모델 확장하기](extending-the-model.md#relations-to-custom-kinds-with-catalog-model-layers) 페이지에서 더 자세히 다룬다.

## 사용자 정의 모델 소스 작성하기

`provideStaticCatalogModel`로 충분하지 않다면 익스텐션 포인트를 쓰는 백엔드 모듈을 직접 작성한다.

```ts
import { createBackendModule } from '@backstage/backend-plugin-api';
import { CatalogModelSources } from '@backstage/catalog-model/alpha';
import { catalogModelExtensionPoint } from '@backstage/plugin-catalog-node/alpha';
import { widgetModelLayer } from './widgetModelLayer';

export const catalogModuleWidgetModel = createBackendModule({
  pluginId: 'catalog',
  moduleId: 'widget-model',
  register(reg) {
    reg.registerInit({
      deps: { model: catalogModelExtensionPoint },
      async init({ model }) {
        model.addModelSource(CatalogModelSources.static([widgetModelLayer]));
      },
    });
  },
});
```

`kind`를 제공하는 플러그인은 이 패턴을 쓰는 것이 좋다. 그러면 도입 조직이 `backend.add(...)` 호출 한 번으로 지원을 설치할 수 있다. 여러 모듈이 각자 모델 소스를 추가할 수 있으며, 카탈로그가 이를 합친다.

모델 소스는 비동기 제너레이터를 반환하는 `read` 메서드가 있는 객체다. 제너레이터가 내보내는 각 값은 `{ layer }` 항목으로 이루어진 `data` 배열을 가진 객체다. 예: `{ data: [{ layer: widgetModelLayer }] }`. 카탈로그는 시작할 때 각 소스에서 첫 번째 값만 읽는다. `CatalogModelSources.static`은 이 형태의 소스를 대신 만들어 준다.

## 모델 레이어를 쓰는 곳

Backstage에서 다음 부분이 모델 레이어를 쓴다.

- **내장 kind.** `@backstage/catalog-model/alpha`의 `defaultCatalogEntityModel`은 `Component`, `API`, `Resource`, `System`, `Domain`, `Group`, `User`, `Location`을 잘 알려진 관계, 어노테이션과 함께 선언한다.
- **AI 리소스.** [`@backstage/plugin-catalog-backend-module-ai-model`](https://github.com/backstage/backstage/tree/master/plugins/catalog-backend-module-ai-model) 모듈은 `skill`, `rule`, `plugin`, `marketplace` spec type이 있는 `AiResource` `kind`를 추가한다. 또 `API` `kind`에 `mcp-server` 유형을 추가한다. 다음과 같이 설치한다.

  ```ts title="packages/backend/src/index.ts"
  backend.add(import('@backstage/plugin-catalog-backend-module-ai-model'));
  ```

- **소프트웨어 템플릿.** `@backstage/plugin-scaffolder-common/alpha`의 `scaffolderCatalogModelLayer`는 `Template` `kind`를 선언한다. 자동으로 등록되지 않으므로 [모델 레이어 켜기](#enabling-model-layers)에 나온 대로 `provideStaticCatalogModel`로 추가한다.
- **카탈로그 모델 설명 액션.** 카탈로그 백엔드는 액션 레지스트리에 `get-catalog-model-description` 액션을 등록한다. 이 액션은 컴파일된 모델에 있는 모든 `kind`, 관계, 어노테이션, 레이블, 태그를 Markdown으로 설명해 반환한다. Model Context Protocol(MCP) 액션 백엔드로 연결된 AI 에이전트는 이 액션을 호출해 카탈로그의 형태를 파악할 수 있다. 모델 소스가 없으면 기본 모델을 설명한다.

## 제약 사항

이 기능은 알파 단계이며 다음 제약이 있다.

- API는 릴리스 사이에 바뀔 수 있다. Backstage 버전을 고정하고, 업그레이드할 때 `@backstage/catalog-model`과 `@backstage/plugin-catalog-node`의 변경 로그를 확인한다.
- 카탈로그는 시작할 때 모델 소스를 한 번만 읽는다. 변경 사항을 반영하려면 백엔드를 다시 시작한다.
- 프론트엔드는 컴파일된 모델을 쓰지 않는다. 예를 들어 엔티티 페이지와 카탈로그 표는 여기서 `kind` 설명이나 관계 제목을 읽지 않는다.
- [모델 확장하기](extending-the-model.md#adding-a-new-kind)에 설명된 것처럼, 모델이 선언하지 않은 `kind`를 검증하려면 여전히 사용자 정의 프로세서가 필요하다.
