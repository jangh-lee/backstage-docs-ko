---
title: 사용자 정의 엔티티 프로바이더
description: Backstage 소프트웨어 카탈로그용 사용자 정의 엔티티 프로바이더를 만드는 방법
---

엔티티 프로바이더는 카탈로그의 가장 바깥쪽에 있다. 엔티티 프로바이더는 처리 트리의 루트가 되는 엔티티의 원래 출처다. 동적 로케이션 저장소 API와 `app-config.yaml`에 지정하는 정적 로케이션이 내장 프로바이더의 두 가지 예다.

엔티티 프로바이더의 주요 특징은 다음과 같다.

- 백엔드 코드에서 인스턴스를 만들어 카탈로그 빌더에 넘긴다. 원격 시스템 하나마다 프로바이더 인스턴스를 하나 두는 경우가 많다.
- 직접 실행을 책임져야 할 수도 있다. 어떤 프로바이더는 주기적으로 실행해야 하고, 어떤 프로바이더는 웹훅이나 pub/sub 이벤트에 반응한다.
- 실행 시점이 처리 루프와 분리되어 있다. 어떤 프로바이더는 30초마다 실행되고, 다른 프로바이더는 웹훅 호출이 들어올 때마다 실행될 수 있다.
- 자기 엔티티 집합을 세밀하게 갱신할 수 있다. 전체 집합을 교체하거나 개별 추가·삭제를 보낼 수 있다.
- 출력은 처리되지 않은 엔티티 집합이다. 이 엔티티는 처리 루프를 거친 뒤에 최종적으로 스티칭된 엔티티가 된다.
- 엔티티를 삭제하면 그 루트 아래에 프로세서가 생성한 엔티티 하위 트리 전체도 함께 삭제된다.

## 엔티티 프로바이더 만들기

가장 빠르게 시작하는 방법은 Backstage CLI를 쓰는 것이다. Backstage CLI는 프로바이더 클래스, 설정 파싱, 스케줄링, 테스트를 갖춘 완전한 백엔드 모듈의 뼈대를 만들어 준다.

```sh
yarn new --select catalog-provider-module
```

CLI가 모듈 ID(예: `frobs`)를 묻는다. 그러면 `plugins` 폴더에 다음 구조로 백엔드 모듈 패키지가 생성된다.

```text
plugins/catalog-backend-module-frobs-provider/
├── config.d.ts
├── package.json
├── src/
│   ├── index.ts
│   ├── module.ts
│   └── provider/
│       ├── FrobsProvider.ts
│       ├── FrobsProvider.test.ts
│       └── readProviderConfigs.ts
```

### 프로바이더 클래스

생성된 프로바이더 클래스는 `EntityProvider` 인터페이스를 구현하고 스케줄링, 커넥션 관리, 변경(mutation)을 처리한다. 핵심 구조는 다음과 같다(모듈 ID `frobs`를 예로 든다).

