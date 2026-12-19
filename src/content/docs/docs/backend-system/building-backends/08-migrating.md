---
title: 백엔드를 새 백엔드 시스템으로 마이그레이션하기
slug: docs/backend-system/building-backends/migrating
description: 기존 백엔드를 새 백엔드 시스템으로 마이그레이션하는 방법
sidebar:
  label: 마이그레이션 가이드
---

## 개요

이 절에서는 기존 Backstage 백엔드 서비스 패키지(보통 `packages/backend`)가
새 백엔드 시스템을 사용하도록 마이그레이션하는 방법을 설명한다.

새 백엔드 시스템의 큰 장점 하나는 플러그인과 그 의존성을 연결하는 방식을
추상화한다는 것이다. 덕분에 백엔드 패키지가 크게 단순해지고, 플러그인이나
의존성이 바뀌어도 백엔드 패키지를 고칠 일이 거의 없다. 보통은 내부 플러그인과
지원 클래스를 먼저 모두 백엔드 시스템으로 바꿀 필요가 없다. 여기서 다루는
마이그레이션은 주로 백엔드 패키지 안에서의 연결 작업과, 가능한 곳에 호환 래퍼를
쓰는 작업이다. 이 단계를 거치면 훨씬 작고, 이해하기 쉽고, 유지 보수하기 쉬운
패키지를 얻게 되길 바란다. [플러그인 마이그레이션](../building-plugins-and-modules/08-migrating.md)은
나중에 별도로 진행하면 된다.

## 전체 구조

일반적인 백엔드 패키지는 몇 가지 큰 구성 요소로 이루어진다.

- 모든 플러그인과 그 의존성을 생성하고 연결하는 코드가 모두 들어 있는
  `index.ts` 파일
- "환경", 즉 백엔드가 만들어 각 플러그인에 넘기는 여러 의존성을 정의하는
  `types.ts` 파일
- 플러그인마다 파일이 하나씩 있는 `plugins` 폴더(예:
  `plugins/catalog.ts`)

index 파일의 전체 모양은 다음과 같다.

```ts
import todo from './plugins/todo'; // 플러그인 N개만큼 반복

function makeCreateEnv(config: Config) {
  return (plugin: string): PluginEnvironment => {
    // ... 플러그인별 환경을 만든다
  };
}

async function main() {
  // ... 초기 초기화
  const createEnv = makeCreateEnv(config);
  const todoEnv = useHotMemoize(module, () => createEnv('todo')); // 플러그인 N개만큼 반복
  const apiRouter = Router();
  apiRouter.use('/todo', await todo(todoEnv)); // 플러그인 N개만큼 반복
  // ... 연결하고 http 서버를 시작한다
}

module.hot?.accept();
main().catch(...);
```

## index 파일 마이그레이션하기

이 마이그레이션에서는 처음에는 `plugins` 폴더를 그대로 두고, 먼저 환경 타입을
없애고 index 파일을 최소한으로 줄이는 데 집중한다. 그다음 단계에서
`plugins` 폴더를 조금씩 줄여 가며, 대개 그 파일들을 index 파일의 한 줄짜리
코드로 바꾼다.

먼저 새 index 파일의 기본 틀을 잡자. 기존 내용을 주석 처리해도 되고, 참고용으로
기존 파일 이름을 `index.backup.ts`로 바꾸고 빈 파일을 새로 만들어 작업해도
된다. 편한 방법을 고르면 된다. 새로 비운 index 파일의 내용은 다음과 같다.

```ts title="packages/backend/src/index.ts"
import { createBackend } from '@backstage/backend-defaults';

const backend = createBackend();
backend.start();
```

환경 빌더와 `main` 함수의 복잡한 절차가 완전히 사라졌다는 점에 주목하자.

백엔드 시스템 패키지 몇 개도 의존성으로 추가해야 한다. 다음 명령을
실행한다.

```bash
# 리포지터리 루트에서 실행
yarn --cwd packages/backend add @backstage/backend-defaults @backstage/backend-plugin-api
```

이제 익숙한 `yarn workspace
backend start` 명령으로 로컬에서 실행하면 로그가 올라가는 것을 볼 수 있다. 하지만 아직은
실제 기능이 하나도 없는 빈 서비스다. `Ctrl+C`로 멈추고 플러그인을 다시
넣어 보자.

```ts title="packages/backend/src/index.ts"
import { createBackend } from '@backstage/backend-defaults';
/* highlight-add-next-line */
import { legacyPlugin } from '@backstage/backend-common';

const backend = createBackend();
/* highlight-add-next-line */
backend.add(legacyPlugin('todo', import('./plugins/todo')));
backend.start();
```

위에서 쓴 `todo` 플러그인은 예시일 뿐이며, 여러분의 백엔드에서는 켜져 있지
않을 수 있다. `plugins` 폴더에 실제로 있는 다른 플러그인으로 자유롭게 바꿔도
된다. 예: `backend.add(legacyPlugin('catalog', import('./plugins/catalog')))`.

`legacyPlugin` 헬퍼를 쓰면 기존 방식의 플러그인 파일과 새 백엔드 시스템 사이의
간극을 쉽게 메울 수 있다. 예전에는 env에 직접 선언해야 했던 의존성을 내부에서
모아 해당 `createPlugin` 내보내기 함수에 넘기고, 그 함수가 반환한 라우트
핸들러를 지정한 접두사와 함께 HTTP 라우터에 넘긴다.

## 사용자 정의 환경 다루기

간단한 경우에는 위에서 한 작업으로 충분하다. TypeScript도 오류를 내지 않고,
백엔드도 새 기능과 함께 실행된다. 그렇다면 이 절 전체를 건너뛰고 `types.ts`를
지워도 된다.

하지만 새로 추가한 줄에서 `PluginEnvironment` 타입의 일부가 맞지 않는다는
타입 오류가 날 때도 있다. 환경을 기본값에서 바꿨을 때, 예를 들어 직접 무언가를
추가했을 때 이런 일이 생긴다. 이런 경우에도 방법이 있다. 사용자 정의
`legacyPlugin` 함수를 만들면 된다.

