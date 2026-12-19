---
title: 템플릿 작성하기
description: 사용자 정의 소프트웨어 템플릿을 만드는 방법을 자세히 설명한다
---

간단한 `yaml` 정의로 나만의 템플릿을 만들 수 있다. 이 정의에는 템플릿과 그
메타데이터를 설명하는 내용, 템플릿에 필요한 입력 변수, 그리고 스캐폴딩 서비스가
실행할 액션 목록이 들어간다.

간단한 예시를 살펴보자.

```yaml
# v1beta3 버전에 주목한다
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
# 템플릿 자체에 대한 메타데이터
metadata:
  name: v1beta3-demo
  title: Test Action template
  description: scaffolder v1beta3 template demo
spec:
  owner: backstage/techdocs-core
  type: service

  # 프론트엔드에서 폼 입력과 함께 렌더링되는 단계
  parameters:
    - title: Fill in some steps
      required:
        - name
      properties:
        name:
          title: Name
          type: string
          description: Unique name of the component
          ui:autofocus: true
          ui:options:
            rows: 5
        owner:
          title: Owner
          type: string
          description: Owner of the component
          ui:field: OwnerPicker
          ui:options:
            catalogFilter:
              kind: Group
    - title: Choose a location
      required:
        - repoUrl
      properties:
        repoUrl:
          title: Repository Location
          type: string
          ui:field: RepoUrlPicker
          ui:options:
            allowedHosts:
              - github.com

  # 스캐폴더 백엔드에서 차례로 실행되는 단계
  steps:
    - id: fetchBase
      name: Fetch Base
      action: fetch:template
      input:
        url: ./template
        values:
          name: ${{ parameters.name }}
          owner: ${{ parameters.owner }}

    - id: fetchDocs
      name: Fetch Docs
      action: fetch:plain
      input:
        targetPath: ./community
        url: https://github.com/backstage/community/tree/main/backstage-community-sessions

    - id: publish
      name: Publish
      action: publish:github
      input:
        description: This is ${{ parameters.name }}
        repoUrl: ${{ parameters.repoUrl }}
        defaultBranch: 'main'

    - id: register
      name: Register
      action: catalog:register
      input:
        repoContentsUrl: ${{ steps.publish.output.repoContentsUrl }}
        catalogInfoPath: '/catalog-info.yaml'

  # 프론트엔드에서 쓰도록 잡과 함께 저장되는 출력
  output:
    links:
      - title: Repository
        url: ${{ steps['publish'].output.remoteUrl }}
      - title: Open in catalog
        icon: catalog
        entityRef: ${{ steps['register'].output.entityRef }}
```

이제 각 섹션이 무엇이고 어떤 일을 하는지 하나씩 뜯어보자.

## `spec.parameters` - `FormStep | FormStep[]`

`parameters`는 프론트엔드에서 순서대로 수정할 수 있는 템플릿 변수다. 프론트엔드에
여러 필드를 큰 목록 하나로 보여 주고 싶다면 `Step` 하나로 두면 되고, 스캐폴더
플러그인 프론트엔드에서 서로 다른 단계로 렌더링되도록 여러 단계로 나눌 수도 있다.

