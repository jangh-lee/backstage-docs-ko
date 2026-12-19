---
title: 백엔드 플러그인
description: 백엔드 플러그인 생성과 개발
---

:::caution[레거시 문서]

이 절은 레거시 플러그인 문서에 속한다. 이 페이지는 이미 새 백엔드 시스템 패턴을 설명하지만, 백엔드 플러그인 개발의 기준 문서는 [백엔드 플러그인과 모듈 만들기](../backend-system/building-plugins-and-modules/01-index.md)로 옮겨졌다.

:::

이 페이지는 Backstage 리포지터리에서 백엔드 플러그인을 만들고 관리하는 과정을 설명한다.

<a id="creating-a-backend-plugin"></a>

## 백엔드 플러그인 생성

Backstage 리포지터리 루트에서 다음 명령을 실행하고 `backend-plugin`을 선택하면 뼈대만 갖춘 새 백엔드 플러그인 패키지를 만들 수 있다.

```sh
yarn new
```

플러그인 이름을 입력하라는 안내가 나온다. 이 이름은 NPM 패키지 이름의 일부가 되는 식별자이므로, 짧게 짓고 소문자와 대시만 쓴다. 예를 들어 Carmen이라는 시스템과 통합하는 패키지라면 `carmen`이라고 짓는다. 전체 NPM 패키지 이름은 `new` 명령에 넘긴 다른 플래그와 루트 `package.json`의 `new` 명령 설정에 따라 `@internal/plugin-carmen-backend` 같은 형태가 된다.

플러그인을 만드는 데는 시간이 조금 걸리니 기다린다. 초기 설치와 빌드 명령도 알아서 실행하므로, 패키지는 바로 개발할 수 있는 상태가 된다. 패키지는 `plugins` 디렉터리 아래 새 폴더에 생기며, 이 예시에서는 `plugins/carmen-backend`다.

간단한 개발 용도라면 백엔드 플러그인을 독립 실행 모드로 시작할 수 있다. 다음과 같이 서비스를 처음 실행해 보자.

```sh
cd plugins/carmen-backend
yarn start
```

잠시 뒤 `Listening on :7007`이라는 메시지가 나온다. 다른 터미널 창에서 다음을 실행한다.

```sh
curl localhost:7007/api/carmen/todos
```

다음과 같은 응답이 나와야 한다.

```json
{
  "items": []
}
```

:::note

여기에 나온 라우트는 현재 백엔드 플러그인 템플릿의 기본값과 같다. 헬스 체크용 `/health` 엔드포인트가 필요하면 라우터에 직접 추가한다.

:::

## 백엔드 플러그인 개발

새로 만든 백엔드 플러그인은 앱 전체 관점에서 사실상 아무 일도 하지 않는다. 기본 의존성이 몇 개 있고, `src/service/router.ts`에서 Express 라우터를 노출한다. 여기서 라우트를 추가하고 실제 기능에 연결하기 시작한다. 하지만 Backstage 애플리케이션과 백엔드 어디에서도 이 라우터를 노출하지 않는다.

플러그인 라우터를 실제로 연결해 실행하려면 백엔드를 수정해야 한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @internal/plugin-carmen-backend@^0.1.0 # 플러그인의 package.json에 맞게 바꾼다
```

`packages/backend/src/index`를 다음과 같이 수정한다.

```ts
const backend = createBackend();

// ...

// highlight-add-next-line
backend.add(import('@internal/plugin-carmen-backend'));

// ...

backend.start();
```

백엔드를 시작한 뒤(예: 리포지터리 루트에서 `yarn start-backend` 실행) 백엔드에서 데이터를 가져올 수 있다.

```sh
# 여기에 /api가 추가로 붙는다는 점에 유의
curl localhost:7007/api/carmen/health
```

앞에서와 같이 `{"status":"ok"}`가 반환된다. 성공이다.

## 기본 보안

Backstage는 1.25부터 플러그인을 기본 보안(secure by default) 모델로 옮기기 시작했다. 플러그인으로 가는 네트워크 요청은 기본적으로 인증되지 않은 사용자를 허용하지 않는다는 뜻이다. 인증 없는 접근이 허용돼야 하는 위의 curl 요청을 좀 더 자세히 살펴보자.

실제로 호출되는 엔드포인트는 다음에 정의돼 있다.

```ts title="plugins/carmen-backend/src/service/router.ts"
export async function createRouter(
  options: RouterOptions,
): Promise<express.Router> {
  // ...

  // highlight-start
  router.get('/health', (_, response) => {
    logger.info('PONG!');
    response.json({ status: 'ok' });
  });
  // highlight-end

  // ...
  return router;
}
```

여기에는 인증 방식이 정의돼 있지 않고 라우트 이름과 응답 데이터만 있다. 인증은 플러그인 정의에서 처리하기 때문이다.

```ts title="plugins/carmen-backend/src/plugin.ts"
httpRouter.use(
  await createRouter({
    logger,
  }),
);
// highlight-start
httpRouter.addAuthPolicy({
  path: '/health',
  allow: 'unauthenticated',
});
// highlight-end
```

이렇게 하면 이 플러그인의 `/health` 엔드포인트로 오는 요청은 인증 없이 통과한다.

## 의존성 사용

새 백엔드에서는 의존성을 등록할 때 정적으로 정의하고, 초기화할 때 "주입(inject)"한다. 예시는 다음과 같다.

```ts title="plugins/carmen-backend/src/plugin.ts"

