---
title: 백엔드 플러그인
slug: docs/backend-system/architecture/plugins
description: 백엔드 플러그인
sidebar:
  label: 플러그인
---

플러그인은 Backstage 백엔드의 실제 기본 기능을 제공한다. 각 플러그인은 다른 모든 플러그인과 완전히 독립적으로 동작하며, 네트워크 호출로만 서로 통신한다. 즉 플러그인 사이의 격리 수준이 높고, 각 플러그인을 별도의 마이크로서비스로 볼 수 있다. 기본 Backstage 프로젝트는 모든 플러그인을 하나의 백엔드에 설치하지만, 이 구성을 여러 백엔드로 나누어 각 백엔드에 플러그인을 하나 이상 둘 수도 있다.

## 플러그인 정의하기

플러그인은 `createBackendPlugin` 함수로 만들며, 보통 플러그인 패키지에서 내보내야 한다. 모든 플러그인에는 ID와 `register` 메서드가 있어야 한다. ID는 패키지 이름에서 `-backend` 접미사를 뺀 플러그인 ID와 일치해야 한다. 올바른 이름 패턴은 [별도 절](./08-naming-patterns.md)도 참고한다.

```ts
// plugins/example-backend/src/plugin.ts
import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';

export const examplePlugin = createBackendPlugin({
  pluginId: 'example',
  register(env) {
    env.registerInit({
      deps: {
        logger: coreServices.logger,
      },
      async init({ logger }) {
        logger.info('Hello from example plugin');
      },
    });
  },
});
```

`register` 콜백에 넘기는 `env` 객체에는 플러그인의 외부 표면을 선언하는 여러 메서드가 있다. `env.registerInit` 메서드는 백엔드가 시작할 때 실행할 초기화 함수를 등록한다. `deps` 인자로 서비스 의존성을 선언하고, `init` 콜백은 해석된 의존성이 담긴 객체를 받는다. 이 예제에서는 모든 Backstage 백엔드 플러그인이 쓸 수 있는 코어 서비스 중 하나인 로거 서비스에 대한 의존성을 선언한다. 코어 서비스 전체 목록과 서비스별 문서는 [코어 서비스 절](../core-services/01-index.md)을 참고한다. 물론 플러그인은 다른 라이브러리가 내보내는 서비스에도 의존할 수 있다.

`createBackendPlugin`의 반환값은 `examplePlugin`으로 내보낸다. 이는 실제 플러그인 인스턴스를 만드는 팩토리 함수다. 예를 들어 백엔드 인스턴스에 플러그인을 설치하려면 다음과 같이 한다.

```ts
import { examplePlugin } from 'backstage-plugin-example-backend';

backend.add(examplePlugin);
```

관례상 모든 플러그인 패키지는 플러그인 인스턴스를 패키지의 기본 내보내기로 내보내야 한다.

```ts
// plugins/example-backend/src/index.ts
export { examplePlugin as default } from './plugin.ts';
```

그러면 패키지를 참조하는 것만으로 백엔드 인스턴스에 플러그인을 설치할 수 있다.

```ts
backend.add(import('backstage-plugin-example-backend'));
```

플러그인을 사용자 정의할 수 있게 하려면 일반적으로 [정적 설정](../../conf/defining.md)을 쓰는 것이 좋다. 관례상 플러그인은 플러그인 ID와 같은 최상위 설정 키 아래에 설정을 둬야 한다. 예를 들어 예제 플러그인은 다음과 같이 설정할 수 있다.

```yaml
example:
  message: Welcome to the example plugin
```

정적 설정으로는 제약이 너무 큰 상황이라면 대신 플러그인에 익스텐션 포인트를 등록할 수 있다. 익스텐션 포인트는 [다음 절](./05-extension-points.md)에서 다룬다.

<a id="rules-of-plugins"></a>

## 플러그인 규칙

다음 규칙은 더 넓은 Backstage 플러그인 생태계에서 Backstage 플러그인을 운영 환경에 구성할 때 적용된다. `@backstage` 패키지 네임스페이스 아래에서 유지 관리하는 플러그인은 모두 이 규칙을 따라야 하며, 널리 배포되는 플러그인도 모두 이 규칙을 따르기를 권장한다.

개발이나 테스트 구성은 이 규칙의 예외다. 개발을 간소화하고 단순하게 유지하기 위해 지름길을 써도 된다.

### 스케일 가능

플러그인은 항상 수평으로 스케일할 수 있게 설계해야 한다. 즉 메모리에 상태를 두지 않거나, 여러 인스턴스에 그 상태를 복제해도 문제가 없게 해야 한다. 플러그인은 상태가 없거나, 데이터베이스 같은 외부 서비스에 상태를 저장해야 한다.

### 격리

플러그인은 절대 코드로 서로 직접 통신해서는 안 되며, 네트워크로만 통신할 수 있다. 다른 플러그인과 모듈이 쓸 외부 인터페이스를 노출하려는 플러그인은 [node-library](../../tooling/cli/02-build-system.md#package-roles) 패키지로 노출하기를 권장한다. 이 라이브러리는 플러그인을 호출하는 API 클라이언트 서비스나 그와 비슷한 구성 요소를 내보내야 한다.
