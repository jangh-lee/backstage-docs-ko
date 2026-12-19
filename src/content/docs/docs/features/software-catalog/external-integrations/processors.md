---
title: 사용자 정의 프로세서
description: Backstage 소프트웨어 카탈로그용 사용자 정의 카탈로그 프로세서를 만드는 방법
---

프로세서는 카탈로그 처리 루프의 한가운데에 있다. 프로세서는 처리되지 않은 엔티티가 스티칭된 엔티티가 되기까지 그 엔티티를 갱신하고 마무리하는 역할을 맡는다. 그러는 동안 새 엔티티를 내보낼 수도 있으며, 이 엔티티는 엔티티 트리의 가지가 된다.

프로세서는 주로 엔티티에 어노테이션을 덧붙이거나 사용자 정의 `kind`의 엔티티를 검증하는 데 쓴다. 외부 시스템에서 엔티티를 수집해야 한다면 [엔티티 프로바이더](entity-providers.md)가 더 잘 맞는다.

프로세서의 주요 특징은 다음과 같다.

- 백엔드 코드에서 인스턴스를 만들어 카탈로그 빌더에 넘긴다. 보통 유형마다 인스턴스가 하나 있고, 이 인스턴스가 카탈로그의 모든 엔티티에 대해 반복해서 호출된다.
- 호출은 고정된 처리 루프가 이끈다. 모든 프로세서는 모든 엔티티에 대해 조건 없이 호출된다. 이 동작은 루프 주기를 조정하는 것 말고는 제어할 수 없고, 루프 주기도 모든 프로세서에 똑같이 적용된다.
- 엔티티를 직접 삭제할 수 없다. 프로세서가 어떤 자식 엔티티를 더 이상 내보내지 않으면 그 자식은 고아(orphan)로 표시된다.
- 입력은 처리되지 않은 엔티티이고, 출력은 그 엔티티에 대한 수정 사항과 자식 엔티티를 포함한 선택적 부가 데이터다.

## 프로세서와 처리 루프

카탈로그 백엔드는 주기적으로 모든 엔티티를 방문해 등록된 프로세서에 통과시키는 처리 루프를 실행한다. 각 엔티티는 방문할 때마다 `preProcessEntity`, `validateEntityKind`, `postProcessEntity`로 이어지는 프로세서 메서드 전체를 거친다. 프로세서가 특정 엔티티만 대상으로 삼게 하거나, 다른 프로세서와 별개로 실행 주기를 정할 수는 없다.

