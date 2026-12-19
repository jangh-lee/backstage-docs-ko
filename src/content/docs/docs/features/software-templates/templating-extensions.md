---
title: 템플릿 익스텐션
description: 템플릿 익스텐션 시스템
---

Backstage 템플릿은 [Nunjitsu][]로 동작한다. Nunjitsu는 [Nunjucks][] 문법 중
필요한 일부만 지원하는 안전한 템플릿 엔진이다. 일반적인 문법은 Nunjucks 템플릿
문서를 참고하고, 지원하는 기능은
[Nunjitsu 호환성 가이드][nunjitsu compatibility guide]에서 확인한다.

# 템플릿 필터

[필터][filter]는 스캐폴더(Scaffolder) 템플릿을 렌더링하는 핵심 메커니즘으로,
익숙한 [파이프][piped] 방식으로 값을 변환하는 수단을 제공한다.
템플릿 필터는 스캐폴더 템플릿에서 데이터를 변환하고, 특정 정보를 추출하고,
여러 작업을 수행하도록 돕는 함수다.

## 내장 필터

Backstage는 다음과 같은 "내장" 템플릿 필터를 기본으로
제공한다(사용자 정의 필터를 직접 만들려면 뒤에 나오는 [사용자 정의 필터](#custom-filter) 절을 참고한다).

### parseRepoUrl

`parseRepoUrl` 필터는 리포지터리 URL을 `owner`, 리포지터리 이름(`repo`) 같은
구성 요소로 파싱한다.

**사용 예:**

```yaml
- id: log
  name: Parse Repo URL
  action: debug:log
  input:
    message: ${{ parameters.repoUrl | parseRepoUrl }}
```

- **입력**: `github.com?repo=backstage&owner=backstage`
- **출력**: "RepoSpec"([parseRepoUrl][] 참고)

### parseEntityRef

`parseEntityRef` 필터로 엔티티 참조에서 `kind`, `namespace`, `name` 같은
각 부분을 추출할 수 있다.

**사용 예**

1. 컨텍스트 없이

```yaml
- id: log
  name: Parse Entity Reference
  action: debug:log
  input:
    message: ${{ parameters.owner | parseEntityRef }}
```

- **입력**: `group:techdocs`
- **출력**: [CompoundEntityRef][]

1. 컨텍스트와 함께

```yaml
- id: log
  name: Parse Entity Reference
  action: debug:log
  input:
    message: ${{ parameters.owner | parseEntityRef({ defaultKind:"group", defaultNamespace:"another-namespace" }) }}
```

- **입력**: `techdocs`
- **출력**: [CompoundEntityRef][]

### pick

`pick` 필터로 객체에서 특정 속성(예: `kind`, `namespace`, `name`)을 선택할 수 있다.

**사용 예**

```yaml
- id: log
  name: Pick
  action: debug:log
  input:
    message: ${{ parameters.owner | parseEntityRef | pick('name') }}
```

- **입력**: `{ kind: 'Group', namespace: 'default', name: 'techdocs' }`
- **출력**: `techdocs`

### projectSlug

`projectSlug` 필터는 리포지터리 URL에서 프로젝트 슬러그를 생성한다.

**사용 예**

```yaml
- id: log
  name: Project Slug
  action: debug:log
  input:
    message: ${{ parameters.repoUrl | projectSlug }}
```

- **입력**: `github.com?repo=backstage&owner=backstage`
- **출력**: `backstage/backstage`

# 템플릿 전역 값

Nunjitsu는 강력한 필터 기능 외에도, 템플릿 표현식 컨텍스트에서 지정한
전역 참조에 접근할 수 있게 한다. Backstage는 스캐폴더 백엔드 플러그인으로 이 기능을
제공하며, 곧 실제 동작을 살펴본다.

# 템플릿 환경 사용자 정의

사용자 정의 플러그인으로 직접 만든 템플릿 익스텐션을 설치할 수 있다. 템플릿 익스텐션은
필터, 전역 함수, 전역 값을 어떻게든 조합한 것이다. 새 백엔드에서는 이를 위해
스캐폴더 플러그인 모듈을 쓴다. 기존 백엔드에서 쓰는 비슷한 방식은 뒤에서 살펴본다.

## Backstage CLI로 템플릿 익스텐션 모듈 만들기 간소화하기

Backstage CLI를 쓰면 Backstage에서 "템플릿 환경 사용자 정의" 모듈을 더 빨리
만들 수 있다.

먼저 `yarn backstage-cli new` 명령으로 스캐폴더 모듈을 생성한다. 이 명령이 필요한 보일러플레이트 코드를 준비해 주므로 순조롭게 시작할 수 있다.

```shell-session
$ yarn backstage-cli new
? What do you want to create?
  frontend-plugin - A new frontend plugin
  backend-plugin - A new backend plugin
❯ backend-plugin-module - A new backend module that extends an existing backend plugin
  plugin-web-library - A new web library plugin package
  plugin-node-library - A new Node.js library plugin package
  plugin-common-library - A new isomorphic common plugin package
  web-library - A library package, exporting shared functionality for web environments
```

선택지가 나오면 화살표 키로 `backend-plugin-module` 생성 옵션을 선택한다.
스캐폴더 백엔드를 확장하려는 것이므로, 확장할 플러그인의 ID를 물으면 `scaffolder`를 입력한다.
다음으로 모듈의 ID(이름)를 입력한다. 이 값은 `scaffolder-backend-module-` 접두사 뒤에 붙는다. 그러면 CLI가 필요한 파일과 디렉터리 구조를 생성한다. 예를 들면 다음과 같다.

```text
? Enter the ID of the plugin [required] scaffolder
? Enter the ID of the module [required] foo-bar
  templating    plugins/scaffolder-backend-module-foo-bar ✔
  backend       adding @internal/plugin-scaffolder-backend-module-foo-bar ✔
  executing     yarn install ✔
  executing     yarn lint --fix ✔

🎉  Successfully created backend-plugin-module
```

**디렉터리 구조**

```text
plugins
├── README.md
├── scaffolder-backend-module-foo-bar
│   ├── package.json
│   ├── README.md
│   └── src
│       ├── index.ts
│       └── module.ts
```

## 모듈 작성하기

CLI가 새 스캐폴더 모듈의 기본 구조를 생성했으면 이제 템플릿 익스텐션을
구현할 차례다. 여기서는 지원하는 익스텐션 유형을 하나씩 만드는 방법을
보여 준다.

핵심 작업은 `src/module.ts`에서 이루어진다. 먼저 `src/module.ts`에 다음 import를 추가해
관련 API 익스텐션 포인트(_**알파** 단계_)를 쓸 준비를 한다.

```ts
import { scaffolderTemplatingExtensionPoint } from '@backstage/plugin-scaffolder-node/alpha';
```

생성된 코드를 보면 모든 것이 `createBackendModule` 호출을 바탕으로 한다는 것을
알 수 있다. 이 호출은 컨텍스트를 정하는 최소한의 메타데이터를 받은 뒤
`register` 콜백을 지정한다. 여기서 이 콜백이 하는 일은 전달받은
`BackendModuleRegistrationPoints` 인자에 `registerInit`을 호출하는 것뿐이다.
지정한 `init` 함수에서 `scaffolderTemplatingExtensionPoint`를 쓸 수 있도록 이 호출을
다음과 같이 수정한다.

```ts
  register(reg) {
    reg.registerInit({
      deps: {
        ...,
        templating: scaffolderTemplatingExtensionPoint,
      },
      async init({
        ...,
        templating
        }) {
        ...
      };
    });
  };
```

이제 스캐폴더 템플릿 엔진을 확장할 준비가 됐다. 여기서는 편의상
모든 코드를 `module.ts`에 넣는다. 실제 플러그인 모듈의 구성은 상황에 맞게
판단한다.

<a id="custom-filter"></a>

### 사용자 정의 필터

이 인위적인 예제에서는 들어온 문자열 값에 주어진 부분 문자열이 지정한 횟수만큼
(최소한) 나타나는지 검사하는 필터를 추가한다. `init` 콜백에 코드를 추가하면
쉽게 정의할 수 있다.

```ts
async init({
  ...,
  templating,
}) {
  ...
  templating.addTemplateFilters({
    containsOccurrences: (arg: string, substring: string, times: number) => {
      let pos = 0;
      let count = 0;
      while (pos < arg.length) {
        pos = arg.indexOf(substring, pos);
        if (pos < 0) {
          break;
        }
        count++;
      }
      return count === times;
    },
  });
},
```

이것이 최소한의 형태로, 등록할 템플릿 필터 구현을 이름별로 담은 TypeScript `Record`다.
하지만 다른 구조를 쓰면 추가 메타데이터로 필터를 문서화할 수 있다. 이 기능을
쓰려면 먼저 새 import를 추가한다.

```ts
import { createTemplateFilter } from '@backstage/plugin-scaffolder-node/alpha';
```

그다음 `init` 구현에서 객체/레코드 대신 배열을 지정하도록
수정한다.

```ts
async init({
  ...,
  templating,
}) {
  ...
  templating.addTemplateFilters([
    createTemplateFilter({
      id: 'containsOccurrences',
      description: 'determine whether filter input contains a substring N times',
      filter: (arg: string, substring: string, times: number) => {
        let pos = 0;
        let count = 0;
        while (pos < arg.length) {
          pos = arg.indexOf(substring, pos);
          if (pos < 0) {
            break;
          }
          count++;
        }
        return count === times;
      },
    }),
  ]);
},
```

이렇게 해서 필터에 `description`을 추가했다. 템플릿 작성자는 이 설명으로
필터의 목적을 이해할 수 있다.

#### 스키마

필터 문서를 더 보강하기 위해, [Zod][] 스키마 선언 라이브러리를 쓰는 콜백으로
`schema`를 지정한다.

```ts
    createTemplateFilter({
      id: 'containsOccurrences',
      description: 'determine whether filter input contains a substring N times',
      schema: z =>
        z.function(
          z.tuple([
            z.string().describe('input'),
            z.string().describe('substring whose occurrences to find'),
            z.number().describe('number of occurrences to check for'),
          ]),
          z.boolean(),
        ),
      ...,
    }),
```

필터는 사실 함수이므로, 스키마 콜백에 전달된 파라미터로
[Zod 함수 스키마][zod-fn]를 생성해 스키마를 정의한다. 필터 함수에는 인자가
최소 하나 있어야 하며, 이 예제에는 인자가 두 개 더 있다. 그런데 필터의
구현 함수를 수정해 `times`를 선택 인자로 만들면 어떻게 될까? 코드는 다음과 같다.

```ts
    createTemplateFilter({
      id: 'containsOccurrences',
      ...,
      filter: (arg: string, substring: string, times?: number) => {
        if (times === undefined) {
          // 실제로는 필터를 구현하기보다 템플릿에서 전역 함수를 직접 호출하는 것으로 충분하다:
          return arg.includes(substring);
        }
        // 이후 원래 구현이 이어진다
        ...
      },
    }),
```

이 경우 `schema`도 수정해야 한다.

```ts
    createTemplateFilter({
      ...,
      schema: z =>
        z.function(
          z.tuple([
            z.string().describe('input'),
            z.string().describe('substring whose occurrences to find'),
            z
              .number()
              .describe('number of occurrences to check for')
              .optional(),
          ]),
          z.boolean(),
        ),
      ...,
    }),
```

#### 필터 예제 문서화

필터 문서에 예제를 넣으면 도움이 될 수 있다. 예제는 다음과 같이 지정한다.

```ts
    createTemplateFilter({
      ...,
      examples: [
        {
          description: 'Basic Usage',
          example: `\
- name: Contains Occurrences
  action: debug:log
  input:
    message: \${{ parameters.projectName | containsOccurrences('-', 2) }}
          `,
          notes: `\
- **Input**: \`foo-bar-baz\`
- **Output**: \`true\`
      `,
        },
        {
          description: 'Omitting Optional Parameter',
          example: `\
- name: Contains baz
  action: debug:log
  input:
    message: \${{ parameters.projectName | containsOccurrences('baz') | dump }}
          `,
          notes: `\
- **Input**: \`foo-bar\`
- **Output**: \`false\`
        `,
        },
      ],
    }),
