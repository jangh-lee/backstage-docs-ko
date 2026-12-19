---
title: 커넥션 설정과 관리
slug: docs/backend-system/core-services/connections/configuring-connections
description: Backstage 커넥션 설정을 만들고, 바꾸고, 범위를 정하고, 마이그레이션한다
---

[커넥션](./01-concepts.md#configured-connection)은 `app-config.yaml` 최상위에
배열로 설정한다. 기본 서비스는 백엔드가 시작할 때 이 배열을 읽어 모든 항목을
검증하고, 표시 제목이 빠진 항목에는 제목을 붙인다.

:::caution[실험적 설정]
`connections` 설정 형식은 실험적 기능이며, 커넥션 프레임워크를 개발하는 동안
바뀔 수 있다.
:::

## 커넥션 설정하기

다음 커넥션은 백엔드 플러그인과 모듈이 토큰 인증으로 GitHub에 접근할 수 있게
한다.

```yaml title="app-config.yaml"
connections:
  - type: github
    title: GitHub production
    baseUrl: https://github.com/
    auth:
      - method: token
        token: ${GITHUB_TOKEN}
```

`type`에는 [내장 커넥션 유형](./04-built-in-connection-types.md) 중 하나를
지정한다. [커넥션 유형](./01-concepts.md#connection-type)에 따라 허용되는
커넥션 필드, [인증 방식](./01-concepts.md#authentication-method),
[조회 쿼리](./01-concepts.md#lookup-queries), 검증 규칙이 정해진다.

비밀 값은 소스 관리 밖에 저장하고
[환경 변수 치환](../../../conf/writing.md#environment-variable-substitution)으로
참조한다. 커넥션 서비스는 치환된 값을 검증하므로, 비밀 값이 없거나 잘못되면
설정 정보와 함께 시작이 실패한다.

## 인증 없는 접근 설정하기

모든 커넥션에는 [인증 항목](./01-concepts.md#authentication-entry)이 하나
이상 있어야 한다. 유형이 인증 없는 접근을 지원하면 `none` 방식을 쓴다.

```yaml title="app-config.yaml"
connections:
  - type: gitlab
    baseUrl: https://gitlab.com/
    auth:
      - method: none
```

모든 유형이 `none`을 지원하지는 않는다. 예를 들어 `harness`는 토큰 인증이
필요하고, `aws-codecommit`은 액세스 키 인증이나 역할 위임(assume-role) 인증이
필요하다.

## 한 유형의 여러 엔드포인트 설정하기

호스트 [조회 전략](./01-concepts.md#lookup-strategies)을 쓰는 커넥션 유형은
항목마다 호스트가 다르면 여러 항목을 둘 수 있다.

```yaml title="app-config.yaml"
connections:
  - type: github
    title: Public GitHub
    baseUrl: https://github.com/
    auth:
      - method: token
        token: ${GITHUB_TOKEN}

  - type: github
    title: Company GitHub
    baseUrl: https://github.example.com/
    apiBaseUrl: https://github.example.com/api/v3
    rawBaseUrl: https://github.example.com/raw
    auth:
      - method: token
        token: ${GITHUB_ENTERPRISE_TOKEN}
```

호스트 기반 유형에서 `ConnectionsService.find`는 소비자의 URL을 파싱해 그
호스트를 `baseUrl`에서 파싱한 호스트와 맞춰 본다. `baseUrl`에는 HTTP(S) 스킴과
인스턴스 경로가 있으면 그 경로까지 넣는다. 파싱한 값 끝에는 슬래시가 붙으므로
상대 경로를 붙여도 인스턴스 경로가 유지된다. 쿼리, 프래그먼트, URL에 넣은 자격
증명은 거부된다. 호스트가 같고 경로만 다른 인스턴스는 구별할 수 없으므로 중복으로
거부된다.

커넥션 제목의 기본값은 커넥션 유형의 제목이다. 같은 유형의 커넥션이 둘 이상이면
`GitHub (github.example.com)`처럼 기본값에 호스트가 들어간다. 환경별 이름이 더
알아보기 쉽다면 `title`을 지정한다.

유형과 호스트가 같은 멀티톤 커넥션이 중복되면 거부된다. `aws` 같은 싱글톤 유형은
같은 유형의 두 번째 항목을 거부한다.

## 여러 인증 항목 설정하기

커넥션 하나에 인증 항목을 여러 개 둘 수 있다. 이렇게 하면 플러그인별 자격 증명을
쓰거나, 특정 조직에는 GitHub App을 고르는 식으로 유형별 선택을 할 수 있다.

### 플러그인별 자격 증명 선택하기

인증 항목에 `match.plugins`로 [플러그인 범위 지정](./01-concepts.md#plugin-scoping)을
하면, 그 항목은 나열한 플러그인 ID에만 보인다.

```yaml title="app-config.yaml"
connections:
  - type: github
    baseUrl: https://github.com/
    auth:
      - method: token
        title: Catalog token
        token: ${GITHUB_CATALOG_TOKEN}
        match:
          plugins:
            - catalog
      - method: token
        title: Default token
        token: ${GITHUB_DEFAULT_TOKEN}
```

`catalog` 플러그인에서는 명시적으로 일치한 항목이 제한 없는 항목보다 앞에 놓인다.
다른 플러그인은 `GITHUB_CATALOG_TOKEN`을 볼 수 없고 제한 없는 항목을 쓴다.

커넥션 전체를 제한할 수도 있다.

```yaml title="app-config.yaml"
connections:
  - type: harness
    baseUrl: https://app.harness.io/
    match:
      plugins:
        - harness
    auth:
      - method: token
        token: ${HARNESS_TOKEN}
```

다른 플러그인은 `harness` 유형을 선언하더라도 이 커넥션을 보지 못한다.

:::note
플러그인 일치는 어떤 정적 자격 증명을 백엔드 플러그인에 넘길지만 정한다. 외부
권한을 부여하거나 프론트엔드 사용자를 인가하지는 않는다.
:::

<a id="select-a-github-app-by-organization"></a>

### 조직별 GitHub App 선택하기

GitHub 유형은 쿼리 URL 경로의 첫 번째 세그먼트를 조직으로 본다. `orgs` 목록에 그
조직이 들어 있는 앱을 우선한다.

```yaml title="app-config.yaml"
connections:
  - type: github
    baseUrl: https://github.com/
    auth:
      - method: app
        title: Backstage organization app
        appId: ${GITHUB_BACKSTAGE_APP_ID}
        privateKey: ${GITHUB_BACKSTAGE_PRIVATE_KEY}
        clientId: ${GITHUB_BACKSTAGE_CLIENT_ID}
        clientSecret: ${GITHUB_BACKSTAGE_CLIENT_SECRET}
        orgs:
          - backstage
      - method: token
        token: ${GITHUB_FALLBACK_TOKEN}
```

URL의 조직 이름은 비교 전에 소문자로 정규화되므로 `orgs`에는 조직 이름을 소문자로
쓴다.

GitHub 인증은 다음 순서로 선택한다.

1. `orgs`에 쿼리 조직이 들어 있는 앱
1. `orgs` 제한이 없는 앱
1. 앱이 정확히 하나만 남았을 때 그 유일한 앱
1. 토큰
1. `none` 방식

선택된 방식은 소비자의 `authMethods` 목록에도 있어야 한다.

## AWS 계정 설정하기

`aws` 유형은 호스트 기반 유형과 다르다. 싱글톤 커넥션 하나에 AWS 계정마다
`account` 인증 항목을 둔다.

```yaml title="app-config.yaml"
connections:
  - type: aws
    roleName: BackstageReadRole
    region: eu-west-1
    auth:
      - method: account
        title: Main AWS account
        mainAccount: true
        profile: backstage-main
      - method: account
        title: Workload account
        accountId: '123456789012'
        roleName: BackstageReadRole
```

조회에는 `accountId`나 Amazon 리소스 이름(ARN)을 넘길 수 있다. AWS는 계정이
정확히 일치하는 항목이 있으면 그것을 쓰고, 없으면 `mainAccount`로 표시한 항목으로
돌아간다. 커넥션 수준의 `roleName`을 쓰려면 메인 계정 항목이 있어야 한다. 자체
항목이 없는 계정에서 역할을 위임받을 때 그 항목의 자격 증명을 쓰기 때문이다.

사용할 수 있는 필드와 검증 제약은 [AWS 커넥션 유형 안내](./types/aws.md)를 본다.

## 커넥션 변경하기

커넥션 설정은 정적이다. 호스트, 엔드포인트, 자격 증명, 플러그인 일치, 인증 방식을
바꾸려면 다음을 한다.

1. 해당 환경의 설정 소스에서 관련 항목을 고친다.
1. 항목이 참조하는 비밀 값을 갱신한다.
1. 백엔드를 다시 시작해 기본 서비스가 전체 커넥션 목록을 다시 읽고 검증하게 한다.
1. 영향을 받는 유형과 대상으로 플러그인 조회를 실제로 해 본다.

[인증 방식](./01-concepts.md#authentication-method)을 바꾸면 소비자에게 영향을 줄
수 있다. 소비자마다 이해하는 방식을 나열하며, 설정된 선택 결과가 지원하지 않는
방식이면 조회가 실패한다. 인증 항목을 제거하거나 우선순위를 바꾸기 전에 커넥션을
소비하는 플러그인을 확인한다.

Backstage 설정 배열은 설정 소스를 병합할 때 통째로 대체된다. 설정 파일 여러 개가
`connections`를 정의하면 우선순위가 높은 배열이 낮은 배열을 대체한다. 덮어쓰는
소스에 환경별 커넥션 목록 전체를 넣거나, 설정 include와 환경 변수 치환으로 값을
정리한다.

## 호스트 기반 커넥션 설정 마이그레이션하기

`aws`를 제외한 모든 내장 유형에서, 명시적 `connections` 항목의 `host`를
`baseUrl`로 바꾼다. HTTP(S) 스킴과 인스턴스 경로가 있으면 그 경로까지 넣는다.
예를 들어 `host: github.com`은 `baseUrl: https://github.com/`으로 바꾼다. 항목에
이미 `baseUrl`이 있어도 `host`는 제거한다.

소비자는 `host` 대신 `baseUrl`을 받는다. API에 호스트와 포트가 필요하면
`new URL(connection.baseUrl).host`를 쓴다. `aws` 설정과 반환 필드는 바뀌지 않는다.

<a id="migrate-from-legacy-integrations"></a>

## 레거시 통합에서 마이그레이션하기

레거시 `integrations` 항목은 URL 기반 커넥션으로 자동 변환된다. 설정된 기본 URL과
엔드포인트 URL은 그대로 유지되고, 호스트만 있는 항목에는 HTTPS 기본 URL이 붙는다.
조회에는 변환된 기본 URL의 호스트를 쓴다.

백엔드가 시작할 때 기본 커넥션 서비스는 명시적 `connections` 설정과 지원되는
레거시 `integrations` 설정을 모두 자동으로 읽는다. 레거시 최상위 `aws` 설정을
포함한 레거시 통합을 메모리 안의 커넥션으로 변환한 뒤 플러그인에 제공한다.
플러그인이 커넥션 서비스로 마이그레이션하는 동안 도입 조직은 이 변환을 켜거나 기존
통합을 바꿀 필요가 없다.

변환은 `app-config.yaml`을 다시 쓰지 않는다. 실행 중인 백엔드가 어떤 커넥션을
읽을지만 정한다.

변환은 한 방향이다. 기존 통합 API는 `connections` 설정을 읽지 않는다. 레거시
설정을 제거하기 전에 그 설정을 쓰는 모든 플러그인이 커넥션 서비스를 도입했는지
확인한다. 아직 통합 API를 쓰는 플러그인에는 기존 설정이 필요하다.

### 유형별로 하나씩 마이그레이션하기

커넥션 유형이 다르면 레거시 항목과 명시적 항목을 함께 쓸 수 있다. 다음 설정을
보자.

```yaml title="app-config.yaml"
# Legacy configuration
integrations:
  github:
    - host: github.com
      token: ${GITHUB_TOKEN}

# 명시적 커넥션 설정
connections:
  - type: gitlab
    baseUrl: https://gitlab.com/
    auth:
      - method: token
        token: ${GITLAB_TOKEN}
```

서비스는 레거시 GitHub 통합을 자동으로 변환해 명시적 GitLab 커넥션과 함께 읽는다.

### 명시적 커넥션은 레거시 유형을 대체한다

우선순위 규칙은 개별 호스트가 아니라 커넥션 유형 전체에 적용된다. 어떤 유형에
명시적 커넥션이 하나라도 있으면, 서비스는 그 유형에서 변환된 레거시 통합 항목을
런타임 커넥션 목록에서 모두 뺀다.

예를 들면 다음과 같다.

```yaml title="app-config.yaml"
integrations:
  github:
    - host: github.com
      token: ${GITHUB_TOKEN}
    - host: github.example.com
      token: ${GITHUB_ENTERPRISE_TOKEN}

connections:
  - type: github
    baseUrl: https://github.example.com/
    auth:
      - method: token
        token: ${GITHUB_ENTERPRISE_CONNECTION_TOKEN}
```

실행 중인 백엔드는 명시적 `github` 커넥션만 읽는다. 변환된 레거시 GitHub 항목
두 개는 모두 빠지며, 호스트가 겹치지 않는 `github.com` 항목도 마찬가지다. 서비스는
겹치는 `github` 유형을 두고 경고를 한 번 기록한다.

정리하면 다음과 같다.

- 어떤 유형에 명시적 커넥션이 없으면, 그 유형의 지원되는 레거시 항목은 모두 자동으로
  변환해 로드한다.
- 어떤 유형에 명시적 커넥션이 하나라도 있으면, 그 유형에서 변환된 레거시 항목은
  모두 빠진다.
- 유형이 다른 레거시 항목과 명시적 항목은 함께 로드된다.

변환된 레거시 최상위 `aws` 설정에도 같은 규칙이 적용된다.

## 설정과 조회 실패 진단하기

서비스는 백엔드 시작 중에 잘못된 설정을 보고한다. 흔한 원인은 다음과 같다.

- 알 수 없는 커넥션 유형이나 인증 방식
- 필수 필드 누락
- 비어 있거나 없는 `auth` 배열
- 유형과 호스트가 같은 커넥션 두 개
- 싱글톤 커넥션이 둘 이상
- AWS 계정 ID 중복 같은 커넥션 전체 검증 실패

조회 시점에는 다음 결과를 구별한다.

- `NotFoundError`는 유형과 쿼리에 맞는 설정된 커넥션이 없거나, 유형별 인증
  선택기가 후보를 찾지 못했다는 뜻이다.
- `NotAllowedError`는 플러그인이 인증 항목을 볼 수 없거나, 선택된 방식을 소비자가
  지원하지 않는다는 뜻이다.
- `InputError`는 형식이 잘못된 URL 같은 잘못된 쿼리이거나, 플러그인이 선언하지
  않은 커넥션 유형을 조회했다는 뜻일 수 있다.

플러그인 코드의 오류 처리는 [커넥션 소비하기](./03-consuming-connections.md)를
본다.