```ts title="packages/backend/src/index.ts"
import { createBackend } from '@backstage/backend-defaults';
/* highlight-remove-next-line */
import { legacyPlugin } from '@backstage/backend-common';
/* highlight-add-start */
import {
  makeLegacyPlugin,
  loggerToWinstonLogger,
} from '@backstage/backend-common';
import { coreServices } from '@backstage/backend-plugin-api';
/* highlight-add-end */

/* highlight-add-start */
const legacyPlugin = makeLegacyPlugin(
  {
    cache: coreServices.cache,
    config: coreServices.rootConfig,
    database: coreServices.database,
    discovery: coreServices.discovery,
    logger: coreServices.logger,
    permissions: coreServices.permissions,
    scheduler: coreServices.scheduler,
    tokenManager: coreServices.tokenManager,
    reader: coreServices.urlReader,
    identity: coreServices.identity,
    // ... 그리고 직접 추가한 항목
  },
  {
    logger: log => loggerToWinstonLogger(log),
  },
);
/* highlight-add-end */

const backend = createBackend();
backend.add(legacyPlugin('todo', import('./plugins/todo')));
backend.start();
```

`makeLegacyPlugin`의 첫 번째 인자는 환경 키와 실제
[백엔드 시스템 서비스](../architecture/03-services.md) 참조를 잇는 매핑이다.
두 번째 인자로는 그 서비스의 타입을 env에 더 잘 맞게 "조정"할 수 있다.
예를 들어 로거 서비스 API 타입은 예전의 Winston 로거 그대로가 아니라 다른
사용자 정의 API로 바뀌었으므로, 헬퍼 함수로 그 서비스를 변환한다.

위에서 말한 것처럼 환경에 항목을 추가하려면 백엔드 시스템이 연결되는 방식을
자세히 들여다봐야 한다. 서비스 참조와, 서비스를 실제로 생성하는 서비스 팩토리가
있어야 한다. 서비스 참조와 기본 팩토리를 만드는 방법은
[서비스 문서](../architecture/03-services.md)를 참고한다. 그 코드는 우선 index
파일에 바로 두어도 되고, 해당 구현 클래스 근처에 두어도 된다.

이 예제에서는 추가한 환경 필드 이름이 `example`이고, 만든 참조 이름이
`exampleServiceRef`라고 가정한다.

```ts title="packages/backend/src/index.ts"
/* highlight-add-next-line */
import { exampleServiceRef } from '<somewhere>'; // 정의가 다른 곳에 있는 경우

const legacyPlugin = makeLegacyPlugin(
  {
    // ... 위의 코어 서비스는 여전히 여기에 둔다
    /* highlight-add-next-line */
    example: exampleServiceRef,
  },
  {
    logger: log => loggerToWinstonLogger(log),
  },
);
```

이렇게 하면 백엔드는 필요할 때 해당 항목을 인스턴스로 만들어 레거시 플러그인
환경에 넣는 방법을 알게 된다.

:::note

기본 구현이 없고 별도 서비스 팩토리가 있는 서비스 참조를 다루는 경우라면,
그 팩토리도 import해서 `createBackend`의 `services` 배열 인자에 넘겨야
한다.

:::

## `@backstage/backend-common` 제거하기

`@backstage/backend-common` 패키지는 새 백엔드 시스템으로 옮겨 가면서 사용 중단(deprecated)되었으므로, 기존 사용처를 바꿔야 한다. 이 패키지의 최근 몇 릴리스에서 모든 내보내기가 사용 중단으로 표시되었고, 내보내기마다 대체 방법을 설명하는 사용 중단 메시지가 있다.

가장 흔한 대체 항목의 사용 중단 메시지는 다음과 같다.