엔티티를 얼마나 자주 방문할지는 [`processingInterval`](../configuration.md#processing-interval) 설정으로 정하며, 기본값은 대략 100~150초마다다. 모든 프로세서가 이 같은 주기로 실행되며, 프로세서 하나에만 다른 주기를 줄 방법은 없다. 스케줄링을 제어해야 한다면 [엔티티 프로바이더](entity-providers.md)가 더 잘 맞는다.

엔티티가 수집, 처리, 스티칭을 거치는 과정은 [엔티티의 일생](../life-of-an-entity.md)에서 자세히 설명한다.

## 프로세서 만들기

Backstage CLI는 프로세서 클래스, 모듈 등록, 테스트를 갖춘 완전한 백엔드 모듈의 뼈대를 만들어 준다.

```sh
yarn new --select catalog-processor-module
```

CLI가 모듈 ID(예: `team-name`)를 묻는다. 그러면 `plugins` 폴더에 백엔드 모듈 패키지가 생성된다.

```text
plugins/catalog-backend-module-team-name-processor/
├── package.json
├── src/
│   ├── index.ts
│   ├── module.ts
│   └── processor/
│       ├── TeamNameProcessor.ts
│       └── TeamNameProcessor.test.ts
```

### 프로세서 클래스

생성된 클래스는 출발점으로 `preProcessEntity` 메서드를 둔 `CatalogProcessor`를 구현한다. 생성된 구조는 다음과 같다.

```ts title="plugins/catalog-backend-module-team-name-processor/src/processor/TeamNameProcessor.ts"
import { Config } from '@backstage/config';
import { Entity } from '@backstage/catalog-model';
import {
  CatalogProcessor,
  CatalogProcessorEmit,
} from '@backstage/plugin-catalog-node';
import { LocationSpec } from '@backstage/plugin-catalog-common';

export class TeamNameProcessor implements CatalogProcessor {
  static fromConfig(_config: Config): TeamNameProcessor {
    return new TeamNameProcessor();
  }

  getProcessorName(): string {
    return 'TeamNameProcessor';
  }

  async preProcessEntity(
    entity: Entity,
    _location: LocationSpec,
    _emit: CatalogProcessorEmit,
    _originLocation: LocationSpec,
  ): Promise<Entity> {
    // 여기에 데이터 보강 로직을 넣는다
    return entity;
  }
}
```

### 모듈 등록

생성된 `module.ts`는 프로세서를 카탈로그에 연결한다.

```ts title="plugins/catalog-backend-module-team-name-processor/src/module.ts"
import {
  coreServices,
  createBackendModule,
} from '@backstage/backend-plugin-api';
import { catalogProcessingExtensionPoint } from '@backstage/plugin-catalog-node';
import { TeamNameProcessor } from './processor/TeamNameProcessor';

export const catalogModuleTeamName = createBackendModule({
  pluginId: 'catalog',
  moduleId: 'team-name-processor',
  register({ registerInit }) {
    registerInit({
      deps: {
        config: coreServices.rootConfig,
        catalog: catalogProcessingExtensionPoint,
      },
      async init({ catalog, config }) {
        catalog.addProcessor(TeamNameProcessor.fromConfig(config));
      },
    });
  },
});
```

CLI 템플릿은 백엔드에 모듈을 등록하는 부분까지 포함해 이 모두를 생성한다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

backend.add(import('@backstage/plugin-catalog-backend'));
/* highlight-add-next-line */
backend.add(import('./plugins/catalog-backend-module-team-name-processor'));

backend.start();
```

## 프로세서 메서드

`CatalogProcessor` 인터페이스에는 선택적 메서드가 여러 개 있다. 메서드마다 처리 파이프라인의 다른 단계에서 호출된다. 가장 자주 쓰는 것은 `preProcessEntity`와 `validateEntityKind`다.

### `preProcessEntity`

엔티티가 내보내진 뒤, 검증되기 전에 호출된다. 엔티티에 데이터를 덧붙이는 데 쓴다. 예를 들어 어노테이션을 추가하거나 빠진 필드를 채운다. 이 시점에는 엔티티가 아직 완전하지 않을 수 있다.

```ts
async preProcessEntity(
  entity: Entity,
  location: LocationSpec,
  emit: CatalogProcessorEmit,
  originLocation: LocationSpec,
  cache: CatalogProcessorCache,
): Promise<Entity>;
```

가장 많이 구현하는 메서드다. `location` 파라미터로 엔티티의 소스 URL에서 어노테이션을 끌어내거나, 엔티티에 이미 있는 정보로 빠진 필드를 채울 수 있다.

:::caution
프로세서는 처리 주기마다 모든 엔티티에 대해 실행된다. 프로세서에서 외부 API를 호출하지 않는다. 응답이 느리면 처리 루프 전체가 늦어진다. 외부 시스템에서 데이터를 가져와야 한다면 대신 [엔티티 프로바이더](entity-providers.md)를 쓴다. 엔티티 프로바이더에서는 일정을 직접 정하고 오류를 따로 처리할 수 있다.
:::

`preProcessEntity`에서 잘 통하는 패턴은 다음과 같다.

- 엔티티 `kind`로 일찍 걸러서 프로세서가 해당하지 않는 엔티티를 건너뛰게 한다.
- 덮어쓰기 전에 어노테이션이나 필드에 이미 값이 있는지 확인한다. 그러면 사용자가 자기 `catalog-info.yaml`에서 프로세서의 기본값을 재정의할 수 있다.
- 프로세서가 덧붙일 것이 없으면 엔티티를 그대로 반환한다.

다음은 엔티티 이름에서 팀 영역을 뽑아 `company.com/team-area` 레이블을 추가하는 예다. 조직에서 `payments-checkout-service`나 `platform-auth-api` 같은 명명 규칙을 쓴다면, 이 프로세서는 첫 번째 부분을 팀 영역으로 뽑아낸다.

```ts
import { Entity } from '@backstage/catalog-model';
import { CatalogProcessor } from '@backstage/plugin-catalog-node';
import { LocationSpec } from '@backstage/plugin-catalog-common';

const TEAM_AREA_LABEL = 'company.com/team-area';

export class TeamAreaProcessor implements CatalogProcessor {
  getProcessorName(): string {
    return 'TeamAreaProcessor';
  }

  async preProcessEntity(
    entity: Entity,
    _location: LocationSpec,
  ): Promise<Entity> {
    if (entity.kind !== 'Component') {
      return entity;
    }

    if (entity.metadata.labels?.[TEAM_AREA_LABEL]) {
      return entity;
    }

    const parts = entity.metadata.name.split('-');
    if (parts.length < 2) {
      return entity;
    }

    const teamArea = parts[0];

    return {
      ...entity,
      metadata: {
        ...entity.metadata,
        labels: {
          ...entity.metadata.labels,
          [TEAM_AREA_LABEL]: teamArea,
        },
      },
    };
  }
}
```

### `validateEntityKind`

전처리와 기본 검증이 끝난 뒤 호출된다. 직접 정의한 사용자 정의 `kind`의 엔티티를 검증하는 데 쓴다. 엔티티가 알려진 `kind`이고 유효하면 `true`를, 이 프로세서가 인식하지 못하는 `kind`이면 `false`를 반환한다. `kind`는 인식하지만 엔티티가 유효하지 않으면 오류를 던진다.

```ts
async validateEntityKind(entity: Entity): Promise<boolean>;
```

예를 들어 `spec.type: 'website'`인 모든 `Component` 엔티티에 링크가 하나 이상 있도록 강제할 수 있다.

```ts
async validateEntityKind(entity: Entity): Promise<boolean> {
  if (entity.kind !== 'Component') {
    return false;
  }

  if (
    entity.spec?.type === 'website' &&
    (!entity.metadata.links || entity.metadata.links.length === 0)
  ) {
    throw new Error(
      'Component entities with type "website" must include at least one link',
    );
  }

  return true;
}
```

### `postProcessEntity`

엔티티가 검증을 통과한 뒤 호출된다. 검증된 엔티티를 바탕으로 관계를 내보내거나, 메타데이터를 덧붙이거나, 자식 엔티티를 만드는 데 쓴다.

```ts
async postProcessEntity(
  entity: Entity,
  location: LocationSpec,
  emit: CatalogProcessorEmit,
  cache: CatalogProcessorCache,
): Promise<Entity>;
```

### `getProcessorName`

프로세서의 고유 식별자를 반환한다. 유일한 필수 메서드다.

```ts
getProcessorName(): string;
```

### `getPriority`

프로세서의 실행 순서를 정하는 숫자를 반환한다. 기본 우선순위는 20이다. 값이 낮을수록 먼저 실행된다. 프로세서가 다른 프로세서의 수정 사항에 의존하거나, 다른 프로세서가 내 프로세서에 의존할 때 쓴다.

코드를 바꾸지 않고 설정으로 프로세서의 우선순위를 재정의할 수도 있다. 자세한 내용은 [프로세서 설정](../configuration.md#processor-configuration) 문서를 참고한다.

```ts
getPriority?(): number;
```

### `readLocation`

로케이션의 내용을 읽고 그 안의 엔티티를 내보낸다. 이 프로세서가 로케이션을 처리했으면 `true`를, 다른 프로세서에 넘기려면 `false`를 반환한다.

```ts
async readLocation(
  location: LocationSpec,
  optional: boolean,
  emit: CatalogProcessorEmit,
  parser: CatalogProcessorParser,
  cache: CatalogProcessorCache,
): Promise<boolean>;
```

:::note
대부분의 외부 통합에는 `readLocation`보다 [엔티티 프로바이더](entity-providers.md)가 더 나은 선택이다. 엔티티 프로바이더를 쓰면 스케줄링, 델타 갱신, 오류 처리를 모두 직접 제어할 수 있다. `readLocation` 메서드는 주로 카탈로그의 내장 프로세서가 쓴다.
:::

## 처리 결과 캐싱

프로세서가 꼭 외부 시스템을 호출해야 하고 [엔티티 프로바이더](entity-providers.md)를 쓸 수 없다면, 프로세서 캐시로 반복 호출을 피한다. 많은 외부 시스템이 속도 제한(rate limit)에 포함되지 않고 변경 여부를 확인할 수 있는 ETag를 지원한다. `CatalogProcessorCache`는 주기 사이에 이 값을 저장할 곳을 제공한다.

다음 예는 프로세서에 ETag 기반 캐싱을 추가하는 방법을 보여 준다.

```ts
import { Entity } from '@backstage/catalog-model';
import {
  CatalogProcessor,
  CatalogProcessorCache,
  CatalogProcessorEmit,
} from '@backstage/plugin-catalog-node';
import { LocationSpec } from '@backstage/plugin-catalog-common';

const CACHE_KEY = 'v1';

type CacheItem = {
  etag: string;
  team: string;
};

export class TeamAnnotationProcessor implements CatalogProcessor {
  getProcessorName() {
    return 'TeamAnnotationProcessor';
  }

  async preProcessEntity(
    entity: Entity,
    location: LocationSpec,
    _emit: CatalogProcessorEmit,
    _originLocation: LocationSpec,
    cache: CatalogProcessorCache,
  ): Promise<Entity> {
    if (entity.kind !== 'Component' || location.type !== 'url') {
      return entity;
    }

    const cacheItem = await cache.get<CacheItem>(CACHE_KEY);

    try {
      const response = await fetch('https://teams.example.com/api/lookup', {
        headers: cacheItem?.etag ? { 'If-None-Match': cacheItem.etag } : {},
      });

      if (response.status === 304 && cacheItem) {
        return this.applyTeam(entity, cacheItem.team);
      }

      const etag = response.headers.get('etag');
      const { team } = await response.json();

      if (etag && team) {
        await cache.set<CacheItem>(CACHE_KEY, { etag, team });
      }

      return team ? this.applyTeam(entity, team) : entity;
    } catch {
      if (cacheItem) {
        return this.applyTeam(entity, cacheItem.team);
      }
      return entity;
    }
  }

  private applyTeam(entity: Entity, team: string): Entity {
    return {
      ...entity,
      metadata: {
        ...entity.metadata,
        annotations: {
          ...entity.metadata.annotations,
          'company.com/team': team,
        },
      },
    };
  }
}
```

프로세서 구현이나 `CacheItem` 타입을 바꾸면 `CACHE_KEY` 버전을 올린다. 그래야 코드를 바꾼 뒤에 프로세서가 오래된 캐시 데이터를 쓰지 않는다.

## 다른 메타데이터 파일 형식 지원

`catalog-info.yaml`이 아닌 형식의 메타데이터 파일이 이미 있다면, 이를 그때그때 `Entity` 형식으로 바꾸는 사용자 정의 파서를 구현할 수 있다. 이 파서는 `GithubEntityProvider` 같은 내장 프로바이더와 연동되므로 이런 파일용 프로바이더를 따로 둘 필요가 없다.

먼저 파서를 담을 백엔드 모듈의 뼈대를 만든다.

```sh
yarn new --select backend-plugin-module --option pluginId=catalog
```

그러면 모듈의 기본 코드가 생긴다. 그다음 파서 자체를 구현하고 `catalogModelExtensionPoint`로 등록해야 한다.

기존 형식이 다음과 같다고 하자.

```yaml
id: my-service
type: service
author: user@backstage.com
```

이를 유효한 `Entity`로 바꾸는 파서가 필요하다.

```ts title="plugins/catalog-backend-module-custom-parser/src/customEntityDataParser.ts"
import {
  CatalogProcessorParser,
  processingResult,
  LocationSpec,
} from '@backstage/plugin-catalog-node';
import yaml from 'yaml';
import {
  Entity,
  stringifyLocationRef,
  ANNOTATION_ORIGIN_LOCATION,
  ANNOTATION_LOCATION,
} from '@backstage/catalog-model';

const makeEntityFromCustomFormat = (
  component: { id: string; type: string; author: string },
  location: LocationSpec,
): Entity => {
  return {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Component',
    metadata: {
      name: component.id,
      namespace: 'default',
      annotations: {
        [ANNOTATION_LOCATION]: `${location.type}:${location.target}`,
        [ANNOTATION_ORIGIN_LOCATION]: `${location.type}:${location.target}`,
      },
    },
    spec: {
      type: component.type,
      owner: component.author,
      lifecycle: 'experimental',
    },
  };
};

export const customEntityDataParser: CatalogProcessorParser = async function* ({
  data,
  location,
}) {
  let documents: yaml.Document.Parsed[];
  try {
    documents = yaml.parseAllDocuments(data.toString('utf8')).filter(d => d);
  } catch (e) {
    const loc = stringifyLocationRef(location);
    yield processingResult.generalError(
      location,
      `Failed to parse YAML at ${loc}, ${e}`,
    );
    return;
  }

  for (const document of documents) {
    if (document.errors?.length) {
      const loc = stringifyLocationRef(location);
      yield processingResult.generalError(
        location,
        `YAML error at ${loc}, ${document.errors[0]}`,
      );
    } else {
      const json = document.toJSON();
      if (json && typeof json === 'object') {
        if (json.apiVersion) {
          yield processingResult.entity(location, json as Entity);
        } else {
          yield processingResult.entity(
            location,
            makeEntityFromCustomFormat(json, location),
          );
        }
      } else if (json !== null) {
        yield processingResult.generalError(
          location,
          `Expected object at root, got ${typeof json}`,
        );
      }
    }
  }
};
```

`catalogModelExtensionPoint`를 쓰는 백엔드 모듈로 파서를 등록한다.

```ts title="plugins/catalog-backend-module-custom-parser/src/module.ts"
import { createBackendModule } from '@backstage/backend-plugin-api';
import { catalogModelExtensionPoint } from '@backstage/plugin-catalog-node/alpha';
import { customEntityDataParser } from './customEntityDataParser';

export const catalogModuleCustomDataParser = createBackendModule({
  pluginId: 'catalog',
  moduleId: 'custom-data-parser',
  register({ registerInit }) {
    registerInit({
      deps: {
        catalogModel: catalogModelExtensionPoint,
      },
      async init({ catalogModel }) {
        catalogModel.setEntityDataParser(customEntityDataParser);
      },
    });
  },
});
```

템플릿은 백엔드에 모듈을 등록하는 일도 대신 해 준다.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend'));
/* highlight-add-next-line */
backend.add(
  import('@internal/backstage-plugin-catalog-backend-module-custom-parser'),
);
```
