---
title: 새 인증 서비스로 마이그레이션
description: Backstage 백엔드 플러그인과 모듈이 새 인증 서비스를 쓰도록 마이그레이션하는 가이드
---

Backstage 백엔드 시스템의 인증 서비스는 1.24 릴리스에서 개편되었다. 여러 개선 사항 중에서도 Backstage 백엔드를 기본으로 보호하며, contrib의 [authenticate-api-requests.md](https://github.com/backstage/backstage/blob/9aac2b0d36bdb8095ea747fe5e5490cfea1c9f16/contrib/docs/tutorials/authenticate-api-requests.md) 가이드를 대체한다. 이 가이드는 기존 백엔드 설정과 백엔드 _플러그인과 모듈_이 새 인증 서비스를 쓰도록 마이그레이션하는 방법을 안내한다.

새 인증 서비스와 함께 들어온 변경 중 영향이 가장 큰 것은, 새 백엔드 시스템에서 실행되는 모든 플러그인이 사용자나 서비스로 인증되지 않은 요청을 기본으로 차단한다는 점이다. 이를 _기본 인증 정책_이라고 한다. 이번 업데이트에서 프로덕션에 영향을 주는 변경은 이것뿐이며, 백엔드 설치와 플러그인 양쪽에서 조치가 필요할 수 있다. 자세한 내용은 아래 각 절에서 설명한다.

## 백엔드 마이그레이션

이 새 서비스를 사용하려면 백엔드가 [새 백엔드 시스템](../backend-system/building-backends/01-index.md)을 사용해야 한다. 백엔드가 기존 시스템에서 실행 중이라면 [먼저 새 시스템으로 마이그레이션](../backend-system/building-backends/08-migrating.md)해야 한다.

백엔드에 [authenticate-api-requests.md](https://github.com/backstage/backstage/blob/9aac2b0d36bdb8095ea747fe5e5490cfea1c9f16/contrib/docs/tutorials/authenticate-api-requests.md)를 설치했다면 보통은 제거하고 새 인증 서비스를 쓰는 것이 좋다. 아직 바꾸고 싶지 않지만 Backstage 최신 릴리스로는 업그레이드하고 싶다면, 그대로 두고 다음 절에서 설명하는 대로 기본 인증 정책을 비활성화할 수도 있다.

### 기본 인증 정책 비활성화

기본으로 요청 인증을 강제하고 싶지 않다면 기본 인증 정책을 비활성화할 수 있다. 다음 설정을 사용한다.

```yaml
backend:
  auth:
    dangerouslyDisableDefaultAuthPolicy: true
```

이 기능은 이후 릴리스에서 제거될 예정이다. 가능한 한 빨리 새 인증 서비스로 마이그레이션해야 한다. 그렇지 않으면 토큰을 발급하는 서비스를 직접 지원해야 한다.

간단히 말해 이 설정은 자격 증명이 없는 요청도 백엔드의 플러그인으로 통과시킨다. 다만 그 요청은 여전히 인증되지 않은 요청으로 취급되며, 모든 플러그인 엔드포인트가 이를 받아들이는 것은 아니다. 이 설정의 영향에 관한 자세한 내용은 [인증 서비스 문서](../backend-system/core-services/auth.md)를 참고한다.

### 백엔드 마이그레이션하기

기본 인증 정책을 유지하려면 백엔드 자체를 마이그레이션하는 데 약간의 조치가 필요하다. 새 인증 서비스에 필요한 업데이트를 받으려면 모든 플러그인을 최신 버전으로 업그레이드한다. 내부 플러그인이나 모듈이 있다면 아래 플러그인 마이그레이션 절을 참고한다.

기본 인증 정책이 적용되면 로컬 개발 중에도 백엔드로 들어오는 요청이 인증되도록 해야 한다. 로컬 개발에 인증 프로바이더를 이미 쓰고 있다면 계속 써도 된다. 하지만 로컬 개발에서 `'guest'` 접근에 의존한다면 인증 백엔드에 새 게스트 프로바이더 모듈을 설치하기를 권장한다.

```sh
yarn --cwd packages/backend add @backstage/plugin-auth-backend-module-guest-provider
```

백엔드에 추가한다.

```ts title="packages/backend/src/index.ts"
// highlight-add-next-line
backend.add(import('@backstage/plugin-auth-backend-module-guest-provider'));
```

마지막으로 개발용 설정에 다음을 추가한다.

```yaml
auth:
  providers:
    guest: {}
```

게스트 프로바이더는 로컬 개발에서만 켜고 프로덕션에서는 켜지 않아야 한다. 기본적으로 프로덕션에서는 활성화되지 않지만 아예 피하는 것이 가장 좋다. 개발용 설정이 따로 없다면 프로덕션 설정에 다음을 추가한다.

```yaml
auth:
  providers:
    guest: null
```

개발 환경이 아닌 곳에서도 게스트 로그인을 켜고 싶다면 다음 설정 스니펫을 사용할 수 있다.

```yaml
auth:
  providers:
    guest:
      dangerouslyAllowOutsideDevelopment: true
```

게스트 인증에 필요한 설정은 이것으로 끝이다. `@backstage/core-components`의 기본 `SignInPage`는 게스트 프로바이더가 켜져 있으면 이를 감지해 사용한다.

기본 인증 정책은 새 백엔드 시스템에서 실행되는 모든 플러그인에 적용되므로, 개별 플러그인이 보호되는지 걱정할 필요는 없다. 아직 마이그레이션하지 않은 플러그인은 인증되지 않은 요청을 허용해야 하는 엔드포인트가 있어도 기본 인증 정책에 막힐 수 있다. 개별 플러그인에서 이 문제를 임시로 피하려면 [HTTP 라우터 서비스](../backend-system/core-services/http-router.md)로 필요한 정책을 추가하는 모듈을 플러그인에 설치할 수 있다.

사용자 정의 [아이덴티티](../backend-system/core-services/identity.md) 서비스나 [토큰 매니저](../backend-system/core-services/token-manager.md) 서비스 구현이 있다면 `@backstage/backend-common`의 `createLegacyAuthAdapters` 헬퍼로 이를 새 인증 서비스에 맞게 어댑트할 수 있다.

## 플러그인과 모듈 마이그레이션

이 부분은 백엔드 플러그인이나 모듈이 새 인증 API를 쓰도록 마이그레이션하는 방법을 안내한다. 크게 두 절로 나뉜다. 첫째는 새 백엔드 시스템용 플러그인에 필요한 인증 정책을 추가하는 것이고, 둘째는 새 인증 서비스를 쓰도록 마이그레이션하는 것이다. 첫 번째 단계가 더 급하며 플러그인이 새 백엔드 시스템에서 계속 동작하려면 필요할 수 있다. 두 번째 단계는 덜 급하며 기존 인증 서비스 지원이 제거될 때까지는 필요하지 않다.

### 인증 정책 추가

플러그인이 [새 백엔드 시스템](../backend-system/index.md)을 지원한다면 기본 인증 정책에 예외를 추가해야 할 수 있다. 플러그인이 인증되지 않은 요청이나 사용자 쿠키로 인증한 요청을 받아야 한다면 이를 위한 정책을 추가해야 한다. 이는 `httpRouter` 서비스로 한다. 예를 들어 다음은 `/health` 엔드포인트에 인증되지 않은 요청을 허용한다.

```ts
export default createBackendPlugin({
  pluginId: 'example',
  register(env) {
    env.registerInit({
      deps: {
        config: coreServices.rootConfig,
        logger: coreServices.logger,
        httpRouter: coreServices.httpRouter,
        auth: coreServices.auth,
        httpAuth: coreServices.httpAuth,
      },
      async init({ config, logger, httpRouter, auth, httpAuth }) {
        httpRouter.use(await createRouter({ config, logger, auth, httpAuth }));

        // highlight-add-start
        httpRouter.addAuthPolicy({
          path: '/health',
          allow: 'unauthenticated',
        });
        // highlight-add-end
      },
    });
  },
});
```

### 새 인증 서비스 사용

이 절의 목표는 플러그인 내부에서 기존 [아이덴티티](../backend-system/core-services/identity.md) 서비스와 [토큰 매니저](../backend-system/core-services/token-manager.md) 서비스 사용을 완전히 없애고, 새 [인증](../backend-system/core-services/auth.md) 서비스와 [HTTP 인증](../backend-system/core-services/http-auth.md) 서비스를 쓰는 것이다. 다만 기존 사용자의 설정이 깨지지 않도록 플러그인은 플러그인 환경에서 `identity`와 `tokenManager` 서비스를 선택적 의존성으로 계속 받을 수 있다.

플러그인이 현재 `identity`나 `tokenManager` 서비스에 의존하지 않거나 내부적으로 `DefaultIdentityClient`를 쓴다면 이 단계는 필요하지 않으며 더 할 일이 없다.

이 가이드는 플러그인이 기존 백엔드 시스템의 외부 API로 `createRouter` 패턴을 쓴다고 가정한다. 외부 API 노출 방식이 다르거나 다른 것이 더 있다면 같은 방식으로 다루되, 이 예시를 구현에 맞게 조정해야 할 수 있다.

#### 새 백엔드 시스템에서 의존성 갱신

플러그인이 새 백엔드 시스템을 지원한다면 마이그레이션의 첫 단계는 새 인증 서비스를 쓰도록 하는 것이다. 지금은 `AuthService`와 `HttpAuthService`를 모두 추가하지만, 결국 둘 중 하나만 필요할 수도 있다. 그런 경우 나머지 하나는 제거한다.

```ts
export default createBackendPlugin({
  pluginId: 'example',
  register(env) {
    env.registerInit({
      deps: {
        config: coreServices.rootConfig,
        logger: coreServices.logger,
        discovery: coreServices.discovery,
        httpRouter: coreServices.httpRouter,
        // highlight-remove-start
        identity: coreServices.identity,
        tokenManager: coreServices.tokenManager,
        // highlight-remove-end
        // highlight-add-start
        auth: coreServices.auth,
        httpAuth: coreServices.httpAuth,
        // highlight-add-end
      },
      async init({
        config,
        logger,
        discovery,
        httpRouter,
        // highlight-remove-start
        identity,
        tokenManager,
        // highlight-remove-end
        // highlight-add-start
        auth,
        httpAuth,
        // highlight-add-end
      }) {
        const router = await createRouter({
          config,
          logger,
          discovery,
          // highlight-remove-start
          identity,
          tokenManager,
          // highlight-remove-end
          // highlight-add-start
          auth,
          httpAuth,
          // highlight-add-end
        });
        httpRouter.use();
      },
    });
  },
});
```

플러그인이 현재 `identity`나 `tokenManager` 서비스에 의존하지 않아도 걱정할 필요 없으며, 해당 부분은 무시해도 된다. 다만 플러그인이 아직 `discovery` 서비스에 의존하지 않는다면, 앞으로 도입할 호환 계층에 필요하므로 이를 필수 의존성으로 추가해야 한다.

#### `createRouter`에서 새 인증 서비스 사용할 수 있게 하기

하위 호환을 유지하면서 새 인증 서비스를 플러그인 구현에서 쓸 수 있게 하려면 `@backstage/backend-common`의 `createLegacyAuthAdapters` 헬퍼를 사용한다. 이 헬퍼는 기존 인증 서비스와 새 인증 서비스를 모두 받아서 새 서비스의 구현을 반환한다. 새 서비스 구현을 주면 그대로 전달하며, 새 백엔드 시스템에서는 이렇게 동작해야 한다. 새 서비스를 주지 않으면 기존 서비스로 대체 구현을 만들고, 기존 서비스도 없으면 기존 서비스의 기본 구현으로 대체한다.

`createRouter` 함수에 이 변경을 적용하면 실제로는 다음과 같은 모습이 된다.

```ts
export interface RouterOptions {
  config: RootConfigService;
  logger: LoggerService;
  discovery: DiscoveryService;
  identity?: IdentityService;
  // highlight-add-start
  auth?: AuthService;
  httpAuth?: HttpAuthService;
  // highlight-add-end
}

export function createRouter(options: RouterOptions) {
  // highlight-add-next-line
  const { auth, httpAuth } = createLegacyAuthAdapters(options);

  // ... 나머지 구현
}
```

`createRouter` 함수가 `identity`나 `tokenManager` 서비스를 아직 받지 않는다면 이를 추가하지 **않아야** 한다. 마찬가지로 플러그인이 이 서비스 중 하나에 기본 구현을 쓰고 있다면 그 구현을 `createLegacyAuthAdapters`에 **반드시** 전달해야 한다. 두 제약 모두 플러그인이 이전과 같게 동작하도록 보장한다.

앞서 말했듯 구현에 `auth`와 `httpAuth`가 모두 필요하지는 않을 수 있다. 그렇다면 쓰지 않는 쪽은 라우터 옵션에서 제거한다.

#### 기존 인증 서비스 호출 바꾸기

`auth`와 `httpAuth` 서비스를 플러그인 구현에서 쓸 수 있게 되면, 남은 일은 `identity`와 `tokenManager` 서비스의 기존 사용을 바꾸는 것이다. 이 절에서는 기존 서비스의 가장 흔한 사용 방식을 살펴보고, 이를 새 서비스를 쓰도록 마이그레이션하는 방법을 설명한다.

##### 예시 1: 독립적인 서비스 간 요청 보내기

요청 경로에 속하지 않거나 상승된 권한이 필요한 서비스 간 요청용 새 서비스 토큰을 생성하려면 이전에는 다음과 같이 했다.

```ts
const { token } = await tokenManager.getToken();
```

새 인증 서비스로 같은 일을 하는 방법은 다음과 같다.

```ts
const { token } = await auth.getPluginRequestToken({
  onBehalfOf: await auth.getOwnServiceCredentials(),
  targetPluginId: '<plugin-id>', // e.g. 'catalog'
});
```

`onBehalfOf` 옵션은 요청에 사용할 자격 증명을 제공한다. 여기서는 플러그인 자신의 자격 증명을 쓰지만, 다른 곳에서는 들어오는 요청의 자격 증명을 전달하는 데도 쓰는 것을 볼 수 있다.

`targetPluginId`는 서비스 간 인증을 더 세밀하게 제어할 수 있도록 새로 추가된 필수 항목이다. 서비스 간 요청용 새 토큰을 생성할 때는 이제 요청을 보낼 대상 플러그인의 ID를 지정해야 한다.

##### 예시 2: 들어오는 요청의 자격 증명 전달

들어오는 요청에서 자격 증명을 읽는 코드는 보통 다음과 같았다.

```ts
router.get('/example/:entityRef', async (req, _res) => {
  const token = getBearerTokenFromAuthorizationHeader(
    req.header('authorization'),
  );

  // 토큰을 사용하는 후속 호출. 예를 들어 카탈로그 클라이언트를 사용한다.
  const entity = await catalogClient.getEntityByRef(req.params.entityRef, {
    token,
  });

  // 또는 권한을 평가하기 위해 토큰을 전달한다.
  await permissions.authorize(
    [{ permission: examplePermission, resourceRef: entityRef }],
    { token },
  );
});
```

새 인증 서비스는 사용자 토큰과 서비스 토큰을 업스트림 요청에 그대로 전달하지 않도록 일부러 이 과정에 단계를 하나 더 추가했다. 이제는 먼저 들어오는 요청에서 자격 증명을 추출하고, 그 자격 증명으로 업스트림 요청용 새 토큰을 생성한다.

새 인증 서비스를 쓰면 위 예시는 다음과 같다.

```ts
router.get('/example/:entityRef', async (req, _res) => {
  const credentials = await httpAuth.credentials(req);

  // 카탈로그 클라이언트는 현재 토큰만 받으며, 앞으로 자격 증명을 직접 받도록
  // 업데이트될 예정이다.
  // 지금은 카탈로그 클라이언트에 전달할 새 토큰을 발급해야 한다.
  const { token } = await auth.getPluginRequestToken({
    onBehalfOf: credentials,
    targetPluginId: 'catalog',
  });
  const entity = await catalogClient.getEntityByRef(req.params.entityRef, {
    token,
  });

  // 권한 서비스는 자격 증명을 직접 받는다.
  await permissions.authorize(
    [{ permission: examplePermission, resourceRef: entityRef }],
    { credentials },
  );
});
```

위 `permissions` 호출이 동작하려면 플러그인이 `PermissionEvaluator` 대신 `@backstage/backend-plugin-api`의 `PermissionsService`에 의존하도록 업데이트해야 한다.

일반적인 패턴으로, 플러그인을 리팩터링해 `BackstageCredentials` 객체를 가능한 한 멀리 전달하고 토큰은 사용하기 직전에만 생성하는 것이 좋다.

##### 예시 3: 요청에서 사용자 아이덴티티 가져오기

들어오는 요청에서 사용자 아이덴티티를 가져오려면 이전에는 `identity` 서비스를 사용했다.

```ts
router.get('/example/by-user', async (req, _res) => {
  const user = await identity.getIdentity({ request: req });

  if (!user) {
    throw new AuthenticationError();
  }

  console.log(`User ${user.identity.userEntityRef} is making a request`);
});
```

새 인증 서비스로 같은 일을 하는 방법은 다음과 같다.

```ts
router.get('/example/by-user', async (req, _res) => {
  const credentials = await httpAuth.credentials(req, { allow: ['user'] });

  console.log(
    `User ${credentials.principal.userEntityRef} is making a request`,
  );
});
```

위 코드에서 `credentials` 호출의 `allow` 옵션은 받아들이는 사용자 자격 증명의 범위를 좁히는 데 쓴다. 들어오는 요청이 사용자로 인증되지 않았다면 `credentials` 호출은 오류를 던진다.

기존 코드가 인증된 사용자를 필수로 요구하지 않고 있을 때만 사용한다면, 대신 `credentials` 호출에 `allow: ['user', 'service', 'none']`을 전달한 뒤 `credentials.principal.type`을 확인하면 된다.
