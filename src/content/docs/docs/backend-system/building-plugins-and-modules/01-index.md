---
title: 백엔드 플러그인과 모듈 만들기
slug: docs/backend-system/building-plugins-and-modules
description: 백엔드 시스템으로 백엔드 플러그인과 모듈 만들기
sidebar:
  label: 개요
---

이 절에서는 백엔드 [플러그인](../architecture/04-plugins.md)과
[모듈](../architecture/06-modules.md)을 직접 만드는 방법을 다룬다. 둘을 묶어
백엔드 <em>기능</em>이라고 부르기도 하며, 도입 조직이 자신의
[백엔드](../architecture/02-backends.md)에 추가하는 구성 요소다.

## 새 플러그인 만들기

이 가이드는 백엔드 프로젝트가 이미 설정되어 있다고 가정한다. 배포할 플러그인 하나만 개발하려는 경우에도, 패키지가 여러 개 필요해지는 일이 많으므로 표준 Backstage 모노레포 프로젝트에서 개발하기를 권장한다. 새 프로젝트를 설정하는 방법은 [시작하기](../../getting-started/index.md#prerequisites) 문서를 참고한다.

백엔드 플러그인을 만들려면 `yarn new`를 실행해 `backend-plugin`을 고르고 나머지 프롬프트를 채운다. 그러면 `plugins/<pluginId>-backend`에 새 패키지가 생기며, 이 패키지가 플러그인의 주 진입점이 된다.

## 플러그인

기본적인 백엔드 플러그인은 다음과 같은 모습이다.

```ts
// src/plugin.ts
import {
  createBackendPlugin,
  coreServices,
} from '@backstage/backend-plugin-api';
import { createExampleRouter } from './router';

export const examplePlugin = createBackendPlugin({
  pluginId: 'example',
  register(env) {
    env.registerInit({
      deps: {
        // 사용할 서비스에 대한 의존성을 선언한다
        logger: coreServices.logger,
        httpRouter: coreServices.httpRouter,
      },
      async init({
        // 위에서 요청한 서비스 인스턴스가 주입된다
        logger,
        httpRouter,
      }) {
        // 초기화를 수행하고 필요에 따라 서비스에 접근한다
        const example = createExampleRouter(logger);
        logger.info('Hello from example plugin');
        httpRouter.use(example);
      },
    });
  },
});

// src/index.ts
export { examplePlugin as default } from './plugin';
```

`plugin` 스코프 서비스에 의존하면 해당 플러그인 전용 인스턴스를 받는다.
위 예제에서는 사용하는 구현에 따라 로거가 메시지에 플러그인 ID를 태그로
붙이고, HTTP 라우터가 API 라우트 앞에 플러그인 ID를 붙일 수 있다.

플러그인과 관련 백엔드 시스템 항목의 이름과 ID를 정하는 방법은
[명명 패턴 문서](../architecture/08-naming-patterns.md)를 참고한다.

<a id="modules"></a>

## 모듈

백엔드 모듈은 [플러그인](../architecture/04-plugins.md)이나 다른 모듈에 기능을
더하거나 기존 동작을 바꾸는 데 쓴다. 모듈은 항상 확장 대상 플러그인이나 모듈과
같은 백엔드 인스턴스에 설치해야 하며, 한 번에 플러그인 하나와 그 플러그인의 모듈만 확장할 수 있다.
모듈은 플러그인이 등록한 [익스텐션 포인트](../architecture/05-extension-points.md)로 대상 플러그인이나 모듈과 상호 작용하고,
대상 플러그인의 [서비스](../architecture/03-services.md)에도 의존할 수 있다.
마지막 내용은 한 번 더 강조할 만하다. 주입되는 `plugin` 스코프 서비스는
대상 플러그인이 나중에 받을 서비스와 정확히 같다. 즉 모듈의 대상 `pluginId`
스코프로 만들어진다.

모듈은 대상 플러그인의 라이브러리 패키지(예: `@backstage/plugin-catalog-node`)가
내보낸 익스텐션 포인트에 의존하며, 플러그인 패키지 자체에 대한 의존성은 직접
선언하지 않는다. 직접 의존하면 플러그인 패키지가 중복 설치될 수 있기 때문이다.
반면 라이브러리 패키지의 중복 설치는 항상 지원되어야 한다.
다만 익스텐션 포인트가 있는 모듈은 보통 같은 패키지에서 익스텐션 포인트를
내보낸다. 이런 익스텐션 포인트는 대개 패키지 버전을 맞춰 둘 수 있는 내부
사용자 정의용이기 때문이다.

백엔드 모듈을 만들려면 `yarn new`를 실행해 `backend-module`을 고르고 나머지 프롬프트를 채운다. 그러면 `plugins/<pluginId>-backend-module-<moduleId>`에 새 패키지가 생긴다.

다음은 `catalogProcessingExtensionPoint`로 새 프로세서를 추가하는 모듈을
만드는 예다.

```ts
// src/module.ts
import { createBackendModule } from '@backstage/backend-plugin-api';
import { catalogProcessingExtensionPoint } from '@backstage/plugin-catalog-node';
import { MyCustomProcessor } from './MyCustomProcessor';

export const catalogModuleExampleCustomProcessor = createBackendModule({
  pluginId: 'catalog',
  moduleId: 'example-custom-processor',
  register(env) {
    env.registerInit({
      deps: {
        catalog: catalogProcessingExtensionPoint,
        logger: coreServices.logger,
      },
      async init({ catalog }) {
        catalog.addProcessor(new MyCustomProcessor(logger));
      },
    });
  },
});

// src/index.ts
export { catalogModuleExampleCustomProcessor as default } from './module';
```

모듈과 관련 백엔드 시스템 항목의 이름과 ID를 정하는 방법은
[명명 패턴 문서](../architecture/08-naming-patterns.md)를 참고한다.

상호 작용할 익스텐션 포인트를 `deps` 옵션에 넣으면서 동시에 로거 서비스에도
의존하고 있다는 점에 주목하자. 모듈을 초기화할 때는 익스텐션 포인트와 서비스에
구분 없이 의존할 수 있다. 모듈 구현에 필요하다면 여러 익스텐션 포인트에
한꺼번에 의존할 수도 있다.

모듈 패키지 하나에는 모듈 하나만 두어야 하지만, 그 모듈은 여러 익스텐션
포인트를 확장할 수 있다. 모듈은 설정을 사용해 특정 익스텐션을 조건부로 켜거나
끌 수도 있다. 이 패턴은 서로 관련된 익스텐션에만 써야 한다. 그렇지 않다면
자체 모듈을 둔 별도 모듈 패키지를 만드는 편이 낫다.

### HTTP 핸들러

모듈은 확장 대상 플러그인과 같은 서비스에 접근할 수 있으므로 자체 HTTP 핸들러도
등록할 수 있다. HTTP 서비스에 관한 자세한 내용은 [코어 서비스](../core-services/01-index.md)를 참고한다.
HTTP 핸들러를 등록할 때는 플러그인 자체나 다른 모듈과 나중에 충돌하지 않도록
주의해야 한다. 권장 명명 패턴은 핸들러를 `/modules/<module-id>` 경로 아래에
등록하는 것이다. 여기서 `<module-id>`는 모듈의 케밥 케이스 ID로, 예를 들면
`/modules/example-custom-processor/v1/validators`다. 표준 백엔드 설정에서는
전체 경로가
`<backendUrl>/api/catalog/modules/example-custom-processor/v1/validators`가 된다.

### 데이터베이스 접근

자체 마이그레이션을 수행하고 데이터베이스와 상호 작용하는 모듈도 마찬가지다.
이런 모듈은 대상 플러그인과 같은 논리 데이터베이스 인스턴스에서 실행되므로,
플러그인의 테이블 이름과 충돌할 위험이 없는 테이블 이름을 신중하게 골라야 한다. 권장 명명 패턴은 `<package
name>__<table name>`이다. 예를 들어 스케줄러 코어 서비스는 `backstage_backend_tasks__<table>`라는 이름의 테이블을 만든다. 예전에는 이 서비스가 `@backstage/backend-tasks`라는 패키지에 있었기 때문이다. 그 뒤로 구조가 조금 바뀌었지만 이 규칙의 흔적은 여전히 남아 있다. 기본 [`Knex` 마이그레이션 기능](https://knexjs.org/guide/migrations.html)을 쓴다면,
내부 기록용 마이그레이션 상태 테이블에도 비슷한 접두사를 붙여 플러그인 자체가
쓰는 주 테이블과 충돌하지 않게 하는 것이 좋다. 다음과 같이 하면 된다.

```ts
await knex.migrate.latest({
  directory: migrationsDir,
  tableName: 'backstage_backend_tasks__knex_migrations',
});
```

## 사용자 정의

플러그인과 모듈을 설정하고 사용자 정의하는 방법은 여러 가지다.

### 익스텐션 포인트

카탈로그 백엔드가 카탈로그 모듈에 엔티티 프로바이더를 추가로 주입하게 하는
것처럼, 모듈이 플러그인을 동적으로 설정하게 하려면 익스텐션 포인트 메커니즘을
쓰면 된다. 자세한 설명과 코드 예제는 [익스텐션 포인트 아키텍처 문서](../architecture/05-extension-points.md)에 있다. 다음은 플러그인에 익스텐션 포인트를
구현하는 더 간결한 예다.

```ts
import { createExtensionPoint } from '@backstage/backend-plugin-api';

// 익스텐션 포인트 인터페이스다. 모듈은 이 인터페이스로 플러그인과 상호 작용한다.
export interface ExamplesExtensionPoint {
  addExample(example: Example): void;
}

// 위 인터페이스를 캡슐화하는 익스텐션 포인트 참조다.
export const examplesExtensionPoint =
  createExtensionPoint<ExamplesExtensionPoint>({
    id: 'example.examples',
  });

// 다음은 플러그인이 익스텐션 포인트를 등록하고
// 다른 모듈이 등록한 기능을 사용하는 방법이다.
export const examplePlugin = createBackendPlugin({
  pluginId: 'example',
  register(env) {
    // 익스텐션 포인트 구현과 init 메서드 사이에서 데이터를 공유할 수 있다.
    const examples = new Array<Example>();

    // 플러그인 내부에 있는 익스텐션 포인트 구현을 등록한다.
    env.registerExtensionPoint(examplesExtensionPoint, {
      addExample(example) {
        examples.push(example);
      },
    });

    env.registerInit({
      deps: { logger: coreServices.logger },
      async init({ logger }) {
        // `examples`에 바로 접근할 수 있다
        logger.info(`The following examples have been registered: ${examples}`);
      },
    });
  },
});
```

이는 아주 흔한 유형의 익스텐션 포인트로, 모듈이 플러그인에서 사용할 기능을 등록할 기회를 준다. 이 경우 모듈은 example 플러그인이 사용할 example을 등록할 수 있다.

### 설정

플러그인이나 모듈은 앱 설정을 활용해 자체 내부 동작을 설정할 수 있다.
`coreServices.rootConfig`에 대한 의존성을 추가하고 거기서 값을 읽으면 된다.
이 패턴은 특히 환경마다 달라야 하는 사용자 정의에 잘 맞는다.

```ts
import { coreServices } from '@backstage/backend-plugin-api';

export const examplePlugin = createBackendPlugin({
  pluginId: 'example',
  register(env) {
    env.registerInit({
      deps: { config: coreServices.rootConfig },
      async init({ config }) {
        // 여기서 필요에 따라 현재 설정을 읽으면 된다. 예:
        const value = config.getOptionalString('example.value');
      },
    });
  },
});
```

사용자 정의 설정 옵션을 추가하기 전에 [설정 문서](../../conf/index.md)를 꼭 읽자. 특히 플러그인별 설정 스키마를 만드는 방법을 설명하는 [플러그인 설정 정의하기](../../conf/defining.md) 절을 참고한다.
