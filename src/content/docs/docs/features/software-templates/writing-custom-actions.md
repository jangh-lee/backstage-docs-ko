---
title: 사용자 정의 액션 작성
description: 직접 액션을 작성하는 방법
---

스캐폴더(Scaffolder)의 기능을 확장하고 싶다면 사용자 정의 액션을 작성하면 된다.
사용자 정의 액션은 [내장 액션](./builtin-actions.md)과 함께 쓸 수 있다.

<a id="streamlining-custom-action-creation-with-backstage-cli"></a>

## Backstage CLI로 사용자 정의 액션 만들기 간소화하기

Backstage CLI 덕분에 Backstage에서 사용자 정의 액션을 만들기가 그 어느 때보다 쉬워졌다. 이 도구는 준비 과정을
간소화해 주므로 액션 고유의 기능에 집중할 수 있다.

먼저 `yarn backstage-cli new` 명령으로 스캐폴더 모듈을 생성한다. 이 명령이 필요한
보일러플레이트 코드를 준비해 주므로 순조롭게 시작할 수 있다.

```sh
$ yarn backstage-cli new
? What do you want to create?
  web-library - A library package, exporting shared functionality for web environments
  node-library - A library package, exporting shared functionality for Node.js environments
  catalog-provider-module - An Entity Provider module for the Software Catalog
> scaffolder-backend-module - A module exporting custom actions for @backstage/plugin-scaffolder-backend
  frontend-plugin - A new frontend plugin
  backend-plugin - A new backend plugin
  backend-plugin-module - A new backend module that extends an existing backend plugin
(Move up and down to reveal more choices)
```

선택지가 나오면 아래 화살표 키로 `scaffolder-backend-module` 생성 옵션을 선택한다. 이렇게 하면 사용자 정의
액션의 탄탄한 기반이 만들어진다. 만들 모듈의 이름을 입력하면 CLI가 필요한 파일과 디렉터리
구조를 생성한다.

## 사용자 정의 액션 작성하기

명령을 실행하면 CLI가 새 스캐폴더 모듈이 담긴 디렉터리를 새로 만든다. 이 디렉터리가
사용자 정의 액션을 만드는 작업 디렉터리가 된다. 시작하는 데 필요한 파일과 보일러플레이트 코드가
모두 들어 있다.

함수에 `input`으로 전달한 내용으로 새 파일을 추가하는 간단한 액션을 만들어 보자. 생성된
디렉터리에서 `src/actions/example/example.ts` 파일을 찾는다. 이 파일과 함께 생성된 단위 테스트의 이름은
자유롭게 바꿔도 된다. 기존 플레이스홀더 코드를 다음과 같이 사용자 정의 액션 코드로 바꾼다.

```ts title="With Zod"
import { resolveSafeChildPath } from '@backstage/backend-plugin-api';
import { createTemplateAction } from '@backstage/plugin-scaffolder-node';
import fs from 'fs-extra';
import { type z } from 'zod/v3';

export const createNewFileAction = () => {
  return createTemplateAction({
    id: 'acme:file:create',
    description: 'Create an Acme file.',
    schema: {
      input: {
        contents: z => z.string({ description: 'The contents of the file' }),
        filename: z =>
          z.string({
            description: 'The filename of the file that will be created',
          }),
      },
    },

    async handler(ctx) {
      await fs.outputFile(
        resolveSafeChildPath(ctx.workspacePath, ctx.input.filename),
        ctx.input.contents,
      );
    },
  });
};
```