```ts title="plugins/catalog-backend-module-frobs-provider/src/provider/FrobsProvider.ts"
import { Config } from '@backstage/config';
import {
  DeferredEntity,
  EntityProvider,
  EntityProviderConnection,
} from '@backstage/plugin-catalog-node';
import { randomUUID } from 'node:crypto';
import { readProviderConfigs } from './readProviderConfigs';
import {
  LoggerService,
  SchedulerService,
  SchedulerServiceTaskRunner,
} from '@backstage/backend-plugin-api';

export class FrobsProvider implements EntityProvider {
  static fromConfig(
    configRoot: Config,
    options: { logger: LoggerService; scheduler: SchedulerService },
  ): FrobsProvider[] {
    return readProviderConfigs(configRoot).map(providerConfig => {
      return new FrobsProvider({
        id: providerConfig.id,
        target: providerConfig.target,
        logger: options.logger,
        taskRunner: options.scheduler.createScheduledTaskRunner(
          providerConfig.schedule,
        ),
      });
    });
  }

  readonly #id: string;
  readonly #target: string;
  readonly #logger: LoggerService;
  readonly #taskRunner: SchedulerServiceTaskRunner;

  constructor(options: {
    id: string;
    target: string;
    logger: LoggerService;
    taskRunner: SchedulerServiceTaskRunner;
  }) {
    this.#id = options.id;
    this.#target = options.target;
    this.#logger = options.logger;
    this.#taskRunner = options.taskRunner;
  }

  getProviderName() {
    return `FrobsProvider:${this.#id}`;
  }

  async connect(connection: EntityProviderConnection) {
    const id = `${this.getProviderName()}:refresh`;

    await this.#taskRunner.run({
      id,
      fn: async () => {
        const logger = this.#logger.child({
          taskId: id,
          taskInstanceId: randomUUID(),
        });

        try {
          const entities = await this.read({ logger });
          logger.info(`Read ${entities.length} entities`);
          await connection.applyMutation({
            type: 'full',
            entities,
          });
        } catch (error) {
          logger.error(`Refresh failed`, error);
        }
      },
    });
  }

  async read(options: { logger: LoggerService }): Promise<DeferredEntity[]> {
    const { logger } = options;
    logger.info(`Reading entities from ${this.#target}`);

    // 실제 데이터 조회 로직으로 바꾼다
    const entities: DeferredEntity[] = [];
    return entities;
  }
}
```

`fromConfig` 정적 메서드는 `app-config.yaml`에 설정된 프로바이더 인스턴스를 모두 읽고, 설정 블록마다 프로바이더를 하나씩 만든다. 각 프로바이더는 자기 일정을 따로 갖는다. `getProviderName` 메서드가 반환하는 이름은 모든 프로바이더 사이에서 고유해야 하고 시간이 지나도 바뀌지 않아야 한다. 카탈로그는 이 이름으로 어떤 엔티티 "버킷"이 이 프로바이더에 속하는지 식별한다.

카탈로그 엔진은 시작할 때 등록된 모든 프로바이더의 `connect`를 호출한다. 생성된 코드는 이 훅에서 `read` 메서드를 호출하는 반복 태스크를 예약한다. `read` 메서드에는 외부 시스템에서 데이터를 가져와 `DeferredEntity` 오브젝트로 반환하는 로직을 넣는다.

각 `DeferredEntity`에는 `backstage.io/managed-by-location`과 `backstage.io/managed-by-origin-location` 어노테이션이 반드시 있어야 한다. 이 어노테이션이 없으면 엔티티가 카탈로그에 나타나지 않고 경고 로그가 남는다. 어떤 값을 써야 하는지는 [잘 알려진 어노테이션](../well-known-annotations.md#backstageiomanaged-by-location) 문서를 참고한다.

### 모듈 등록

생성된 `module.ts`는 백엔드 모듈 시스템으로 프로바이더를 카탈로그에 연결한다.

```ts title="plugins/catalog-backend-module-frobs-provider/src/module.ts"
import {
  coreServices,
  createBackendModule,
} from '@backstage/backend-plugin-api';
import { catalogProcessingExtensionPoint } from '@backstage/plugin-catalog-node';
import { FrobsProvider } from './provider/FrobsProvider';