각 `Step`은 프론트엔드에서 어떻게 보일지 꾸밀 수 있는 몇 가지 기능이 더해진
`JSONSchema`다. 이 단계들은 이
[라이브러리](https://github.com/rjsf-team/react-jsonschema-form)에 크게 의존한다.
이 라이브러리에는 [훌륭한 문서](https://rjsf-team.github.io/react-jsonschema-form/docs/)와
예시를 직접 만져 볼 수 있는
[플레이그라운드](https://rjsf-team.github.io/react-jsonschema-form)가 있다.

이 라이브러리에는 `uiSchema`라는 옵션도 있는데, 우리는 이를 활용해 라이브러리에
전달하는 기존 `JSONSchema`와 합쳤다. 단계 정의에서 볼 수 있는 작은 `ui:*` 속성이
바로 그것이다.

예를 들어 플레이그라운드의 **simple** 예시는 다음과 같다.

```json
// jsonSchema:
{
  "title": "A registration form",
  "description": "A simple form example.",
  "type": "object",
  "required": [
    "firstName",
    "lastName"
  ],
  "properties": {
    "firstName": {
      "type": "string",
      "title": "First name",
      "default": "Chuck"
    },
    "lastName": {
      "type": "string",
      "title": "Last name"
    },
    "nicknames":{
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "telephone": {
      "type": "string",
      "title": "Telephone",
      "minLength": 10
    }
  }
}

// uiSchema:
{
  "firstName": {
    "ui:autofocus": true,
    "ui:emptyValue": "",
    "ui:autocomplete": "given-name"
  },
  "lastName": {
    "ui:emptyValue": "",
    "ui:autocomplete": "family-name"
  },
  "nicknames": {
    "ui:options":{
      "orderable": false
    }
  },
  "telephone": {
    "ui:options": {
      "inputType": "tel"
    }
  }
}
```

템플릿에서는 대략 다음과 같다.

```yaml
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: v1beta3-demo
  title: Test Action template
  description: scaffolder v1beta3 template demo
spec:
  owner: backstage/techdocs-core
  type: service

  parameters:
    - title: A registration form
      description: A simple form example.
      type: object
      required:
        - firstName
        - lastName
      properties:
        firstName:
          type: string
          title: First name
          default: Chuck
          ui:autofocus: true
          ui:emptyValue: ''
          ui:autocomplete: given-name
        lastName:
          type: string
          title: Last name
          ui:emptyValue: ''
          ui:autocomplete: family-name
        nicknames:
          type: array
          items:
            type: string
          ui:options:
            orderable: false
        telephone:
          type: string
          title: Telephone
          minLength: 10
          ui:options:
            inputType: tel
```

### BUI 테마의 배열 항목 제목

실험적 기능인 BUI 폼 테마를 사용하면 배열 카드는 항목 스키마의 `title` 뒤에 위치
번호를 붙여 **Service 1**처럼 제목을 만든다. 제목이 없으면 **Item 1**이 된다.
위치 번호 없이 정확한 제목을 쓰려면 `items` 안에 `ui:title`을 지정한다.

```yaml
services:
  type: array
  items:
    type: object
    title: Service
    ui:title: New service
    properties:
      name:
        type: string
```

이 제목은 표시 방식만 바꾸며, 제출되는 값은 바꾸지 않는다.

### 시크릿 사용하기

어떤 값을 시크릿으로 표시해 보호하고 REST 엔드포인트로 노출되지 않게 하고 싶을 수 있다. 내장된 `ui:field: Secret`을 사용하면 된다.

이 속성은 일반 파라미터처럼 정의할 수 있다. 다만 이 파라미터는 `${{ parameters.myKey }}`로 사용할 수 없고, 대신 `template.yaml`에서 `${{ secrets.myKey }}`를 사용해야 한다.

검토 단계에서 이 파라미터는 자동으로 가려진다.

```yaml
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: v1beta3-demo
  title: Test Action template
  description: scaffolder v1beta3 template demo
spec:
  owner: backstage/techdocs-core
  type: service

  parameters:
    - title: Authentication
      description: Provide authentication for the resource
      required:
        - username
        - password
      properties:
        username:
          type: string
          # 내장 Secret 필드 익스텐션을 사용한다
          ui:field: Secret
        password:
          type: string
          ui:field: Secret

  steps:
    - id: setupAuthentication
      action: auth:create
      input:
        # 이 값들을 참조할 때는 반드시 ${{ secrets.parameterName }}을 사용한다
        username: ${{ secrets.username }}
        password: ${{ secrets.password }}
```

템플릿의 `each` 단계 안에서도 시크릿을 사용할 수 있다.

```yaml
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: v1beta3-demo
  title: Test Action template
  description: scaffolder v1beta3 template demo
spec:
  owner: backstage/techdocs-core
  type: service

  parameters:
    - title: Authentication
      description: Provide authentication for the resource
      required:
        - service1
        - token1
        - service2
        - token2
      properties:
        service1:
          type: string
        token1:
          type: string
          ui:field: Secret
        service2:
          type: string
        token2:
          type: string
          ui:field: Secret

  steps:
    - id: setupAuthentication
      action: auth:create
      each:
        [
          {
            name: '${{ parameters.service1 }}',
            token: '${{ secrets.token1 }}',
          },
          {
            name: '${{ parameters.service2 }}',
            token: '${{ secrets.token2 }}',
          },
        ]
      input:
        name: ${{ each.value.name }}
        token: ${{ each.value.token }}
```

### 시크릿 스키마 정의하기

태스크를 만들 때 검증할 시크릿용 JSON Schema를 정의할 수 있다. UI 폼이 아니라 프로그래밍 방식으로(예: CI/CD 파이프라인이나 API 호출로) 시크릿을 전달할 때 유용하다. 이 스키마는 태스크 실행이 시작되기 전에 필수 시크릿이 제공되었는지 확인한다.

```yaml
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: publish-to-npm
  title: Publish to NPM
spec:
  owner: backstage/techdocs-core
  type: service

  # JSON Schema로 필수 시크릿을 정의한다
  secrets:
    schema:
      required:
        - NPM_TOKEN
      properties:
        NPM_TOKEN:
          type: string
          description: NPM authentication token for publishing

  parameters:
    - title: Package Details
      properties:
        packageName:
          type: string
          title: Package Name

  steps:
    - id: publish
      action: npm:publish
      input:
        packageName: ${{ parameters.packageName }}
        token: ${{ secrets.NPM_TOKEN }}
```

필수 시크릿 없이 태스크를 만들면 API는 내용을 설명하는 메시지와 함께 `400` 오류를 반환한다.

```json
{
  "errors": [
    {
      "message": "secrets.NPM_TOKEN is required"
    }
  ]
}
```

### 사용자 정의 단계 레이아웃

특정 단계에서 쓰는 폼의 기본 레이아웃이 요구에 맞지 않으면 직접 [사용자 정의 단계 레이아웃](./writing-custom-step-layouts.md)을 제공할 수 있다.

<a id="remove-sections-or-fields-based-on-feature-flags"></a>

### 기능 플래그에 따라 섹션이나 필드 제거하기

기능 플래그에 따라 템플릿의 섹션이나 개별 필드만 숨길 수 있다. 프로덕션 환경에서
실험적인 파라미터를 테스트하고 싶을 때 좋은 유스케이스다. 사용법을 보기 위해 다음
템플릿을 살펴보자.

```yaml
spec:
  type: website
  owner: team-a
  parameters:
    - name: Enter some stuff
      description: Enter some stuff
      backstage:featureFlag: experimental-feature
      properties:
        inputString:
          type: string
          title: string input test
        inputObject:
          type: object
          title: object input test
          description: a little nested thing never hurt anyone right?
          properties:
            first:
              type: string
              title: first
              backstage:featureFlag: nested-experimental-feature
            second:
              type: number
              title: second
```

`experimental-feature` 기능 플래그가 활성화되어 있으면 첫 번째 파라미터 필드 묶음이
표시된다. 스펙의 중첩된 속성도 마찬가지다. 이 기능을 쓰려면 템플릿에서
`backstage:featureFlag` 키를 사용해야 한다.

기능 플래그는 `spec.steps[].if`(단계/액션을 실행할지 정하는 조건)에서 사용할 수 없다. 대신 기능 플래그로 단계를 건너뛸 수 있게 하는 파라미터를 표시할 수 있다.

```yaml
spec:
  type: website
  owner: team-a
  parameters:
    - name: Enter some stuff
      description: Enter some stuff
      backstage:featureFlag: experimental-feature
      properties:
        skipStep:
          type: boolean
          title: Whether or not to skip a step.
          default: false
        restOfParameters:
          ...
  steps:
    - id: skipMe
      name: A step to skip if the feature flag is turned on and the user selects true
      action: debug:log
      if: ${{ parameters.skipStep }}
      input:
        message: |
        ...
```

### 파라미터 단계를 조건부로 표시하기

`spec.parameters`가 단계 배열이면 `when` 필드를 사용해 앞 단계의 값에 따라 단계 전체를 조건부로 표시하거나 숨길 수 있다. 클라우드 프로바이더별 설정처럼 입력에 따라 후속 설정이 달라질 때 유용하다.

프론트엔드 마법사와 백엔드 검증은 Nunjitsu로 `when` 조건을 평가한다. 이 필드는 `${{ }}` 구분자 문법을 사용하며 파라미터 값을 비교하는 표현식을 지원한다.

```yaml
spec:
  parameters:
    - title: Choose Cloud Provider
      properties:
        cloudProvider:
          type: string
          enum: [AWS, GCP, Azure]

    - title: AWS Configuration
      when: ${{ parameters.cloudProvider === 'AWS' }}
      properties:
        awsRegion:
          type: string

    - title: GCP Configuration
      when: ${{ parameters.cloudProvider === 'GCP' }}
      properties:
        gcpProjectId:
          type: string

    - title: Azure Configuration
      when: ${{ parameters.cloudProvider === 'Azure' }}
      properties:
        azureSubscriptionId:
          type: string
```

이 예시에서는 마법사에 선택한 프로바이더에 맞는 단계만 표시된다. 나머지 단계는 숨겨지고, 그 필드는 제출되는 파라미터에서 제외된다.

`when` 필드는 다음을 지원한다.

- **동등 비교:** `${{ parameters.field === 'value' }}`와 `${{ parameters.field !== 'value' }}`
- **참/거짓 판정:** `${{ parameters.field }}`는 `spec.steps`의 `if` 필드와 같은 규칙을 따른다. 빈 문자열, `0`, `false`, 빈 배열, 값이 없는 경우는 거짓이다. 객체는 비어 있어도 항상 참이므로, 대신 `${{ parameters.field | length }}`를 쓰거나 특정 속성을 확인한다
- **부정:** `${{ not parameters.field }}`
- **조건 결합:** `${{ parameters.enabled and parameters.count > 1 }}`
- **포함 여부와 내장 필터:** `${{ parameters.provider | lower in ["aws", "gcp"] }}`
- **불리언 값:** `when: true` 또는 `when: false`

파라미터 단계 조건에서는 사용자 정의 템플릿 필터와 전역 값을 쓸 수 없다. 조건이 유효하지 않으면 해당 단계는 계속 표시되고 파라미터 검증도 그대로 적용된다.

조건이 거짓으로 평가되어 단계가 숨겨지면, 그 단계에 이미 입력한 값은 보존되지만 `spec.steps`로 전달되는 최종 파라미터에서는 제외된다. 사용자가 돌아가서 앞의 답을 바꿔 단계가 다시 표시되면 이전에 입력한 값이 복원된다. 필터링은 중첩 필드와 배열 항목까지 따라가므로, 같은 객체 안의 표시되는 필드는 남겨 둔 채 숨겨진 필드만 제거할 수 있다. 표시되는 단계와 공유하는 필드는 유지되며, `additionalProperties`로 명시적으로 허용한 값도 마찬가지다. 로컬 `$ref` 참조는 각 파라미터 단계 스키마 안에서 해석된다. 참조를 해석할 수 없으면 값을 걸러 내지 않고 유지한다. `when` 조건에서 참조하는 필드는 앞쪽의 조건 없는 단계에서 검증해야 한다. `when` 조건은 백엔드에서 어떤 단계를 검증할지도 결정하므로, 그 필드 자체가 검증되지 않으면 사용자가 예상치 못하게 조건부 단계를 건너뛸 수 있다.

:::note
`when` 필드는 프론트엔드 마법사 단계의 표시 여부를 제어한다. JSON Schema의 `if`/`then`/`else` 키워드와 충돌하지 않도록 `spec.steps`의 `if` 필드와 다른 키워드를 사용한다.
:::

<a id="the-repository-picker"></a>

### 리포지터리 선택기

리포지터리 프로바이더를 더 쉽게 다룰 수 있도록 사용자 정의 선택기를 만들었다.
`string` 필드의 `uiSchema`에서 `ui:field` 옵션을 재정의해 사용한다. 이 선택기는
텍스트 입력 상자 대신 우리가 만든 사용자 정의 컴포넌트를 렌더링한다. 이 컴포넌트로
리포지터리 프로바이더를 고르고 프로젝트나 소유자, 리포지터리 이름을 쉽게 입력할 수
있다.

위의 전체 예시에서 별도 단계로 들어가 있으며, 대략 다음과 같다.

```yaml
- title: Choose a location
  required:
    - repoUrl
  properties:
    repoUrl:
      title: Repository Location
      type: string
      ui:field: RepoUrlPicker
      ui:options:
        allowedHosts:
          - github.com
```

`allowedHosts`에는 이 템플릿이 게시할 수 있도록 허용할 곳을 설정해야 한다.
`app-config.yaml`의 `integrations` 설정에 나열된 호스트라면 어느 것이든 된다.

`allowedHosts` 외에 `allowedOwners` 옵션을 설정하면 특정 사용자/그룹/네임스페이스가
소유한 리포지터리에만 게시하도록 템플릿을 제한할 수 있다. `allowedRepos` 옵션으로는
특정 리포지터리 이름 집합으로 범위를 더 좁힐 수 있다. 전체 예시는 다음과 같다.

```yaml
- title: Choose a location
  required:
    - repoUrl
  properties:
    repoUrl:
      title: Repository Location
      type: string
      ui:field: RepoUrlPicker
      ui:options:
        allowedHosts:
          - github.com
        allowedOwners:
          - backstage
          - someGithubUser
        allowedRepos:
          - backstage
```

`RepoUrlPicker`에서 쓸 수 있는 모든 `ui:options` 입력 prop 목록은 [여기](./ui-options-examples.md#repourlpicker)를 참고한다.

`RepoUrlPicker`는 `plugin-scaffolder`의 일부로 제공하는 사용자 정의 필드다.
[사용자 정의 필드 익스텐션 작성하기](./writing-custom-field-extensions.md)를 참고해
직접 사용자 정의 필드를 제공할 수도 있다.

<a id="using-the-users-oauth-token"></a>

#### 사용자의 `oauth` 토큰 사용하기

`RepoUrlPicker`를 필드 입력으로 쓰면 별도 설정 없이 얻는 편리한 기능이 하나 더 있다.
`ui:options` 아래에 몇 가지 옵션을 추가하면 `RepoUrlPicker`가 필요한 `repository`에
대한 사용자의 `oauth` 토큰을 가져오게 할 수 있다.

새 리포지터리를 만들거나 기존 리포지터리에서 작업을 수행하려 할 때 유용하다.

이 기능을 활용하는 샘플 템플릿은 다음과 같다.

```yaml
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: v1beta3-demo
  title: Test Action template
  description: scaffolder v1beta3 template demo
spec:
  owner: backstage/techdocs-core
  type: service

  parameters:
    ...

    - title: Choose a location
      required:
        - repoUrl
      properties:
        repoUrl:
          title: Repository Location
          type: string
          ui:field: RepoUrlPicker
          ui:options:
            # RepoUrlPicker에 전달할 수 있는 옵션이다
            requestUserCredentials:
              secretsKey: USER_OAUTH_TOKEN
              additionalScopes:
                github:
                  - workflow
            allowedHosts:
              - github.com
    ...

  steps:
    ...

    - id: publish
      name: Publish
      action: publish:github
      input:
        description: This is ${{ parameters.name }}
        repoUrl: ${{ parameters.repoUrl }}
        # 여기서 시크릿을 사용할 수 있다
        token: ${{ secrets.USER_OAUTH_TOKEN }}

    ...
```

위에서 보듯 `RepoUrlPicker`에 `requestUserCredentials` 객체가 추가로 전달된다. 이
객체는 반환된 `secret`을 `${{ secrets.secretName }}`으로 접근할 때 어떤 이름으로
저장할지 정의하며, 이 예시에서는 `USER_OAUTH_TOKEN`이다. 그리고 `publish:github`
액션에 `token`이라는 `input` 필드가 추가되어 있고, 여기서
`token: ${{ secrets.USER_OAUTH_TOKEN }}`처럼 `secret`을 사용할 수 있다.

사용자에게 `oauth` 토큰을 요청할 때 추가 스코프를 전달할 수도 있다. 템플릿을 여러
프로바이더에 게시할 수 있는 경우에 대비해 프로바이더별로 지정한다.

이 기능을 사용하려면 소스 코드 관리(SCM) 서비스에 맞는 [인증 프로바이더](../../auth/index.md#configuring-authentication-providers)와
[`ScmAuthApi`](../../auth/index.md#custom-scmauthapi-implementation)를 함께 설정해야 한다.

### 리포지터리 브랜치 선택기

리포지터리 선택기와 비슷하게, 자동 완성을 지원하는 브랜치 선택기가 있다. 전체 예시는 다음과 같다.

```yaml
- title: Choose a branch
  required:
    - repoBranch
  properties:
    repoBranch:
      title: Repository Branch
      type: string
      ui:field: RepoBranchPicker
      ui:options:
        requestUserCredentials:
          secretsKey: USER_OAUTH_TOKEN
```

자동 완성이 동작하려면 `requestUserCredentials` 객체를 전달해야 한다.
리포지터리 선택기도 사용 중이라면 그쪽의 이 부분을 그대로 복사하면 된다.
`requestUserCredentials` 객체의 자세한 내용은 [리포지터리 선택기](#the-repository-picker) 아래의 [사용자의 `oauth` 토큰 사용하기](#using-the-users-oauth-token) 절을 참고한다.

`RepoBranchPicker`에서 쓸 수 있는 모든 `ui:options` 입력 prop 목록은 [여기](./ui-options-examples.md#repobranchpicker)를 참고한다.

`RepoBranchPicker`는 `plugin-scaffolder`의 일부로 제공하는 사용자 정의 필드다.
[사용자 정의 필드 익스텐션 작성하기](./writing-custom-field-extensions.md)를 참고해
직접 사용자 정의 필드를 제공할 수도 있다.

### 리포지터리 소유자 선택기

리포지터리 선택기와 비슷하게, 자동 완성을 지원하는 소유자 선택기가 있다. 전체 예시는 다음과 같다.

```yaml
- title: Choose an owner
  required:
    - repoOwner
  properties:
    repoOwner:
      title: Repository Owner
      type: string
      ui:field: RepoOwnerPicker
      ui:options:
        host: github.com
        excludedOwners:
          - backstage
        requestUserCredentials:
          secretsKey: USER_OAUTH_TOKEN
```

자동 완성이 동작하려면 `requestUserCredentials`와 `host` 속성을 전달해야 한다. `requestUserCredentials` 객체의 자세한 내용은 [리포지터리 선택기](#the-repository-picker) 아래의 [사용자의 `oauth` 토큰 사용하기](#using-the-users-oauth-token) 절을 참고한다.

`RepoOwnerPicker`에서 쓸 수 있는 모든 `ui:options` 입력 prop 목록은 [여기](./ui-options-examples.md#repoownerpicker)를 참고한다.

`RepoOwnerPicker`는 `plugin-scaffolder`의 일부로 제공하는 사용자 정의 필드다.
[사용자 정의 필드 익스텐션 작성하기](./writing-custom-field-extensions.md)를 참고해
직접 사용자 정의 필드를 제공할 수도 있다.

### 로그인한 사용자 정보에 접근하기

템플릿을 작성하다 보면 템플릿을 실행하는 사용자에 접근해 프로필이나 카탈로그에 있는 사용자의 `Entity`에서 정보를 가져오고 싶을 때가 있다.

로그인 프로바이더를 활성화했고 카탈로그의 사용자를 가리키는 [로그인 리졸버](../../auth/identity-resolver.md)가 있다면 `${{ user.entity }}` 템플릿 표현식으로 카탈로그의 원본 엔티티에 접근할 수 있다.

카탈로그에 `User Entities`의 `spec.profile.email`을 기록하는 프로세서를 설정해 두었다면 특히 유용하다. 아래처럼 이 값을 참조해 액션에 전달할 수 있다.

```yaml
  steps:
    action: publish:github
    ...
    input:
        ...
        gitAuthorName: ${{ user.entity.metadata.name }}
        gitAuthorEmail: ${{ user.entity.spec.profile.email }}
```

`user.entity.metadata.annotations`에도 접근할 수 있으므로, 그 안에 다른 추가 정보를 저장해 두었다면 그것도 참조할 수 있다.

### 소유자 선택기

스캐폴더가 카탈로그에 새 컴포넌트를 추가하려면 그 컴포넌트의 소유자가 있어야 한다.
사용자가 스캐폴더 폼을 진행할 때 Backstage가 이미 알고 있는 사용자와 그룹 중에서
소유자를 고를 수 있으면 가장 좋다. `OwnerPicker`는 카탈로그에 이미 있는 그룹 및/또는
사용자 중에서 소유자를 고를 수 있도록 검색 가능한 목록을 만드는 사용자 정의 필드다.
두 `kind` 중 어느 것을(또는 둘 다) 나열할지는 `catalogFilter.kind` 옵션으로 지정한다.

```yaml
owner:
  title: Owner
  type: string
  description: Owner of the component
  ui:field: OwnerPicker
  ui:options:
    catalogFilter:
      kind: [Group, User]
```

`OwnerPicker`에서 쓸 수 있는 모든 `ui:options` 입력 prop 목록은 [여기](./ui-options-examples.md#ownerpicker)를 참고한다.

#### `catalogFilter`

`catalogFilter`를 사용하면 [카탈로그 API 필터](https://backstage.io/docs/features/software-catalog/software-catalog-api#filtering)를 무엇이든 사용해 엔티티 목록을 거를 수 있다.

예를 들어 `default` 네임스페이스의 사용자와 `github.com/team-slug` 어노테이션이 있는 그룹을 보여 주려면 다음과 같이 한다.

```yaml
catalogFilter:
  - kind: [User]
    metadata.namespace: default
  - kind: [Group]
    metadata.annotations.github.com/team-slug: { exists: true }
```

### 사용자 정의 검증 메시지

`errorMessage` 키워드로 사용자 정의 검증 메시지를 설정할 수 있으며, 형식은
[ajv-errors](https://github.com/ajv-validator/ajv-errors) 라이브러리와 같다. 이 라이브러리의 메시지 형식을 모두 지원한다. 메시지에는 `${/name}`처럼 폼 데이터 루트에서 시작하는 JSON 포인터로 필드 값을 넣을 수 있지만, `${0}` 같은 상대 포인터는 지원하지 않는다.

```yaml
parameters:
  - title: Fill in some steps
    required:
      - name
    properties:
      name:
        type: string
        pattern: '^[a-z0-9-]+$'
    errorMessage:
      required:
        name: 'Please enter a name'
      properties:
        name: 'Use only lowercase letters, digits and dashes'
```

## `spec.steps` - `Action[]`

`steps`는 이 템플릿에서 일어나게 할 작업의 배열이다. 모두 같은 표준 형식을 따른다.

```yaml
- id: fetchBase # 단계의 고유 id
  name: Fetch Base # 프론트엔드에 표시할 제목
  if: ${{ parameters.name }} # 선택 조건. 참이 아니면 이 단계를 건너뛴다
  each: ${{ parameters.iterable }} # 선택 반복 대상. 같은 단계를 여러 번 실행한다
  action: fetch:template # 호출할 액션
  input: # 액션 핸들러에 인자로 넘기는 입력
    url: ./template
    values:
      name: ${{ parameters.name }}
```

:::caution[액션 ID 이름 짓기]

사용자 정의 액션을 사용할 때는 템플릿 표현식 문제를 피하기 위해 **액션 ID에 camelCase를 사용한다**. 액션 ID에 대시가 있으면 `${{ steps.my-action.output.value }}` 같은 표현식이 기대한 값 대신 `NaN`을 반환한다.

`my-action` 대신 `myAction`을 쓰거나, 대괄호 표기법으로 출력에 접근한다. `${{ steps['my-action'].output.value }}`

:::

기본으로 제공하는 [내장 액션](./builtin-actions.md)을 살펴보거나,
[직접 사용자 정의 액션을 만들 수](./writing-custom-actions.md) 있다.

`each` 값은 배열이나 객체로 해석되어야 한다. 현재 반복 값은 `${{ each }}` 입력에서
사용할 수 있다.

예시:

```yaml
each: ['apples', 'oranges']
input:
  values:
    fruit: ${{ each.value }}
```

```yaml
each: [{ name: 'apple', count: 3 }, { name: 'orange', count: 1 }]
input:
  values:
    fruit: ${{ each.value.name }}
    count: ${{ each.value.count }}
```

`each`를 사용하면 반복된 단계의 출력은 각 반복의 출력을 모은 배열로 반환된다.

### 상태 확인 함수 - `always()`와 `failure()`

기본적으로 스캐폴더 실행 중 한 단계가 실패하면 이후 단계는 모두 건너뛰고 태스크는 실패로 표시된다. 템플릿이 외부 리소스(리포지터리, 클라우드 인프라, 배포)를 만든 뒤 나중 단계가 실패하면 그 리소스를 정리해야 하는 경우에는 이것이 문제가 될 수 있다.

상태 확인 함수를 쓰면 실패 후에도 어떤 단계를 실행할지 제어할 수 있다. 단계의 `if` 필드에서 `${{ ... }}` 템플릿 표현식 안에 사용한다.

| 함수    | 설명                                                                  |
| ----------- | ---------------------------------------------------------------------------- |
| `always()`  | 이전 단계의 성공이나 실패와 관계없이 항상 단계를 실행한다. |
| `failure()` | 이전 단계가 실패했을 때만 단계를 실행한다.                          |

이 함수들은 `${{ always() }}`나 `${{ failure() }}` 같은 템플릿 표현식으로 사용해야 한다.

어떤 단계가 실패한 뒤에는 스캐폴더가 `if` 표현식에서 이 상태 확인 함수 중 하나를 호출하는 이후 단계만 실행을 시도한다.

#### 사용법

```yaml
steps:
  - id: cleanup
    name: Cleanup Resources
    action: my:cleanup:action
    if: ${{ always() }}
```

#### 예시: 실패 시 정리

흔히 쓰는 패턴은 앞 단계에서 리소스를 만들고, 문제가 생겼을 때만 실행되는 정리
단계를 추가하는 것이다.

```yaml
steps:
  - id: create-repo
    name: Create Repository
    action: publish:github
    input:
      repoUrl: ${{ parameters.repoUrl }}

  - id: deploy
    name: Deploy to Kubernetes
    action: deploy:kubernetes
    input:
      manifest: ./k8s/deployment.yaml

  # 이전 단계가 실패했을 때만 실행된다. 리포지터리를 정리한다
  - id: cleanup-repo
    name: Delete Repository
    action: github:repo:delete
    if: ${{ failure() }}
    input:
      repoUrl: ${{ parameters.repoUrl }}

  # 항상 실행된다. 결과와 관계없이 감사 이벤트를 남긴다
  - id: audit
    name: Post Audit Event
    action: debug:log
    if: ${{ always() }}
    input:
      message: 'Scaffolder run completed for ${{ parameters.repoUrl }}'

  # 상태 확인 함수를 호출하지 않으므로 실패 후에는 실행되지 않는다
  - id: plain-truthy-condition
    name: Plain Truthy Condition
    action: debug:log
    if: ${{ true }}
    input:
      message: 'This step is skipped after a previous failure'
```

## 출력

각 단계는 잡이 끝난 뒤 스캐폴더 프론트엔드에서 쓸 수 있는 변수를 출력할 수 있다.
백엔드에서 생성된 엔티티로 가는 링크, 생성된 리포지터리로 가는 링크, Markdown 텍스트
블록 표시 같은 데 유용하다.

```yaml
output:
  links:
    - title: Repository
      url: ${{ steps['publish'].output.remoteUrl }} # 원격 리포지터리 링크
    - title: Open in catalog
      icon: catalog
      entityRef: ${{ steps['register'].output.entityRef }} # 카탈로그에 수집된 엔티티 링크
  text:
    - title: More information
      content: |
        **Entity URL:** `${{ steps['publish'].output.remoteUrl }}`
```

출력의 `links`와 `text` 항목은 단계 조건과 같은 문법의 선택적 `if` 조건을 지원한다. 조건이 거짓으로 평가된 항목은 출력에서 제외된다.

```yaml
output:
  links:
    - title: Repository
      url: ${{ steps['publish'].output.remoteUrl }}
    - if: ${{ parameters.enableCI === "Yes" }}
      title: CI Dashboard
      url: https://ci.example.com/${{ parameters.name }}
  text:
    - title: Summary
      content: |
        **Component:** `${{ parameters.name }}`
    - if: ${{ parameters.showDetails }}
      title: Details
      content: |
        **CI enabled:** ${{ parameters.enableCI }}
```

## 템플릿 문법

예시에서 `${{ }}`로 감싼 표현식을 보았을 것이다. 이는 템플릿의 여러 부분을 서로
연결하고 이어 붙이는 템플릿 문자열이다. `parameters` 섹션의 모든 폼 입력은 이 템플릿
문법으로 사용할 수 있다(예를 들어 `${{ parameters.firstName }}`은 파라미터의
`firstName` 값을 넣는다). 폼의 값을 여러 단계에 전달하고 입력 변수를 재사용할 때
아주 편리하다. 이 템플릿 문자열은 파라미터의 타입을 유지한다.

`${{ parameters.firstName }}` 패턴은 템플릿 파일 안에서만 동작한다.
UI에서 제공한 값을 코드에서 쓰려면 `${{ values.firstName }}` 패턴을 사용해야 한다.
또한 UI의 파라미터를 `fetch:template` 단계의 입력으로 전달해야 한다.

```yaml
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: v1beta3-demo
  title: Test Action
  description: scaffolder v1beta3 template demo
spec:
  owner: backstage/techdocs-core
  type: service
  parameters:
    - title: Fill in some steps
      required:
        - name
      properties:
        name:
          title: Name
          type: string
          description: Unique name of your project
        urlParameter:
          title: URL endpoint
          type: string
          description: URL endpoint at which the component can be reached
          default: 'https://www.example.com'
        enabledDB:
          title: Enable Database
          type: boolean
          default: false
  ...
  steps:
    - id: fetchBase
      name: Fetch Base
      action: fetch:template
      input:
        url: ./template
        values:
          name: ${{ parameters.name }}
          url: ${{ parameters.urlParameter }}
          enabledDB: ${{ parameters.enabledDB }}
```

그다음 내장 템플릿 액션을 사용한다면 코드에서 변수를 쓰기 시작할 수 있다.
[Nunjitsu](https://github.com/Rugvip/nunjitsu)가 지원하는 템플릿 태그와 함수도
사용할 수 있다. Nunjucks 문서의 문법을 쓰기 전에
[Nunjitsu 호환성 가이드](https://github.com/Rugvip/nunjitsu/blob/main/docs/compatibility.md)를
확인한다.

```bash
#!/bin/bash
echo "Hi my name is ${{ values.name }}, and you can fine me at ${{ values.url }}!"
{% if values.enabledDB %}
echo "You have enabled your database!"
{% endif %}
```

위의 `출력` 섹션에서 보았듯이 `actions`와 `steps`도 무언가를 출력할 수 있다. 그
출력은 `steps.$stepId.output.$property`로 가져올 수 있다.

액션에 정의된 모든 `inputs`와 `outputs`는 코드의 `JSONSchema` 부분에서 자세히 볼 수
있고, [내장 액션](./builtin-actions.md) 문서에서도 확인할 수 있다.

### 표현식 더 알아보기

템플릿의 `${{ }}` 구문은
[Nunjitsu 템플릿 엔진](https://github.com/Rugvip/nunjitsu)으로 평가된다. 이 엔진은
Nunjucks 문법의 일부를 집중적으로 지원한다. 일반적인 문법 참고 자료로는
[Nunjucks 템플릿 문서](https://mozilla.github.io/nunjucks/templating.html)를 보고,
지원하는 기능은
[Nunjitsu 호환성 가이드](https://github.com/Rugvip/nunjitsu/blob/main/docs/compatibility.md)에서
확인한다.

#### 단계 값의 타입이 정해지는 방식

`spec.steps`에서 템플릿 값의 타입은 작성 방식에 따라 달라진다.

- **`${{ }}` 표현식 하나**는 결과의 타입을 유지한다. 예를 들어 `${{ parameters.enabledDB }}`는 불리언을, `${{ parameters.tags }}`는 배열을 전달한다.
- **`{% %}` 블록 하나**는 불리언, 숫자, `null`, 배열, 객체를 출력하면 그대로 전달하고, 그 밖에는 문자열을 전달한다. 예를 들어 다음 `if`는 불리언 `true` 또는 `false`를 받으므로 단계가 예상대로 건너뛰어진다.

  ```yaml
  if: "{% if parameters.selection == 'new' %}true{% else %}false{% endif %}"
  ```

  블록 안의 표현식은 결과의 타입을 유지하므로 `{% if parameters.enabled %}${{ parameters.count }}{% endif %}`는 숫자를 전달한다. 블록이 아무것도 출력하지 않으면 값이 설정되지 않은 것처럼 생략된다.

- **그 밖의 경우**, 예를 들어 텍스트와 표현식을 섞은 경우(`v${{ parameters.version }}`)나 블록 앞뒤에 공백이 있는 경우는 문자열을 전달한다.

숫자를 출력하는 `{% %}` 블록은 형식을 유지하지 않으므로 `1.10`은 `1.1`이 된다. 버전 번호 같은 값을 문자열로 전달하려면 대신 `${{ }}` 표현식을 사용한다.

Backstage의 내장 템플릿 확장과 직접 사용자 정의 확장을 만드는 방법은
[템플릿 확장](./templating-extensions.md)에서 볼 수 있다.

## 템플릿 편집기

템플릿 작성은 대부분 반복적인 과정이다. 템플릿이 좋은 사용자 경험을 주고 예상대로 동작하는지 테스트해야 한다. 이 과정을 돕기 위해 스캐폴더에는 템플릿 편집기가 내장되어 있다. 실제 환경에서 데이터를 조회하며 템플릿을 테스트하고, 액션을 드라이 런(dry run) 모드로 실행해 결과를 확인할 수 있다.

템플릿 편집기에 접근하려면 템플릿 페이지의 컨텍스트 메뉴에서 "Template Editor"를 선택하거나 `{scaffolder-path}/edit` URL로 이동한다(예: 기본 라우트는 `/create/edit`).

![컨텍스트 메뉴](../../assets/software-templates/context-menu.png)

템플릿 편집기는 크게 세 부분으로 이루어진다.

1. **템플릿 디렉터리 불러오기**: 로컬 템플릿 디렉터리를 불러와 템플릿을 편집하고 실행해 볼 수 있다.
2. **템플릿 폼 편집**: 샘플 템플릿을 쓰거나 카탈로그에서 템플릿을 불러와 템플릿 폼을 미리 보고 편집한다.
3. **사용자 정의 필드 탐색기**: 설치된 사용자 정의 필드 익스텐션을 살펴보고 직접 써 본다.

### 템플릿 디렉터리 불러오기

로컬 파일 시스템에서 템플릿이 들어 있는 디렉터리를 불러와, 폼을 미리 보고 템플릿을 실행하면서 그 안의 파일을 편집할 수 있다.

![템플릿 편집기 디렉터리 불러오기](../../assets/software-templates/template-editor-load-dir.png)

오른쪽 폼을 채우고 `Create` 버튼을 누르면 템플릿이 드라이 런 모드로 실행되고, 결과는 화면 아래쪽에 나타나는 `Dry-run result` 서랍에 표시된다.

여기서 템플릿 실행으로 생긴 파일 시스템 결과와 실행된 각 액션의 로그를 모두 볼 수 있다.

![드라이 런 서랍 예시](../../assets/software-templates/template-editor-dry-run.png)

### 템플릿 폼 편집

템플릿 편집기의 축소판으로, 카탈로그에서 아무 템플릿이나 골라 사용자에게 보이는 폼을 조금 수정하며 변경 사항을 테스트할 수 있다.

이 폼에서 바꾼 내용은 템플릿에 저장되지 않는다는 점을 기억하자. 변경 사항을 테스트한 뒤 나중에 템플릿 파일에 직접 반영하기 위한 용도다.

### 사용자 정의 필드 탐색기

사용자 정의 필드 탐색기에서는 Backstage 인스턴스에 로드된 사용자 정의 필드를 골라 다양한 값과 설정을 테스트할 수 있다.

## 표시 설정

소프트웨어 템플릿의 `spec.presentation` 필드로 "Back", "Review", "Create" 버튼의 텍스트를 설정할 수 있다. 무언가를 "생성(Create)"하는 대신 "업데이트(Update)"하는 템플릿이 있을 수도 있다. 이 기능으로 필요에 맞게 버튼 텍스트를 바꿀 수 있다. 사용 예시는 다음과 같다.

```yaml
---
spec:
  owner: scaffolder/maintainers
  type: website
  presentation:
    buttonLabels:
      backButtonText: 'Return'
      createButtonText: 'Update'
      reviewButtonText: 'Verify'
```
