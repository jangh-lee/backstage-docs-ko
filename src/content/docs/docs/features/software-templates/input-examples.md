---
title: 입력 예제
description: 템플릿에서 쓸 수 있는 몇 가지 예제
---

이 페이지의 예제는 모두 설치한 Backstage의 <em>create/edit</em>에서 시험해 볼 수 있다.

모든 예제는 [react-jsonschema-form](https://rjsf-team.github.io/react-jsonschema-form/)을 기반으로 한다는 점을 기억해야 한다.

## 간단한 텍스트 입력

### 기본 검증이 있는 간단한 입력

`pattern`으로 입력을 검증할 수 있다. `pattern`은 입력이 일치해야 하는 정규 표현식이다.

```yaml
parameters:
  - title: Fill in some steps
    properties:
      name:
        title: Simple text input
        type: string
        description: Description about input
        maxLength: 8
        pattern: '^([a-zA-Z][a-zA-Z0-9]*)(-[a-zA-Z0-9]+)*$'
        ui:autofocus: true
        ui:help: 'Hint: additional description...'
```

#### 사용자 정의 검증 오류 메시지

이 예제는 `pattern` 검증이 실패할 때 보이는 오류 메시지를 사용자 정의하는 방법을 보여 준다.

```yaml
parameters:
  - title: Fill in some steps
    properties:
      name:
        title: Simple text input
        type: string
        description: Description about input
        maxLength: 8
        pattern: '^([a-zA-Z][a-zA-Z0-9]*)(-[a-zA-Z0-9]+)*$'
        ui:autofocus: true
        ui:help: 'Hint: additional description...'
    errorMessage:
      properties:
        name: '1-8 alphanumeric tokens (first starts with letter) delimited by -'
```

### 여러 줄 텍스트 입력

여러 줄 문자열을 넣어야 한다면 `ui:widget: textarea` 옵션을 쓸 수 있다. 한 줄 입력 대신 텍스트 영역 입력이 만들어진다.

```yaml
parameters:
  - title: Fill in some steps
    properties:
      multiline:
        title: Text area input
        type: string
        description: Insert your multi line string
        ui:widget: textarea
        ui:options:
          rows: 10
        ui:help: 'Hint: Make it strong!'
        ui:placeholder: |
          apiVersion: backstage.io/v1alpha1
            kind: Component
            metadata:
              name: backstage
            spec:
              type: library
              owner: CNCF
              lifecycle: experimental
```

## 배열 옵션

### 사용자 정의 제목이 있는 배열

아래 예제에서 사용자는 `enum` 값 대신 `enumNames`를 보게 되므로 읽기가 더 쉽다.

```yaml
parameters:
  - title: Fill in some steps
    properties:
      volume_type:
        title: Volume Type
        type: string
        description: The volume type to be used
        default: gp2
        enum:
          - gp2
          - gp3
          - io1
          - io2
          - sc1
          - st1
          - standard
        enumNames:
          - 'General Purpose SSD (gp2)'
          - 'General Purpose SSD (gp3)'
          - 'Provisioned IOPS (io1)'
          - 'Provisioned IOPS (io2)'
          - 'Cold HDD (sc1)'
          - 'Throughput Optimized HDD (st1)'
          - 'Magnetic (standard)'
```

### 다중 선택 목록

간단한 다중 선택 목록이다.

```yaml
parameters:
  - title: Fill in some steps
    properties:
      name:
        title: Select environments
        type: array
        items:
          type: string
          enum:
            - production
            - staging
            - development
        uniqueItems: true
        ui:widget: checkboxes
```

### 다른 타입을 담는 배열

아래 예제는 사용자 정의 객체의 배열을 만든다. 항목을 하나 추가하면 "How are you?", "Is it sunny?", "Anything else?" 세 필드가 담긴 객체가 보인다.

```yaml
parameters:
  - title: Fill in some steps
    properties:
      arrayObjects:
        title: Array with custom objects
        type: array
        minItems: 0
        ui:options:
          addable: true
          orderable: true
          removable: true
        items:
          type: object
          properties:
            array:
              title: How are you?
              type: string
              default: good
              enum:
                - good
                - okay
                - great
            flag:
              title: Is it sunny?
              type: boolean
              ui:widget: radio
            someInput:
              title: Anything else?
              type: string
```

## 불리언 옵션

### 불리언

폼에 간단한 체크박스를 추가한다. 값은 `true` 또는 `false`이다.

```yaml
parameters:
  - title: Fill in some steps
    properties:
      name:
        title: Checkbox boolean
        type: boolean
```

### 불리언 예/아니요 옵션

이 예제는 체크박스 대신 `Yes` 또는 `No` 옵션이 있는 라디오 버튼을 쓰는 방법을 보여 준다.

```yaml
parameters:
  - title: Fill in some steps
    properties:
      name:
        title: Yes or No options
        type: boolean
        ui:widget: radio
```

### 불리언 다중 옵션

옵션이 서로 다른 체크박스를 여러 개 만들 수 있다. 아래 예제는 켜거나 끌 수 있는 기능 목록을 만드는 방법을 보여 준다.

```yaml
parameters:
  - title: Fill in some steps
    properties:
      name:
        title: Select features
        type: array
        items:
          type: string
          enum:
            - 'Enable scraping'
            - 'Enable HPA'
            - 'Enable cache'
        uniqueItems: true
        ui:widget: checkboxes
```

## 마크다운 텍스트 블록

폼 안에 마크다운 텍스트 블록을 렌더링할 수 있다. 사용자에게 도움말이나 안내를 덧붙일 때 유용하다.

```yaml
parameters:
  - title: Fill in some steps
    properties:
      markdown:
        type: 'null' # 따옴표로 감싸야 한다
        description: |
          ## Markdown Text Block

          Standard markdown formatting is supported including *italics*, **bold** and [links](https://example.com)

          * bullet 1
          * bullet 2
```

## 파라미터를 단계의 조건으로 쓰기

파라미터 값에 따라 단계를 조건부로 실행할 수 있다. 아래 예제는 `environment` 파라미터 값에 따라 단계를 실행한다.

```yaml
- name: Only development environments
  if: ${{ parameters.environment === "staging" or parameters.environment === "development" }}
  action: debug:log
  input:
    message: 'development step'

- name: Only production environments
  if: ${{ parameters.environment === "prod" or parameters.environment === "production" }}
  action: debug:log
  input:
    message: 'production step'

- name: Non-production environments
  if: ${{ parameters.environment !== "prod" and parameters.environment !== "production" }}
  action: debug:log
  input:
    message: 'non-production step'
```

## 파라미터를 필드의 조건으로 쓰기

파라미터 값에 따라 필드를 조건부로 보여 줄 수도 있다. 아래 예제는 `includeName` 파라미터가 `true`일 때만 `lastName` 필드를 보여 준다.

```yaml
parameters:
  - title: Fill in some steps
    properties:
      includeName:
        title: Include Name?
        type: boolean
        default: true

    dependencies:
      includeName:
        allOf:
          - if:
              properties:
                includeName:
                  const: true
            then:
              properties:
                lastName:
                  title: Last Name
                  type: string
              # 조건부 파라미터 안에서도 required 같은 파라미터의 추가 필드를 쓸 수 있다.
              required:
                - lastName
```

### 순서를 지정한 여러 조건부 필드

이 예제는 파라미터 값에 따라 여러 필드를 조건부로 보여 주는 방법을 보여 준다. 폼에서 필드 순서는 `ui:order` 속성으로 제어한다.
여기서는 `includeName`과 `includeAddress` 파라미터가 `true`일 때만 각각 `lastName`과 `address` 필드를 보여 준다.

```yaml
parameters:
  - title: Fill in some steps
    ui:order:
      - includeName
      - lastName
      - includeAddress
      - address
    properties:
      includeName:
        title: Include Name?
        type: boolean
        default: true
      includeAddress:
        title: Include Address?
        type: boolean
        default: true
    dependencies:
      includeName:
        allOf:
          - if:
              properties:
                includeName:
                  const: true
            then:
              properties:
                lastName:
                  title: Name
                  type: string
              required:
                - lastName
      includeAddress:
        allOf:
          - if:
              properties:
                includeAddress:
                  const: true
            then:
              properties:
                address:
                  title: Address
                  type: string
              required:
                - address
```

## 파라미터를 조건부로 설정하기

인라인 `if` 표현식은
[Nunjitsu가 지원하는 Nunjucks 호환 문법](https://github.com/Rugvip/nunjitsu/blob/main/docs/compatibility.md#supported-model)을 쓴다.
`not` 키워드는 쓸 수 없으므로 대신 JavaScript 동등 비교를 쓴다.

```yaml
spec:
  parameters:
    - title: Fill in some steps
      properties:
        path:
          title: path
          type: string

  steps:
    - id: fetch
      name: Fetch template
      action: fetch:template
      input:
        url: ${{ parameters.path if parameters.path else '/root' }}
    - id: fetch_not_example
      name: Fetch template not example
      action: fetch:template
      input:
        url: ${{ '/root' if parameters.path !== true else parameters.path }}
```

## 플레이스홀더로 원격 파일 참조하기

:::note

이 기능은 아직 <em>create/edit</em>에서 시험할 수 없다. 또한 이 기능은 로컬 파일이 아닌 원격 파일에서만 동작한다. 파일을 중첩할 수도 없다.

:::

플레이스홀더로 원격 파일을 참조할 수 있다. 여러 템플릿에서 재사용하고 싶은 표준 파라미터나 액션이 있을 때 유용하다.

### template.yaml

이 템플릿은 `$yaml` 플레이스홀더로 `parameters.yaml`과 `action.yaml` 파일을 참조한다. `parameters.yaml` 파일에는 템플릿에서 쓸 파라미터가, `action.yaml` 파일에는 실행할 액션이 들어 있다.

```yaml
spec:
  parameters:
    - $yaml: https://github.com/example/path/to/parameters.yaml # parameters.yaml 파일에 적은 파라미터가 된다
    - title: Fill in some steps
      properties:
        path:
          title: path
          type: string

  steps:
    - $yaml: https://github.com/example/path/to/action.yaml # action.yaml 파일에 적은 publish 액션이 된다

    - id: fetch
      name: Fetch template
      action: fetch:template
      input:
        url: ${{ parameters.path if parameters.path else '/root' }}
```

### parameters.yaml

`url` 파라미터가 템플릿에 추가된다.

```yaml
title: Provide simple information
required:
  - url
properties:
  url:
    title: url
    type: string
```

### action.yaml

`publish:github` 액션이 템플릿에 포함된다.

```yaml
id: publish
name: Publish files
action: publish:github
input:
  repoUrl: ${{ parameters.url }}
```