export const catalogModuleFrobs = createBackendModule({
  moduleId: 'frobs-provider',
  pluginId: 'catalog',
  register({ registerInit }) {
    registerInit({
      deps: {
        logger: coreServices.logger,
        config: coreServices.rootConfig,
        scheduler: coreServices.scheduler,
        processing: catalogProcessingExtensionPoint,
      },
      async init({ logger, scheduler, config, processing }) {
        processing.addEntityProvider(
          FrobsProvider.fromConfig(config, {
            logger,
            scheduler,
          }),
        );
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
backend.add(import('./plugins/catalog-backend-module-frobs-provider'));

backend.start();
```

### 설정

생성된 `readProviderConfigs.ts`는 `app-config.yaml`의 설정을 파싱한다. 템플릿은 단일 프로바이더 인스턴스와 이름을 붙인 여러 인스턴스를 모두 지원한다.

```yaml title="app-config.yaml"
catalog:
  providers:
    frobsProvider:
      target: https://frobs.example.com/api/v2
      schedule:
        frequency: { minutes: 30 }
        timeout: { minutes: 3 }
```

서로 다른 환경을 가리키는 여러 인스턴스는 다음과 같이 설정한다.

```yaml title="app-config.yaml"
catalog:
  providers:
    frobsProvider:
      production:
        target: https://frobs.example.com/api/v2
        schedule:
          frequency: { minutes: 30 }
          timeout: { minutes: 3 }
      staging:
        target: https://frobs-staging.example.com/api/v2
        schedule:
          frequency: { hours: 1 }
          timeout: { minutes: 3 }
```

일정을 지정하지 않으면 프로바이더는 기본으로 30분마다 3분 타임아웃으로 실행된다. 생성된 `config.d.ts` 파일로 [설정에 스키마를 추가](../../../conf/defining.md)할 수도 있다.

<a id="provider-mutations"></a>

## 프로바이더 변경

각 프로바이더 인스턴스는 자기 엔티티 "버킷"을 하나씩 갖는다. 버킷은 `getProviderName`이 반환하는 고정된 이름으로 식별한다. 프로바이더가 "변경(mutation)"을 보낼 때마다 그 버킷의 내용이 바뀐다. 버킷 바깥에는 접근할 수 없다.

변경에는 두 가지 유형이 있다.

_전체 변경(full mutation)_ — 버킷 내용 전체를 교체한다. 실행 사이의 차이는 보통 작으므로 카탈로그는 내부에서 이를 효율적인 델타로 구현한다. 생성된 템플릿의 기본 전략이며, 원격 소스에서 모든 엔티티를 한 번에 가져올 수 있을 때 잘 맞는다.

```ts
await connection.applyMutation({
  type: 'full',
  entities: entities.map(entity => ({
    entity,
    locationKey: `frobs-provider:${this.#id}`,
  })),
});
```

_델타 변경(delta mutation)_ — 버킷의 특정 엔티티를 업서트하거나 삭제한다. 전체 스냅샷 대신 개별 변경 알림을 받는 이벤트 기반 프로바이더에 더 잘 맞는다.

```ts
await connection.applyMutation({
  type: 'delta',
  added: newEntities.map(entity => ({
    entity,
    locationKey: `frobs-provider:${this.#id}`,
  })),
  removed: removedEntities.map(entity => ({
    entity,
    locationKey: `frobs-provider:${this.#id}`,
  })),
});
```

두 경우 모두 카탈로그는 이 엔티티를 처리되지 않은 상태로 다룬다. 엔티티가 데이터베이스에 들어가면 등록된 프로세서가 이를 처리하고 스티칭해 최종 엔티티로 바꾼다.

### 로케이션 키

프로바이더가 내보내는 모든 엔티티에는 `locationKey`를 둘 수 있다. 이 값은 충돌 해결 키다. 엔티티가 나올 수 있는 로케이션마다 고유해야 하는 불투명한 문자열이다. 프로바이더와 그 인스턴스 속성을 뚜렷하게 구별하는 문자열로 설정한다.

두 엔티티 정의가 같은 엔티티 참조(kind, 네임스페이스, 이름)를 가리키면 충돌이 생긴다. 로케이션 키는 다음 규칙으로 충돌을 해결한다.

- 기존 엔티티에 로케이션 키가 없으면 새 엔티티가 이긴다.
- 기존 엔티티에 로케이션 키가 있으면 로케이션 키가 일치할 때만 새 엔티티가 이긴다.
- 엔티티가 아직 없으면 카탈로그는 주어진 로케이션 키로 엔티티를 넣는다.

이렇게 해서 다른 프로바이더에 속한 엔티티를 "부당하게" 가로채는 일을 막는다.

## 예: User 엔티티 프로바이더

이 예는 HR 시스템에서 User 엔티티를 동기화하고 Slack 프로필 링크를 덧붙이는 프로바이더를 보여 준다.

<details>
<summary>User 엔티티 프로바이더 전체 예</summary>

```ts
import {
  ANNOTATION_LOCATION,
  ANNOTATION_ORIGIN_LOCATION,
  UserEntity,
} from '@backstage/catalog-model';
import {
  EntityProvider,
  EntityProviderConnection,
} from '@backstage/plugin-catalog-node';
import { kebabCase } from 'lodash';

interface Staff {
  displayName: string;
  slackUserId: string;
  jobTitle: string;
  photoUrl: string;
  address: string;
  email: string;
}

export class UserEntityProvider implements EntityProvider {
  private readonly getStaffUrl: string;
  private readonly slackTeam: string;
  private connection?: EntityProviderConnection;

  constructor(options: { getStaffUrl: string; slackTeam: string }) {
    this.getStaffUrl = options.getStaffUrl;
    this.slackTeam = options.slackTeam;
  }

  getProviderName(): string {
    return 'user-entity-provider';
  }

  async connect(connection: EntityProviderConnection): Promise<void> {
    this.connection = connection;
  }

  async run(): Promise<void> {
    if (!this.connection) {
      throw new Error('Not initialized');
    }

    const response = await fetch(this.getStaffUrl);
    const staff: Staff[] = await response.json();

    const userResources: UserEntity[] = staff.map(user => {
      const links =
        user.slackUserId && user.slackUserId.length > 0
          ? [
              {
                url: `slack://user?team=${this.slackTeam}&id=${user.slackUserId}`,
                title: 'Slack',
                icon: 'message',
              },
            ]
          : undefined;

      return {
        kind: 'User',
        apiVersion: 'backstage.io/v1alpha1',
        metadata: {
          annotations: {
            [ANNOTATION_LOCATION]: `hr-user:${this.getStaffUrl}`,
            [ANNOTATION_ORIGIN_LOCATION]: `hr-user:${this.getStaffUrl}`,
          },
          links,
          name: kebabCase(user.displayName),
          title: user.displayName,
        },
        spec: {
          profile: {
            displayName: user.displayName,
            email: user.email,
            picture: user.photoUrl,
          },
          memberOf: [],
        },
      };
    });

    await this.connection.applyMutation({
      type: 'full',
      entities: userResources.map(entity => ({
        entity,
        locationKey: `hr-user:${this.getStaffUrl}`,
      })),
    });
  }
}
```

</details>