// highlight-start
deps: {
  httpRouter: coreServices.httpRouter,
  logger: coreServices.logger,
},
// highlight-end
// 그러면 options 프로퍼티로 이들을 사용할 수 있다!
// highlight-next-line
async init({ httpRouter, logger }) {
    // ...
},

```

`deps` 파라미터에 이름을 붙인 항목을 추가해 직접 의존성을 추가할 수 있다.

```ts
deps: {
  // highlight-next-line
  myDependency: coreServices.rootConfig,
},
```

그런 다음 플러그인 정의의 `init` 블록에서 참조해 접근한다.

```ts
async init({ myDependency }) {
   // ..
}
```

그러면 필요에 따라 이를 호출하거나 라우터에 넘길 수 있다.

Backstage는 `coreServices`를 여러 개 기본으로 제공한다. 자세한 내용은 [여기](../backend-system/core-services/01-index.md)를 참고한다.

## 데이터베이스 사용

Backstage 백엔드에는 SQL 데이터베이스에 접근하는 기능이 내장돼 있다. 영속성이 필요한 플러그인 대부분은 이 기능을 쓰므로, Backstage 운영자가 데이터베이스 요구 사항을 일관되게 관리할 수 있다.

`coreServices.database` 서비스에 의존성을 추가해 이 기능에 접근한다. [Knex](http://knexjs.org/) 커넥션 객체를 받는다.

```ts title="plugins/carmen-backend/src/plugin.ts"
deps: {
  // ...
  // highlight-next-line
  database: coreServices.database,
},
async init({
  // highlight-next-line
  database,
}) {
  // 이 클라이언트를 실제 플러그인 구현 코드에 넘긴다.
  // 예를 들면 다음과 비슷하다:
  const model = new CarmenDatabaseModel(database);
  httpRouter.use(
    await createRouter({
      // highlight-next-line
      model,
      logger,
    }),
  );
}
```

모든 플러그인의 데이터베이스 요구 사항은 `app-config.yaml`의 `backend.database` 설정 키 아래에서 설정한다. Backstage 운영자가 정한 규칙에 따라, 프레임워크가 논리 데이터베이스가 없을 때 뒤에서 자동으로 만들어 주기도 한다.

하지만 프레임워크는 데이터베이스 스키마 마이그레이션을 대신 처리해 주지 않는다. 메인 리포지터리의 내장 플러그인은 스키마 마이그레이션도 Knex 라이브러리로 관리하지만, 원하는 어떤 방식으로든 할 수 있다.

스키마 마이그레이션을 작성하고 데이터베이스에 SQL 쿼리를 실행하는 방법의 예시와 자세한 내용은 [Knex 라이브러리 문서](http://knexjs.org/)를 참고한다.

## 사용자 아이덴티티 사용

Backstage 백엔드는 사용자 아이덴티티에 접근하는 코어 서비스도 제공한다. `coreServices.httpAuth`와 `coreServices.userInfo` 의존성으로 접근할 수 있다.

```ts title="plugins/carmen-backend/src/plugin.ts"
deps: {
  // highlight-start
  httpAuth: coreServices.httpAuth,
  userInfo: coreServices.userInfo,
  // highlight-end
},
async init({
  // highlight-start
  httpAuth,
  userInfo,
  // highlight-end
}) {
  httpRouter.use(
    await createRouter({
      // highlight-start
      httpAuth,
      userInfo,
      // highlight-end
      logger,
    }),
  );
}
```

그러면 플러그인은 요청에서 아이덴티티를 추출할 수 있다.

```ts
export interface RouterOptions {
  logger: LoggerService;
  // highlight-start
  userInfo: UserInfoService;
  httpAuth: HttpAuthService;
  // highlight-end
}

export async function createRouter(
  options: RouterOptions,
): Promise<express.Router> {
  const { userInfo, httpAuth } = options;

  router.post('/me', async (req, res) => {
    const credentials = await httpAuth.credentials(req, {
      // 사용자가 아닌 쪽의 요청을 거부한다. 플러그인이 사용자
      // 아이덴티티에 접근해야 할 때만 쓴다. 대부분은 `httpAuth.credentials(req)`만 호출해도 충분하다
      allow: ['user'],
    });

    const user = await userInfo.getUserInfo(credentials);

    res.json({
      // 사용자의 카탈로그 엔티티 참조.
      userEntityRef: user.userEntityRef,

      // 이 사용자 또는 이 사용자가 속한 팀이 소유한 엔티티 목록.
      ownershipEntityRefs: user.ownershipEntityRefs,
    });
  });

  // ...
}
```