```

### 사용자 정의 전역 함수

필터로 모델링하기에 적절하지 않은 함수가 생성한 값을 템플릿에서 써야 한다면,
Nunjitsu가 지원하는 [전역 함수][global-fn] 직접 호출을 쓸 수 있다. 예를 들어 `init`에 다음을 추가할 수 있다.

```ts
async init({
  ...,
  templating,
}) {
  ...
  templating.addTemplateGlobals({
    now: () => new Date().toISOString(),
  });
},
```

여기서는 전역으로 쓸 수 있는 함수로 타임스탬프를 얻는 간단한 메커니즘을 구현했다(JSON 호환
값이나 `undefined`만 전달할 수 있으므로 날짜/시간을 ISO 문자열로 모델링했다).

이번에도 전역 함수가 스스로를 문서화하도록 만들 수 있다. 다음을 import한다.

```ts
import {
  ...,
  createTemplateGlobalFunction,
} from '@backstage/plugin-scaffolder-node/alpha';
```

그다음 다음과 같이 수정한다.

```ts
  ...
  templating.addTemplateGlobals([
    createTemplateGlobalFunction({
      id: 'now',
      description:
        'obtain an ISO representation of the current date and time',
      fn: () => new Date().toISOString(),
    }),
  ]);
```

#### 스키마

전역 함수 스키마 선언은 템플릿 필터의 스키마 선언과
거의 같다.

```ts
    createTemplateGlobal({
      ...,
      schema: z => z.function().args().returns(z.string()),
      ...,
    }),
