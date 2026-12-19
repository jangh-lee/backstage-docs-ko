---
title: 실험적 기능
description: 현재 스캐폴더에서 쓸 수 있는 실험적 기능 안내
---

<a id="introduction"></a>

## 소개

이 절에서는 현재 스캐폴더(Scaffolder)에서 쓸 수 있는 실험적 기능에 관한 정보와 가이드를 다룬다. 이 기능은 아직 개발 중이어서 완전히 안정적이거나 완성되지 않았을 수 있고, 언제든 바뀔 수 있다는 점에 유의한다.

이 기능에 관한 피드백은 [Backstage Discord](https://discord.com/invite/MUpMjP2)에 남기거나 Backstage GitHub 리포지터리에 [이슈를 만들어](https://github.com/backstage/backstage/issues/new/choose) 남겨 주기 바란다.

<a id="retries-and-recovery"></a>

## 재시도와 복구

:::note[참고]

태스크 복구는 실험적 기능에서 안정 기능으로 승격되었다. 현재 설정 방법은 [태스크 복구 설정 문서](./configuration.md#task-recovery)를 참고한다.

워크스페이스 프로바이더 익스텐션 포인트는 여전히 알파 API다.

실험적 플래그(`EXPERIMENTAL_recoverTasks`, `EXPERIMENTAL_workspaceSerialization` 등)와 템플릿별 `EXPERIMENTAL_recovery` 필드는 대체 수단으로 아직 지원하지만 사용 중단(deprecated)되었으며, 향후 릴리스에서 제거된다.

:::

<a id="form-decorators"></a>

## 폼 데코레이터

폼 데코레이터를 쓰면 폼이 시크릿과 함께 `scaffolder-backend` 플러그인에 제출되기 전에 임의의 코드를 실행할 수 있다.

<a id="configuring-templates"></a>

#### 템플릿 설정하기

템플릿의 `spec`에 있는 `formDecorators` 키로 각 템플릿에서 실행할 데코레이터를 정의한다.

```yaml
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: my-template
spec:
  formDecorators:
    - id: mockDecorator
      input:
        test: something funky

  parameters: ...
  steps: ...
```

:::note
레거시 `EXPERIMENTAL_formDecorators` 필드는 아직 지원하지만 사용 중단되었다. 가능하면 `formDecorators`로 마이그레이션한다.
:::

<a id="creating-a-decorator"></a>

#### 데코레이터 만들기

`createScaffolderFormDecorator`로 데코레이터를 만들고 `FormDecoratorBlueprint`로 익스텐션으로 등록한다.

```ts
import { createScaffolderFormDecorator } from '@backstage/plugin-scaffolder-react/alpha';
import { githubAuthApiRef } from '@backstage/core-plugin-api';

const mockDecorator = createScaffolderFormDecorator({
  id: 'mockDecorator',
  schema: {
    input: {
      test: z => z.string(),
    },
  },
  deps: {
    githubApi: githubAuthApiRef,
  },
  decorator: async (
    { setSecrets, setFormState, input: { test } },
    { githubApi },
  ) => {
    const token = await githubApi.getAccessToken(['repo']);
    setFormState(state => ({ ...state, test }));
    setSecrets(state => ({ ...state, GITHUB_TOKEN: token }));
  },
});
```

<a id="installation-new-frontend-system"></a>

#### 설치(새 프론트엔드 시스템)

`FormDecoratorBlueprint`로 데코레이터를 익스텐션으로 등록한다.

```ts
import { FormDecoratorBlueprint } from '@backstage/plugin-scaffolder-react/alpha';

export const myDecoratorExtension = FormDecoratorBlueprint.make({
  name: 'my-decorator',
  params: {
    decorator: mockDecorator,
  },
});
```

그런 다음 앱이나 플러그인에 익스텐션을 설치한다.

<a id="installation-legacy-frontend-system"></a>

#### 설치(레거시 프론트엔드 시스템)

레거시 프론트엔드 시스템을 쓰는 앱에서는 `packages/app/src/apis.ts`의 유틸리티 API로 데코레이터를 제공한다.

```ts
createApiFactory({
  api: formDecoratorsApiRef,
  deps: {},
  factory: () =>
    DefaultScaffolderFormDecoratorsApi.create({
      decorators: [mockDecorator],
    }),
}),
```