- `createLegacyAuthAdapters` - 새 백엔드 시스템과 인증 서비스를 사용하도록 마이그레이션한다.
- `errorHandler` - 대신 `@backstage/backend-defaults/rootHttpRouter`의 `MiddlewareFactory.create.error`를 사용한다.
- `getRootLogger` - 이 함수는 앞으로 제거된다. 새 시스템에서 루트 로거가 필요하면 다음 문서를 참고한다: <https://backstage.io/docs/backend-system/core-services/logger>
- `getVoidLogger` - 이 함수는 앞으로 제거된다. 새 시스템에서 루트 로거를 목(mock)으로 만들어야 하면 대신 `@backstage/backend-test-utils`의 `mockServices.logger.mock()`을 사용한다.
- `legacyPlugin` - 대신 새 백엔드 시스템을 완전히 사용한다.
- `loadBackendConfig` - 새 백엔드 시스템으로 마이그레이션해 대신 `coreServices.rootConfig`를 사용하거나, 필요하면 [@backstage/config-loader#ConfigSources](https://backstage.io/api/stable/classes/_backstage_config-loader.ConfigSources.html) 기능을 사용한다.
- `loggerToWinstonLogger` - 대신 새 `LoggerService`를 사용하도록 마이그레이션한다.
- `resolveSafeChildPath` - 이 함수는 사용 중단되었으며 향후 릴리스에서 제거된다. [#24493](https://github.com/backstage/backstage/issues/24493)을 참고한다. 대신 `@backstage/backend-plugin-api` 패키지의 `resolveSafeChildPath` 함수를 사용한다.
- `ServerTokenManager` - 대신 필요에 따라 새 `coreServices.auth`, `coreServices.httpAuth`, `coreServices.userInfo` 서비스로 [마이그레이션](https://backstage.io/docs/tutorials/auth-service-migration)한다.
- `useHotMemoize` - 백엔드에서는 더 이상 핫 모듈 리로딩을 지원하지 않는다.

모든 사용 중단 항목을 한곳에서 보려면 패키지의 `dist/index.d.ts` 파일을 보면 된다. 프로젝트의 `node_modules/@backstage/backend-common/dist/index.d.ts`에서 보거나, [npmjs.com의 코드 탭](https://www.npmjs.com/package/@backstage/backend-common?activeTab=code)에서 찾을 수 있다.

## plugins 폴더 정리하기

직접 만든 비공개 플러그인은 나중에 필요에 따라 [전용 마이그레이션 가이드](../building-plugins-and-modules/08-migrating.md)를
따르면 된다.

서드파티 백엔드 플러그인, 특히 Backstage 메인테이너가 유지 보수하는 큰 코어
플러그인은 이미 새 백엔드 시스템으로 마이그레이션되어 있을 수 있다. 이 절에서는
그런 마이그레이션 몇 가지를 구체적으로 설명한다.

:::note

어느 경우든 백엔드에는 여전히 해당 플러그인 패키지에 대한 의존성(예:
`packages/backend/package.json`)이 있어야 하고, app-config에서도 여전히 올바르게
설정해야 한다. 이 메커니즘은 기존 백엔드 시스템에서와 똑같이 동작한다.

:::

### App 플러그인

백엔드에서 프론트엔드를 제공하는 app 백엔드 플러그인은 새 형태로 간단히
사용할 수 있다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();
/* highlight-add-next-line */
backend.add(import('@backstage/plugin-app-backend'));
```

기본값이 `"app"`인 앱 패키지 이름을 오버라이드해야 하면
`app.packageName` 설정 키로 바꿀 수 있다.

이제 `plugins/app.ts` 파일은 지워도 된다.

### 카탈로그 플러그인

카탈로그 플러그인의 기본 설치는 다음과 같다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();
/* highlight-add-start */
backend.add(import('@backstage/plugin-catalog-backend'));
backend.add(
  import('@backstage/plugin-catalog-backend-module-scaffolder-entity-model'),
);
/* highlight-add-end */
```

이렇게 하면 카탈로그용 스캐폴더(Scaffolder) 모듈도 함께 설치되어 `Template` `kind`를
쓸 수 있다는 점에 유의한다. 템플릿을 전혀 쓰지 않는다면 그 줄은 지워도 된다.

`plugins/catalog.ts`에 사용자 정의 프로세서나 엔티티 프로바이더 추가 같은 다른
사용자 정의가 있다면 계속 읽자. 그렇지 않다면 이제 그 파일을 지워도 된다.

#### Amazon Web Services

`AwsEksClusterProcessor`와 `AwsOrganizationCloudAccountProcessor`는 아직 새 백엔드 시스템으로 마이그레이션되지 않았다.
새 백엔드 시스템에서 이를 사용하는 방법은 [기타 카탈로그 익스텐션](#other-catalog-extensions)을 참고한다.

`AwsS3DiscoveryProcessor`는 먼저 `AwsS3EntityProvider`로 마이그레이션한다.

`AwsS3EntityProvider`를 새 백엔드 시스템으로 마이그레이션하려면 `@backstage/plugin-catalog-backend-module-aws` 모듈에 대한 참조를 추가한다.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-catalog-backend-module-aws'));
/* highlight-add-end */
```

코드에서 `schedule`을 지정하고 있었다면 이제 설정으로 지정해야 한다.
`app-config.yaml`의 나머지 AWS 설정은 그대로다.

```yaml title="app-config.yaml"
catalog:
  providers:
    awsS3:
      yourProviderId:
        # ...
        /* highlight-add-start */
        schedule:
          frequency: PT1H
          timeout: PT50M
        /* highlight-add-end */
```

#### Azure DevOps

`AzureDevOpsDiscoveryProcessor`는 먼저 `AzureDevOpsEntityProvider`로 마이그레이션한다.

`AzureDevOpsEntityProvider`를 새 백엔드 시스템으로 마이그레이션하려면 `@backstage/plugin-catalog-backend-module-azure` 모듈에 대한 참조를 추가한다.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-catalog-backend-module-azure'));
/* highlight-add-end */
```

코드에서 `schedule`을 지정하고 있었다면 이제 설정으로 지정해야 한다.
`app-config.yaml`의 나머지 Azure DevOps 설정은 그대로다.

```yaml title="app-config.yaml"
catalog:
  providers:
    azureDevOps:
      yourProviderId:
        # ...
        /* highlight-add-start */
        schedule:
          frequency: PT1H
          timeout: PT50M
        /* highlight-add-end */
```

#### Open API

`InternalOpenApiDocumentationProvider`는 아직 새 백엔드 시스템으로 마이그레이션되지 않았다.
새 백엔드 시스템에서 이를 사용하는 방법은 [기타 카탈로그 익스텐션](#other-catalog-extensions)을 참고한다.

#### Bitbucket

`BitbucketDiscoveryProcessor`는 `BitbucketCloudEntityProvider`나 `BitbucketServerEntityProvider`로 마이그레이션한다.

`BitbucketCloudEntityProvider`를 새 백엔드 시스템으로 마이그레이션하려면 `@backstage/plugin-catalog-backend-module-bitbucket-cloud`에 대한 참조를 추가한다.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-catalog-backend-module-bitbucket-cloud'));
/* highlight-add-end */
```

코드에서 `schedule`을 지정하고 있었다면 이제 설정으로 지정해야 한다.
`app-config.yaml`의 나머지 Bitbucket Cloud 설정은 그대로다.

```yaml title="app-config.yaml"
catalog:
  providers:
    bitbucketCloud:
      yourProviderId:
        # ...
        /* highlight-add-start */
        schedule:
          frequency: PT30M
          timeout: PT3M
        /* highlight-add-end */
```

`BitbucketServerEntityProvider`를 새 백엔드 시스템으로 마이그레이션하려면 `@backstage/plugin-catalog-backend-module-bitbucket-server`에 대한 참조를 추가한다.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend'));
/* highlight-add-start */
backend.add(
  import('@backstage/plugin-catalog-backend-module-bitbucket-server'),
);
/* highlight-add-end */
```

코드에서 `schedule`을 지정하고 있었다면 이제 설정으로 지정해야 한다.
`app-config.yaml`의 나머지 Bitbucket Server 설정은 그대로다.

```yaml title="app-config.yaml"
catalog:
  providers:
    bitbucketServer:
      yourProviderId:
        # ...
        /* highlight-add-start */
        schedule:
          frequency: PT30M
          timeout: PT3M
        /* highlight-add-end */
```

#### Google Cloud Platform

`GkeEntityProvider`를 새 백엔드 시스템으로 마이그레이션하려면 `@backstage/plugin-catalog-backend-module-gcp`에 대한 참조를 추가한다.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-catalog-backend-module-gcp'));
/* highlight-add-end */
```

app-config.yaml의 설정은 그대로다.

#### Gerrit

`GerritEntityProvider`를 새 백엔드 시스템으로 마이그레이션하려면 `@backstage/plugin-catalog-backend-module-gerrit`에 대한 참조를 추가한다.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-catalog-backend-module-gerrit'));
/* highlight-add-end */
```

코드에서 `schedule`을 지정하고 있었다면 이제 설정으로 지정해야 한다.
`app-config.yaml`의 나머지 Gerrit 설정은 그대로다.

```yaml title="app-config.yaml"
catalog:
  providers:
    gerrit:
      yourProviderId:
        # ...
        /* highlight-add-start */
        schedule:
          frequency: PT30M
          timeout: PT3M
        /* highlight-add-end */
```

#### GitHub

`GithubDiscoveryProcessor`, `GithubMultiOrgReaderProcessor`, `GithubOrgReaderProcessor`는 먼저 그에 해당하는 엔티티 프로바이더로 마이그레이션한다.

`GithubEntityProvider`를 새 백엔드 시스템으로 마이그레이션하려면 `@backstage/plugin-catalog-backend-module-github`에 대한 참조를 추가한다.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-catalog-backend-module-github'));
/* highlight-add-end */
```

코드에서 `schedule`을 지정하고 있었다면 이제 설정으로 지정해야 한다.
`app-config.yaml`의 나머지 GitHub 설정은 그대로다.

```yaml title="app-config.yaml"
catalog:
  providers:
    github:
      yourProviderId:
        # ...
        /* highlight-add-start */
        schedule:
          frequency: PT30M
          timeout: PT3M
        /* highlight-add-end */
```

`GithubMultiOrgEntityProvider`나 `GithubOrgEntityProvider`를 새 백엔드 시스템으로 마이그레이션하려면 `@backstage/plugin-catalog-backend-module-github-org`에 대한 참조를 추가한다.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-catalog-backend-module-github-org'));
/* highlight-add-end */
```

##### GithubOrgEntityProvider

`GithubOrgEntityProvider`를 사용하고 있었다면 코드에서 다음과 같이 설정했을 것이다.

```ts title="packages/backend/src/plugins/catalog.ts"
// 아래 org URL은 app-config에 지정한 integrations.github 항목과
// 일치해야 한다.
builder.addEntityProvider(
  GithubOrgEntityProvider.fromConfig(env.config, {
    id: 'production',
    orgUrl: 'https://github.com/backstage',
    logger: env.logger,
    schedule: env.scheduler.createScheduledTaskRunner({
      frequency: { minutes: 60 },
      timeout: { minutes: 15 },
    }),
  }),
);
```

이제 이 값은 설정으로 지정해야 한다. 위에서 정의한 옵션은 이제 아래처럼 `app-config.yaml`에 지정한다.

```yaml title="app-config.yaml"
catalog:
  /* highlight-add-start */
  providers:
    githubOrg:
      - id: production
        githubUrl: 'https://github.com'
        orgs: ['backstage']
        schedule:
          frequency: PT30M
          timeout: PT15M
          /* highlight-add-end */
```

##### GithubMultiOrgEntityProvider

`GithubMultiOrgEntityProvider`를 사용하고 있었다면 코드에서 다음과 같이 설정했을 것이다.

```ts title="packages/backend/src/plugins/catalog.ts"
// 아래 GitHub URL은 app-config에 지정한 integrations.github 항목과
// 일치해야 한다.
builder.addEntityProvider(
  GithubMultiOrgEntityProvider.fromConfig(env.config, {
    id: 'production',
    githubUrl: 'https://github.com',
    // 수집할 GitHub org 목록을 지정한다. 이 옵션을 생략하면
    // GitHub 통합으로 접근할 수 있는 모든 org를 수집한다
    orgs: ['org-a', 'org-b'],
    logger: env.logger,
    schedule: env.scheduler.createScheduledTaskRunner({
      frequency: { minutes: 60 },
      timeout: { minutes: 15 },
    }),
  }),
);
```

이제 이 값은 설정으로 지정해야 한다. 위에서 정의한 옵션은 이제 아래처럼 `app-config.yaml`에 지정한다.

```yaml title="app-config.yaml"
catalog:
  /* highlight-add-start */
  providers:
    githubOrg:
      - id: production
        githubUrl: 'https://github.com'
        orgs: ['org-a', 'org-b']
        schedule:
          frequency: PT30M
          timeout: PT15M
          /* highlight-add-end */
```

트랜스포머를 제공하고 있었다면 `githubOrgEntityProviderTransformsExtensionPoint`를 확장해 설정할 수 있다.

```ts title="packages/backend/src/index.ts"
import { createBackendModule } from '@backstage/backend-plugin-api';
import { githubOrgEntityProviderTransformsExtensionPoint } from '@backstage/plugin-catalog-backend-module-github-org';

backend.add(
  createBackendModule({
    pluginId: 'catalog',
    moduleId: 'githubOrgTransformers',
    register(env) {
      env.registerInit({
        deps: {
          /* highlight-add-start */
          githubOrgTransformers:
            githubOrgEntityProviderTransformsExtensionPoint,
          /* highlight-add-end */
        },
        async init({ githubOrgTransformers }) {
          /* highlight-add-start */
          githubOrgTransformers.setUserTransformer(myUserTransformer);
          githubOrgTransformers.setTeamTransformer(myTeamTransformer);
          /* highlight-add-end */
        },
      });
    },
  }),
);
```

#### Microsoft Graph

`MicrosoftGraphOrgReaderProcessor`는 먼저 `MicrosoftGraphOrgEntityProvider`로 마이그레이션한다.

`MicrosoftGraphOrgEntityProvider`를 새 백엔드 시스템으로 마이그레이션하려면 `@backstage/plugin-catalog-backend-module-msgraph`에 대한 참조를 추가한다.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-catalog-backend-module-msgraph'));
/* highlight-add-end */
```

코드에서 `schedule`을 지정하고 있었다면 이제 설정으로 지정해야 한다.
`app-config.yaml`의 나머지 Microsoft Graph 설정은 그대로다.

```yaml title="app-config.yaml"
catalog:
  providers:
    microsoftGraphOrg:
      provider:
        /* highlight-add-start */
        schedule:
          frequency: PT4H
          timeout: PT30M
        /* highlight-add-end */
```

트랜스포머를 제공하고 있었다면 `microsoftGraphOrgEntityProviderTransformExtensionPoint`를 확장해 설정할 수 있다.

```ts title="packages/backend/src/index.ts"
import { createBackendModule } from '@backstage/backend-plugin-api';
import { microsoftGraphOrgEntityProviderTransformExtensionPoint } from '@backstage/plugin-catalog-backend-module-msgraph/alpha';

backend.add(
  createBackendModule({
    pluginId: 'catalog',
    moduleId: 'microsoft-graph-extensions',
    register(env) {
      env.registerInit({
        deps: {
          /* highlight-add-start */
          microsoftGraphTransformers:
            microsoftGraphOrgEntityProviderTransformExtensionPoint,
          /* highlight-add-end */
        },
        async init({ microsoftGraphTransformers }) {
          /* highlight-add-start */
          microsoftGraphTransformers.setUserTransformer(myUserTransformer);
          microsoftGraphTransformers.setGroupTransformer(myGroupTransformer);
          microsoftGraphTransformers.setOrganizationTransformer(
            myOrganizationTransformer,
          );
          /* highlight-add-end */
        },
      });
    },
  }),
);
```

<a id="other-catalog-extensions"></a>

#### 기타 카탈로그 익스텐션

플러그인의 기능을 확장하거나 조정하려면 [익스텐션 포인트](../architecture/05-extension-points.md)
메커니즘을 사용한다. 이를 위해 알맞은 익스텐션 포인트에 의존하고 그와 상호 작용하는
전용 [모듈](../architecture/06-modules.md)을 직접 만든다.

```ts title="packages/backend/src/index.ts"
/* highlight-add-start */
import { catalogProcessingExtensionPoint } from '@backstage/plugin-catalog-node';
import { createBackendModule } from '@backstage/backend-plugin-api';
/* highlight-add-end */

/* highlight-add-start */
const catalogModuleCustomExtensions = createBackendModule({
  pluginId: 'catalog', // 모듈이 대상으로 삼는 플러그인 이름
  moduleId: 'custom-extensions',
  register(env) {
    env.registerInit({
      deps: {
        catalog: catalogProcessingExtensionPoint,
        // ... 그리고 필요한 다른 의존성
      },
      async init({ catalog /* ..., other dependencies */ }) {
        // 여기서 플러그인 자체가 인스턴스로 만들어지기 전에
        // 익스텐션 포인트와 상호 작용할 수 있다
        catalog.addEntityProvider(new MyEntityProvider()); // 예시일 뿐이다
        catalog.addProcessor(new MyProcessor()); // 예시일 뿐이다
      },
    });
  },
});
/* highlight-add-end */

const backend = createBackend();
backend.add(import('@backstage/plugin-catalog-backend'));
backend.add(
  import('@backstage/plugin-catalog-backend-module-scaffolder-entity-model'),
);
/* highlight-add-next-line */
backend.add(catalogModuleCustomExtensions);
```

이렇게 하려면 해당 node 패키지에 대한 의존성도 있어야 한다. 아직 없다면
추가한다.

```bash
# 리포지터리 루트에서 실행
yarn --cwd packages/backend add @backstage/plugin-catalog-node
```

여기서는 쉽게 시작하려고 모듈을 백엔드 index 파일에 바로 두었지만, 가장 알맞은
곳으로 옮겨도 된다. 여러 플러그인 전체를 새 백엔드 시스템으로 마이그레이션하다
보면, 이런 모듈을 점점 더 "일급" 요소로 만들어 해당 구현 바로 옆에 두고 거기서
내보내게 될 것이다.

### Events 플러그인

Events 플러그인의 기본 설치는 다음과 같다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();
/* highlight-add-next-line */
backend.add(import('@backstage/plugin-events-backend'));
```

`plugins/events.ts`에 사용자 정의 구독자 추가 같은 다른 사용자 정의가 있다면
계속 읽자. 그렇지 않다면 이제 그 파일을 지워도 된다.

플러그인의 기능을 확장하거나 조정하려면 [익스텐션 포인트](../architecture/05-extension-points.md)
메커니즘을 사용한다. 이를 위해 알맞은 익스텐션 포인트에 의존하고 그와 상호 작용하는
전용 [모듈](../architecture/06-modules.md)을 직접 만든다.

```ts title="packages/backend/src/index.ts"
/* highlight-add-start */
import { eventsServiceRef } from '@backstage/plugin-events-node';
import { eventsExtensionPoint } from '@backstage/plugin-events-node/alpha';
import { createBackendModule } from '@backstage/backend-plugin-api';
/* highlight-add-end */

/* highlight-add-start */
const eventsModuleCustomExtensions = createBackendModule({
  pluginId: 'events', // 모듈이 대상으로 삼는 플러그인 이름
  moduleId: 'custom-extensions',
  register(env) {
    env.registerInit({
      deps: {
        events: eventsExtensionPoint,
        // ... 그리고 필요한 다른 의존성
      },
      async init({ events /* ..., other dependencies */ }) {
        // 여기서 플러그인 자체가 인스턴스로 만들어지기 전에
        // 익스텐션 포인트와 상호 작용할 수 있다
        events.addHttpPostIngress({
          // ...
        });
      },
    });
  },
});
/* highlight-add-end */

/* highlight-add-start */
const otherPluginModuleCustomExtensions = createBackendModule({
  pluginId: 'other-plugin', // 모듈이 대상으로 삼는 플러그인 이름
  moduleId: 'custom-extensions',
  register(env) {
    env.registerInit({
      deps: {
        events: eventsServiceRef,
        // ... 그리고 필요한 다른 의존성
      },
      async init({ events /* ..., other dependencies */ }) {
        // 여기서 플러그인 자체가 인스턴스로 만들어지기 전에
        // 익스텐션 포인트와 상호 작용할 수 있다
      },
    });
  },
});
/* highlight-add-end */

const backend = createBackend();
backend.add(import('@backstage/plugin-events-backend'));
/* highlight-add-next-line */
backend.add(eventsModuleCustomExtensions);
/* highlight-add-next-line */
backend.add(otherPluginModuleCustomExtensions);
```

여기서는 쉽게 시작하려고 모듈을 백엔드 index 파일에 바로 두었지만, 가장 알맞은
곳으로 옮겨도 된다. 여러 플러그인 전체를 새 백엔드 시스템으로 마이그레이션하다
보면, 이런 모듈을 점점 더 "일급" 요소로 만들어 해당 구현 바로 옆에 두고 거기서
내보내게 될 것이다.

### 스캐폴더 플러그인

스캐폴더 플러그인의 기본 설치는 다음과 같다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();
/* highlight-add-next-line */
backend.add(import('@backstage/plugin-scaffolder-backend'));
```

새 백엔드 시스템 버전의 스캐폴더 플러그인에서는 프로바이더별 액션을 모두 따로 설치해야 한다.
예를 들어 GitHub 액션은 이제 `@backstage/plugin-scaffolder-backend-module-github` 패키지에 모여 있다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();
backend.add(import('@backstage/plugin-scaffolder-backend'));

/* highlight-add-next-line */
backend.add(import('@backstage/plugin-scaffolder-backend-module-github'));
```

물론 이 패키지도 따로 설치해야 한다.

```bash
# 리포지터리 루트에서 실행
yarn --cwd packages/backend add @backstage/plugin-scaffolder-backend-module-github
```

사용할 수 있는 모듈 목록은 모노레포의 [plugins 디렉터리](https://github.com/backstage/backstage/tree/master/plugins)에서 볼 수 있다.

`plugins/scaffolder.ts`에 사용자 정의 액션 추가 같은 다른 사용자 정의가 있다면
계속 읽자. 그렇지 않다면 이제 그 파일을 지워도 된다.

플러그인의 기능을 확장하거나 조정하려면 [익스텐션 포인트](../architecture/05-extension-points.md)
메커니즘을 사용한다. 이를 위해 알맞은 익스텐션 포인트에 의존하고 그와 상호 작용하는
전용 [모듈](../architecture/06-modules.md)을 직접 만든다.

```ts title="packages/backend/src/index.ts"
/* highlight-add-start */
import { scaffolderActionsExtensionPoint } from '@backstage/plugin-scaffolder-node/alpha';
import { createBackendModule } from '@backstage/backend-plugin-api';
/* highlight-add-end */

/* highlight-add-start */
const scaffolderModuleCustomExtensions = createBackendModule({
  pluginId: 'scaffolder', // 모듈이 대상으로 삼는 플러그인 이름
  moduleId: 'custom-extensions',
  register(env) {
    env.registerInit({
      deps: {
        scaffolder: scaffolderActionsExtensionPoint,
        // ... 그리고 필요한 다른 의존성
      },
      async init({ scaffolder /* ..., other dependencies */ }) {
        // 여기서 플러그인 자체가 인스턴스로 만들어지기 전에
        // 익스텐션 포인트와 상호 작용할 수 있다
        scaffolder.addActions(new MyAction()); // 예시일 뿐이다
      },
    });
  },
});
/* highlight-add-end */

const backend = createBackend();
backend.add(import('@backstage/plugin-scaffolder-backend'));
/* highlight-add-next-line */
backend.add(scaffolderModuleCustomExtensions);
```

이렇게 하려면 해당 node 패키지에 대한 의존성도 있어야 한다. 아직 없다면
추가한다.

```bash
# 리포지터리 루트에서 실행
yarn --cwd packages/backend add @backstage/plugin-scaffolder-node
```

여기서는 쉽게 시작하려고 모듈을 백엔드 index 파일에 바로 두었지만, 가장 알맞은
곳으로 옮겨도 된다. 여러 플러그인 전체를 새 백엔드 시스템으로 마이그레이션하다
보면, 이런 모듈을 점점 더 "일급" 요소로 만들어 해당 구현 바로 옆에 두고 거기서
내보내게 될 것이다.

### 인증 플러그인

Microsoft 프로바이더를 쓰는 인증 플러그인의 기본 설치는 다음과 같다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();
/* highlight-add-start */
backend.add(import('@backstage/plugin-auth-backend'));
backend.add(import('@backstage/plugin-auth-backend-module-microsoft-provider'));
/* highlight-add-end */
```

추가로 설정에 리졸버를 넣어야 한다. 예는 다음과 같다.

```yaml title:"app-config.yaml"
auth:
  environment: development
  providers:
    microsoft:
      development:
        clientId: ${AZURE_CLIENT_ID}
        clientSecret: ${AZURE_CLIENT_SECRET}
        tenantId: ${AZURE_TENANT_ID}
        signIn:
          resolvers:
            - resolver: emailMatchingUserEntityProfileEmail
```

:::note

리졸버는 순서대로 시도되지만, `NotFoundError`를 던질 때만 건너뛴다.

:::

#### 인증 플러그인 모듈과 리졸버

위 예제에서 보았듯이 `auth-backend`와 `auth-backend-module`을 import해야 한다. 다음 절에서는 각 모듈과 그 리졸버를 정리한다.

다음 모듈은 모두 아래 공통 리졸버를 포함한다.

- [emailMatchingUserEntityProfileEmail](https://github.com/backstage/backstage/blob/5447cffd23cf00772988fb799ced0ec5e54efb2e/plugins/auth-node/src/sign-in/commonSignInResolvers.ts#L29)
- [emailLocalPartMatchingUserEntityName](https://github.com/backstage/backstage/blob/5447cffd23cf00772988fb799ced0ec5e54efb2e/plugins/auth-node/src/sign-in/commonSignInResolvers.ts#L54)

##### Atlassian

설정:

```ts title="packages/backend/src/index.ts"
const backend = createBackend();
/* highlight-add-start */
backend.add(import('@backstage/plugin-auth-backend'));
backend.add(import('@backstage/plugin-auth-backend-module-atlassian-provider'));
/* highlight-add-end */
```

추가 리졸버:

- [usernameMatchingUserEntityName](https://github.com/backstage/backstage/blob/5447cffd23cf00772988fb799ced0ec5e54efb2e/plugins/auth-backend-module-atlassian-provider/src/resolvers.ts#L33C16-L33C46)

##### GCP IAP(구글 아이덴티티 인식 프록시)

설정:

```ts title="packages/backend/src/index.ts"
const backend = createBackend();
/* highlight-add-start */
backend.add(import('@backstage/plugin-auth-backend'));
backend.add(import('@backstage/plugin-auth-backend-module-gcp-iap-provider'));
/* highlight-add-end */
```

추가 리졸버:

- [emailMatchingUserEntityAnnotation](https://github.com/backstage/backstage/blob/5447cffd23cf00772988fb799ced0ec5e54efb2e/plugins/auth-backend-module-gcp-iap-provider/src/resolvers.ts#L32C16-L32C49)

##### GitHub

설정:

```ts title="packages/backend/src/index.ts"
const backend = createBackend();
/* highlight-add-start */
backend.add(import('@backstage/plugin-auth-backend'));
backend.add(import('@backstage/plugin-auth-backend-module-github-provider'));
/* highlight-add-end */
```

추가 리졸버:

- [usernameMatchingUserEntityName](https://github.com/backstage/backstage/blob/5447cffd23cf00772988fb799ced0ec5e54efb2e/plugins/auth-backend-module-github-provider/src/resolvers.ts#L33C16-L33C46)

##### GitLab

설정:

```ts title="packages/backend/src/index.ts"
const backend = createBackend();
/* highlight-add-start */
backend.add(import('@backstage/plugin-auth-backend'));
backend.add(import('@backstage/plugin-auth-backend-module-gitlab-provider'));
/* highlight-add-end */
```

추가 리졸버:

- [usernameMatchingUserEntityName](https://github.com/backstage/backstage/blob/5447cffd23cf00772988fb799ced0ec5e54efb2e/plugins/auth-backend-module-gitlab-provider/src/resolvers.ts#L33C16-L33C46)

##### Google

설정:

```ts title="packages/backend/src/index.ts"
const backend = createBackend();
/* highlight-add-start */
backend.add(import('@backstage/plugin-auth-backend'));
backend.add(import('@backstage/plugin-auth-backend-module-google-provider'));
/* highlight-add-end */
```

추가 리졸버:

- [emailMatchingUserEntityAnnotation](https://github.com/backstage/backstage/blob/5447cffd23cf00772988fb799ced0ec5e54efb2e/plugins/auth-backend-module-google-provider/src/resolvers.ts#L33C16-L33C49)

##### Microsoft

설정:

```ts title="packages/backend/src/index.ts"
const backend = createBackend();
/* highlight-add-start */
backend.add(import('@backstage/plugin-auth-backend'));
backend.add(import('@backstage/plugin-auth-backend-module-microsoft-provider'));
/* highlight-add-end */
```

추가 리졸버:

- [emailMatchingUserEntityAnnotation](https://github.com/backstage/backstage/blob/5447cffd23cf00772988fb799ced0ec5e54efb2e/plugins/auth-backend-module-microsoft-provider/src/resolvers.ts#L33C16-L33C49)

##### oauth2

설정:

```ts title="packages/backend/src/index.ts"
const backend = createBackend();
/* highlight-add-start */
backend.add(import('@backstage/plugin-auth-backend'));
backend.add(import('@backstage/plugin-auth-backend-module-oauth2-provider'));
/* highlight-add-end */
```

추가 리졸버:

- [usernameMatchingUserEntityName](https://github.com/backstage/backstage/blob/5447cffd23cf00772988fb799ced0ec5e54efb2e/plugins/auth-backend-module-oauth2-provider/src/resolvers.ts#L33C16-L33C46)

##### oauth2 Proxy

설정:

```ts title="packages/backend/src/index.ts"
const backend = createBackend();
/* highlight-add-start */
backend.add(import('@backstage/plugin-auth-backend'));
backend.add(
  import('@backstage/plugin-auth-backend-module-oauth2-proxy-provider'),
);
/* highlight-add-end */
```

추가 리졸버:

- [forwardedUserMatchingUserEntityName](https://github.com/backstage/backstage/blob/5447cffd23cf00772988fb799ced0ec5e54efb2e/plugins/auth-backend-module-oauth2-proxy-provider/src/resolvers.ts#L27C16-L27C51)

##### Okta

설정:

```ts title="packages/backend/src/index.ts"
const backend = createBackend();
/* highlight-add-start */
backend.add(import('@backstage/plugin-auth-backend'));
backend.add(import('@backstage/plugin-auth-backend-module-okta-provider'));
/* highlight-add-end */
```

추가 리졸버:

- [emailMatchingUserEntityAnnotation](https://github.com/backstage/backstage/blob/5447cffd23cf00772988fb799ced0ec5e54efb2e/plugins/auth-backend-module-okta-provider/src/resolvers.ts#L34C16-L34C49)

##### Pinniped

설정:

```ts title="packages/backend/src/index.ts"
const backend = createBackend();
/* highlight-add-start */
backend.add(import('@backstage/plugin-auth-backend'));
backend.add(import('@backstage/plugin-auth-backend-module-pinniped-provider'));
/* highlight-add-end */
```

##### VMware Cloud

설정:

```ts title="packages/backend/src/index.ts"
const backend = createBackend();
/* highlight-add-start */
backend.add(import('@backstage/plugin-auth-backend'));
backend.add(
  import('@backstage/plugin-auth-backend-module-vmware-cloud-provider'),
);
/* highlight-add-end */
```

추가 리졸버:

- [vmwareCloudSignInResolvers](https://github.com/backstage/backstage/blob/5447cffd23cf00772988fb799ced0ec5e54efb2e/plugins/auth-backend-module-vmware-cloud-provider/src/resolvers.ts#L29C18-L29C44)

#### 사용자 정의 리졸버

공통 리졸버나 사용하는 인증 모듈에 포함된 리졸버로는 요구 사항을 충족하지 못할 수도 있다. 이럴 때는 사용자 정의 리졸버를 만들어야 한다. 인증 프로바이더 모듈을 가져오는 두 번째 import 대신 직접 만든 모듈을 제공한다.

```ts title="packages/backend/src/index.ts"
/* highlight-add-start */
export const authModuleGoogleProvider = createBackendModule({
  pluginId: 'auth',
  moduleId: 'googleProvider',
  register(reg) {
    reg.registerInit({
      deps: { providers: authProvidersExtensionPoint },
      async init({ providers }) {
        providers.registerProvider({
          providerId: 'google',
          factory: createOAuthProviderFactory({
            authenticator: googleAuthenticator,
            async signInResolver(info, ctx) {
              // 사용자 정의 리졸버 ...
            },
          }),
        });
      },
    });
  },
});
/* highlight-add-end */

const backend = createBackend();
/* highlight-add-start */
backend.add(import('@backstage/plugin-auth-backend'));
backend.add(authModuleGoogleProvider);
/* highlight-add-end */
```

#### 레거시 프로바이더 사용하기

모든 인증 프로바이더가 새 백엔드 시스템을 지원하도록 리팩터링된 것은 아니다. 사용하는 인증 프로바이더 모듈이 아직 없다면 레거시 헬퍼로 백엔드 인증 플러그인을 가져와야 한다.

```ts title="packages/backend/src/index.ts"
import { createBackend } from '@backstage/backend-defaults';
/* highlight-add-next-line */
import { legacyPlugin } from '@backstage/backend-common';
import { coreServices } from '@backstage/backend-plugin-api';

const backend = createBackend();
/* highlight-remove-next-line */
backend.add(import('@backstage/plugin-auth-backend'));
/* highlight-add-next-line */
backend.add(legacyPlugin('auth', import('./plugins/auth')));

backend.start();
```

> 모듈 마이그레이션 작업의 진행 상황은 [여기](https://github.com/backstage/backstage/issues/19476)에서 확인할 수 있다.

### 검색 플러그인

검색 플러그인의 기본 설치는 다음과 같다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

// 다른 플러그인...

/* highlight-add-start */
backend.add(import('@backstage/plugin-search-backend'));
/* highlight-add-end */
```

:::note

이 설치는 인덱스를 메모리에 저장하는 Lunr 검색 엔진을 사용한다.

:::

#### 검색 엔진

다음 절에서는 기본 lunr 엔진 말고 다른 검색 엔진을 추가하는 방법을 설명한다.

##### Postgres

Postgres 검색 엔진을 쓰는 검색 플러그인 설치는 다음과 같다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

// 다른 플러그인...

/* highlight-add-start */
backend.add(import('@backstage/plugin-search-backend'));
backend.add(import('@backstage/plugin-search-backend-module-pg'));
/* highlight-add-end */
```

##### Elasticsearch

Elasticsearch 검색 엔진을 쓰는 검색 플러그인의 기본 설치는 다음과 같다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

// 다른 플러그인...

/* highlight-add-start */
backend.add(import('@backstage/plugin-search-backend'));
backend.add(import('@backstage/plugin-search-backend-module-elasticsearch'));
/* highlight-add-end */
```

#### 검색 콜레이터

다음 절에서는 검색 콜레이터(collator, 검색 인덱싱 과정의 입력 소스)를 추가하는 방법을 설명한다.

##### 카탈로그

카탈로그 콜레이터를 쓰는 검색 플러그인의 기본 설치는 다음과 같다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

// 다른 플러그인...

/* highlight-add-start */
backend.add(import('@backstage/plugin-search-backend'));
backend.add(import('@backstage/plugin-search-backend-module-catalog'));
/* highlight-add-end */
```

##### TechDocs

TechDocs 콜레이터를 쓰는 검색 플러그인의 기본 설치는 다음과 같다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

// 다른 플러그인...

/* highlight-add-start */
backend.add(import('@backstage/plugin-search-backend'));
backend.add(import('@backstage/plugin-search-backend-module-techdocs'));
/* highlight-add-end */
```

### 권한 플러그인

권한 플러그인의 기본 설치는 다음과 같다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

// 다른 플러그인...

/* highlight-add-start */
backend.add(import('@backstage/plugin-permission-backend'));
backend.add(
  import('@backstage/plugin-permission-backend-module-allow-all-policy'),
);
/* highlight-add-end */
```

:::note

위 예제에는 모두 허용하는 기본 정책이 들어 있다. 원하는 동작이 아니라면 두 번째 줄을 추가하지 말고 아래 방법 중 하나를 검토한다.

:::

#### 사용자 정의 권한 정책

직접 만든 권한 정책을 추가하려면 다음과 같이 한다.

```ts
import { createBackendModule } from '@backstage/backend-plugin-api';
import {
  PolicyDecision,
  AuthorizeResult,
} from '@backstage/plugin-permission-common';
import {
  PermissionPolicy,
  PolicyQuery,
  PolicyQueryUser,
} from '@backstage/plugin-permission-node';
import { policyExtensionPoint } from '@backstage/plugin-permission-node/alpha';

class CustomPermissionPolicy implements PermissionPolicy {
  async handle(
    request: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    // TODO: 들어온 요청과 사용자를 검사해 필요에 따라 AuthorizeResult.ALLOW, AuthorizeResult.DENY, AuthorizeResult.CONDITIONAL을 반환하는 코드를 여기에 추가한다. 자세한 내용은 https://backstage.io/docs/permissions/writing-a-policy 문서를 참고한다

    return {
      result: AuthorizeResult.ALLOW,
    };
  }
}

const customPermissionBackendModule = createBackendModule({
  pluginId: 'permission',
  moduleId: 'custom-policy',
  register(reg) {
    reg.registerInit({
      deps: { policy: policyExtensionPoint },
      async init({ policy }) {
        policy.setPolicy(new CustomPermissionPolicy());
      },
    });
  },
});

const backend = createBackend();

// 다른 플러그인...

/* highlight-add-start */
backend.add(import('@backstage/plugin-permission-backend'));
backend.add(customPermissionBackendModule);
/* highlight-add-end */
```

### TechDocs 플러그인

TechDocs 플러그인의 기본 설치는 다음과 같다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

// 다른 플러그인...

/* highlight-add-start */
backend.add(import('@backstage/plugin-techdocs-backend'));
/* highlight-add-end */
```

### 쿠버네티스 플러그인

쿠버네티스 플러그인의 기본 설치는 다음과 같다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

// 다른 플러그인...

/* highlight-add-start */
backend.add(import('@backstage/plugin-kubernetes-backend'));
/* highlight-add-end */
```