```

#### 전역 함수 예제 문서화

이것도 필터 예제와 같은 방식으로 동작한다.

```ts
    createTemplateGlobal({
      ...,
      examples: [
        {
          description: 'Obtain the current date/time',
          example: `\
- name: Log Timestamp
  action: debug:log
  input:
    message: Current date/time: \${{ now() }}
          `,
          // 이 예제에서는 선택 항목인 `notes`를 생략했다
        },
      ],
      ...,
    }),

```

### 사용자 정의 전역 값

또는 템플릿에서 간단한 JSON 값에 접근하게 해야 할 수도 있다. 이런 값은 다음과 같이
등록한다.

```ts
async init({
  ...,
  templating,
}) {
  ...
  templating.addTemplateGlobals({
    ...,
    preferredMetasyntacticIdentifier: 'foo',
  });
},
```

문서화하는 형태로 쓰면 다음과 같다.

```ts
async init({
  ...,
  templating,
}) {
  ...
  templating.addTemplateGlobals([
    ...,
    createTemplateGlobalValue({
      id: 'preferredMetasyntacticIdentifier',
      value: 'foo',
      description:
        'This description is as contrived as the global value it documents',
    }),
  ]);
},
```

## 레거시 백엔드 시스템에서 템플릿 익스텐션 등록하기

기존 Backstage 백엔드를 쓰는 사용자는 스캐폴더 백엔드 플러그인의 `createRouter` 함수
(보통 `packages/backend/src/plugins/scaffolder.ts`에서 호출한다)에 옵션을 지정해
템플릿 익스텐션을 등록할 수 있다.

- `additionalTemplateFilters` - 다음 중 하나
  - 필터 이름을 구현 함수에 매핑한 객체
  - 유틸리티 함수 `createTemplateFilter`가 반환한, 문서화된 템플릿 필터의
    배열
- `additionalTemplateGlobals` - 다음 중 하나
  - 전역 이름을 값이나 함수에 매핑한 객체
  - 유틸리티 함수 `createTemplateGlobalFunction`과 `createTemplateGlobalValue`가
    반환한, 문서화된 전역 함수와 값의 배열

[nunjitsu]: https://github.com/Rugvip/nunjitsu
[nunjitsu compatibility guide]: https://github.com/Rugvip/nunjitsu/blob/main/docs/compatibility.md
[nunjucks]: https://mozilla.github.io/nunjucks
[filter]: https://mozilla.github.io/nunjucks/templating.html#filters
[global-fn]: https://mozilla.github.io/nunjucks/templating.html#global-functions
[parseRepoUrl]: https://backstage.io/api/stable/functions/_backstage_plugin-scaffolder-node.index.parseRepoUrl.html
[CompoundEntityRef]: https://backstage.io/api/stable/types/_backstage_catalog-model.index.CompoundEntityRef.html
[Zod]: https://zod.dev/
[zod-fn]: https://zod.dev/?id=functions
[piped]: https://en.wikipedia.org/wiki/Pipeline_(Unix)#Pipelines_in_command_line_interfaces