하나씩 살펴보자. `createNewFileAction`은 `createTemplateAction`을 반환하는
함수다. `TemplateAction`이 클로저로 감쌀 의존성을 전달하기에
좋은 위치다. 참고용으로
[내장 액션](https://github.com/backstage/backstage/blob/master/plugins/scaffolder-backend/src/scaffolder/actions/builtin)을
살펴보자.

`createTemplateAction`은 다음 항목을 지정하는 객체를 받는다.

- `id` - 사용자 정의 액션의 **고유** ID. 앞으로 `scaffolder-backend` 플러그인과 함께
  배포될 수 있는 내장 액션과 충돌하지 않도록 어떤 식으로든 네임스페이스를 붙이기를
  권장한다.
- `description` - 액션의 목적을 설명하는 선택 필드. `/create/actions`
  엔드포인트에 표시된다.
- `schema.input` - 함수 입력값의 `zod` 스키마 객체
- `schema.output` - 함수가 `ctx.output`으로 출력하는 값의 `zod` 스키마
  객체
- `handler` - 액션의 일부로 실제 실행되는 코드. 컨텍스트를 받는다

<a id="naming-conventions"></a>

### 이름 규칙

직접 만든 사용자 정의 액션이든 오픈 소스에 기여한 액션이든 이름을 일관되게 유지하도록 한다. 경험상
`:`로 구분하고 이름의 마지막 부분에 동사를 쓰는 방식이 잘 맞았다.
내장 액션은 `provider:entity:verb` 형식을 따르거나 최대한 이에 가깝게 맞춘다. 예를 들어
`github:actions:create`나 `github:repo:create`가 있다.

원한다면 위의 `acme:file:create`처럼 회사 이름을 네임스페이스로 써도 된다.

가능하면 이 액션들에는 `snake_case`나 `kebab-case`보다 `camelCase`를 쓴다. 그래야 템플릿 엔티티 정의를
읽고 쓰기가 더 편하다.

### TemplateExample 추가하기

TemplateExample은 사용자 정의 액션을 쓰는 여러 방법을 문서화하는 수단이다. 추가하면
Backstage 인스턴스의 [/create/actions](https://demo.backstage.io/create/actions) 경로에서 볼 수 있다. 액션 하나에
예제를 여러 개 두어 입력의 다양한 조합과 사용법을 보여 줄 수 있다.

#### TemplateExample 정의하기

다음은 `publish:github`에서 쓰는 TemplateExample 예시다. 소스 코드는
[GitHub](https://github.com/backstage/backstage/blob/master/plugins/scaffolder-backend-module-github/src/actions/github.examples.ts)에 있고,
[demo.backstage.io/create/actions](https://demo.backstage.io/create/actions#publish-github)에서 미리 볼 수 있다.

```ts title="With JSON Schema"
import { TemplateExample } from '@backstage/plugin-scaffolder-node';
import yaml from 'yaml';

export const examples: TemplateExample[] = [
  {
    description: 'Initializes a GitHub repository with a description.',
    example: yaml.stringify({
      steps: [
        {
          id: 'publish',
          action: 'publish:github',
          name: 'Publish to GitHub',
          input: {
            repoUrl: 'github.com?repo=repo&owner=owner',
            description: 'Initialize a git repository',
          },
        },
      ],
    }),
  },
  {
    description:
      'Initializes a GitHub repository with public repo visibility, if not set defaults to private',
    example: yaml.stringify({
      steps: [
        {
          id: 'publish',
          action: 'publish:github',
          name: 'Publish to GitHub',
          input: {
            repoUrl: 'github.com?repo=repo&owner=owner',
            repoVisibility: 'public',
          },
        },
      ],
    }),
  },
];
```

#### 사용자 정의 액션에 TemplateExample 등록하기

`createTemplateAction`을 호출할 때 `examples` 속성을 넣어 `TemplateExample`을
[등록](https://github.com/backstage/backstage/blob/master/plugins/scaffolder-backend-module-github/src/actions/github.ts#L126)하는
것도 중요하다.

```ts
return createTemplateAction({
  id: 'publish:github',
  description:
    'Initializes a git repository of contents in workspace and publishes it to GitHub.',
  examples,
  // ...액션 설정의 나머지 부분
});
```

#### TemplateAction 예제 테스트하기

예제 TemplateAction을 테스트할 수도 있다. 테스트 예시는
[GitHub](https://github.com/backstage/backstage/blob/master/plugins/scaffolder-backend-module-github/src/actions/github.examples.test.ts)에서 볼 수 있다.

### 컨텍스트 객체

액션 `handler`가 호출될 때 유일한 인자로 `context`가 전달된다.
구성은 다음과 같다.

- `ctx.baseUrl` - 템플릿이 있는 위치를 나타내는 문자열
- `ctx.checkpoint` - 이전 실행에서 이미 성공한 함수를 건너뛰어 [멱등 액션](https://github.com/backstage/backstage/tree/master/beps/0004-scaffolder-task-idempotency)을
  구현할 수 있게 한다. [태스크 복구](./configuration.md#task-recovery)와 함께 쓴다.
- `ctx.logger` - 액션 안에서 추가로 로그를 남길 때 쓰는 [LoggerService](../../backend-system/core-services/logger.md) 인스턴스
- `ctx.workspacePath` - 템플릿 실행의 작업 디렉터리를 나타내는 문자열
- `ctx.input` - 액션 정의의 `schema.input`에 지정한 `zod` 스키마와
  일치해야 하는 객체
- `ctx.output` - `schema.output`의 `zod` 스키마와 일치하는 출력을 설정할 때 호출하는
  함수. 예: `ctx.output('downloadUrl', myDownloadUrl)`
- `createTemporaryDirectory` - 실행기(runner) 어딘가에 임시 디렉터리를 만들어 주는
  함수. `workspacePath`를 어지럽히지 않고 파일을 저장할 수
  있다
- `ctx.metadata` - 템플릿 이름을 나타내는 `name` 필드가 담긴 객체. 나중에
  메타데이터 필드가 더 추가될 수 있다.

### 사용자 정의 액션에서 코어 서비스 사용하기

사용자 정의 액션에 `config`나 `cache` 같은 코어 서비스가 필요하면 의존성에서 가져와
사용자 정의 액션 함수에 전달할 수 있다.

```ts title="module.ts"
import {
  coreServices,
  createBackendModule,
} from '@backstage/backend-plugin-api';

...

env.registerInit({
  deps: {
    scaffolder: scaffolderActionsExtensionPoint,
    cache: coreServices.cache,
    config: coreServices.rootConfig,
  },
  async init({scaffolder, cache, config}) {
    scaffolder.addActions(
      customActionNeedingCacheAndConfig({cache: cache, config: config}),
    );
  })
```

<a id="using-checkpoints-in-custom-actions"></a>

### 사용자 정의 액션에서 체크포인트 사용하기

체크포인트를 쓰면 멱등 액션을 만들 수 있다. 예를 들면 다음과 같다.

```ts title="plugins/my-company-scaffolder-actions-plugin/src/vendor/my-custom-action.ts"
const res = await ctx.checkpoint?.({
  key: 'create.projects',
  fn: async () => {
    const projectStgId = createStagingProjectId();
    const projectProId = createProductionProjectId();

    return {
      projectStgId,
      projectProId,
    };
  },
});
```

체크포인트에는 스캐폴더 태스크 범위 안에서 고유한 키를 정의해야 한다. 실행 중에 태스크 엔진은
그 키의 체크포인트가 이미 실행됐는지 확인한다. 이미 실행됐고 그 실행이 성공했다면 콜백을
건너뛰고 저장된 값을 반환한다.

체크포인트의 반환 타입을 바꿀 때마다 ID도 바꾸기를 권장한다.
예를 들어 키에 버전이나 다른 표시를 넣을 수 있다(`create.projects` 대신
`create.projects.v1`).
같은 키를 유지한 채 영향을 받은 태스크를 다시 시작하면 이 체크포인트에서 실패한다.
캐시된 결과가 바뀐 반환 타입과 맞지 않기 때문이다.
키를 바꾸면 체크포인트의 캐시가 무효화된다.

## 커뮤니티 기여 액션

커뮤니티가 기여한 오픈 소스 액션 목록은 다음 방법으로 찾을 수 있다.

- [Backstage 플러그인 디렉터리](https://backstage.io/plugins/)에서 `scaffolder`로 필터링한다.
- [커뮤니티 플러그인 리포지터리](https://github.com/backstage/community-plugins)를 확인한다.
