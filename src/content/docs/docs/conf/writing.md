---
title: Backstage 설정 파일 작성
description: Backstage 설정 파일 작성 방법 문서
---

## 파일 형식

설정은 `app-config.yaml` 파일에 YAML 형식으로 저장한다. 이 설정은
프론트엔드와 백엔드가 함께 쓰며, 대략 다음과 같은 모습이다.

```yaml
app:
  title: Backstage Example App
  baseUrl: http://localhost:3000

backend:
  listen: 0.0.0.0:7007
  baseUrl: http://localhost:7007

organization:
  name: CNCF

proxy:
  /my/api:
    target: https://example.com/api/
    changeOrigin: true
    pathRewrite:
      ^/proxy/my/api/: /
```

설정 파일은 보통 Backstage 애플리케이션의 나머지 코드가 있는 리포지터리에
함께 커밋해 저장한다.

각 Backstage 앱에서 쓸 수 있는 설정은 설치한 플러그인과 패키지에 따라 다르다.
사용 가능한 설정 키와 각 키가 프론트엔드에 필요한지 등 프로젝트의 설정 참조를
보려면 다음 명령을 실행한다.

```sh
yarn backstage-cli config:docs
```

<a id="restricting-public-configuration"></a>

## 공개 설정 제한

:::note
이 기능은 기본 Rspack 빌드에서만 지원한다. `LEGACY_WEBPACK_BUILD`로 켜는 레거시
webpack 빌드는 프론트엔드 설정을 JavaScript 번들에 포함하므로 이 허용 목록으로
제한되지 않는다.
:::

보호된 앱을 [공개 진입점](../tutorials/enable-public-entry.md)와 함께
제공하면, 앱 백엔드는 기본적으로 프론트엔드에 보이는 모든 설정을 두 진입점에
주입한다. 인증된 세션 쿠키가 없는 사용자에게 처음 노출되는 내용을 제한하려면
`app.publicConfig`를 설정한다.

```yaml
app:
  publicConfig:
    allowedConfig:
      - app.title
      - backend.baseUrl
      - auth.environment
      - auth.providers
    allowedExtensions:
      - sign-in-page:app
```

`app.publicConfig`가 있으면 필터링이 켜진다. 목록이 없거나 비어 있으면 어떤 설정
키나 익스텐션도 허용하지 않는다. 허용된 익스텐션 ID가 없으면 기존 익스텐션 목록은
빈 목록으로 바뀐다.

허용된 키 경로는 그 하위 경로까지 포함한다. 단, `app.extensions`는 `allowedConfig`에
`app`이나 `app.extensions`가 들어 있더라도 항상 `allowedExtensions`로만 제어한다.
익스텐션 ID는 문자열 항목과 오브젝트 항목 모두 정확히 일치해야 한다. 이 ID는 노출할
익스텐션 설정을 고르는 것이며, 공개 앱이 어떤 익스텐션을 로드할지는 제어하지 않는다.
일반적인 [프론트엔드 가시성 규칙](./defining.md#visibility)은 그대로 적용된다. 인증된
사용자는 계속 프론트엔드에 보이는 설정 전체를 받는다.

필터링은 주입되는 설정 페이로드에 적용된다. HTML 템플릿은 여전히 프론트엔드에 보이는
설정 전체를 받으므로, 해당 설정 키를 `allowedConfig`에서 빼도 제목과 에셋 경로는
동작한다. 템플릿이 명시적으로 렌더링한 값은 이 허용 목록과 관계없이 HTML에 보인다.

`app.publicConfig`를 `app.disableConfigInjection: true`와 함께 쓰지 않는다.
필터링에는 런타임 설정 주입이 필요하다. 주입을 끄면 빌드할 때 포함된 설정을 이 허용
목록 적용 없이 그대로 제공한다.

이 설정은 켜진 공개 진입점을 인증되지 않은 사용자에게 제공할 때만 적용된다.
그 진입점이 없거나 꺼져 있으면 아무 효과가 없다. 메인 진입점은 항상
프론트엔드에 보이는 설정 전체를 받는다.

## 환경 변수로 덮어쓰기

개별 설정 값은 `APP_CONFIG_` 접두사가 붙은 환경 변수로 덮어쓸 수 있다. 환경 변수
이름에서 접두사 뒤의 부분이 설정 키가 되며, `_`는 `.`으로 바뀐다. 예를 들어
`app.baseUrl` 값을 덮어쓰려면 `APP_CONFIG_app_baseUrl` 환경 변수를 원하는 값으로
설정한다.

환경 변수 값은 JSON으로 파싱하며, 파싱에 실패하면 문자열로 해석한다. 예를 들어
문자열 `"false"`를 넘기려면 `export APP_CONFIG_example='"false"'`처럼 큰따옴표로
감싸야 한다.

많은 설정 값을 환경 변수 덮어쓰기로 넣고 싶을 수 있지만, 되도록 적게 쓰기를 권장한다.
가능하면 설정 파일을 쓰고, 환경 변수는 스테이징과 프로덕션 환경에서 같은 배포
아티팩트를 재사용할 때 같은 경우에만 쓴다.

환경 변수는 프론트엔드 설정에도 쓸 수 있다. 로컬 개발에서는 `@backstage/cli`의 serve
태스크가 읽고, 프로덕션 빌드에서는 프론트엔드를 제공하는 nginx 컨테이너의
진입점이 주입한다.

<a id="configuration-files"></a>

## 설정 파일

설정 파일은 여러 개(번들 및/또는 원격\*) 둘 수 있다. 여러 환경을 지원할 때도 쓰고,
특정 패키지에만 해당하는 설정을 정의할 때도 쓴다. 로드할 설정 파일은
`--config <local-path|url>` 플래그로 고르며, 파일 개수에는 제한이 없다. 경로는
실행한 프로세스의 작업 디렉터리(예: `package/backend`)를 기준으로 한다. 따라서
백엔드를 실행할 때 리포지터리 루트의 설정 파일을 고르려면 `--config ../../my-config.yaml`을,
설정 서버에 있는 설정 파일을 쓰려면
`--config https://some.domain.io/app-config.yaml`을 쓴다.

**참고**: URL을 넘기는 경우에는 loadBackendConfig 호출에서 remote 옵션도
설정해야 한다.

`config` 플래그를 하나도 지정하지 않으면 기본적으로 리포지터리 루트의
`app-config.yaml`과, 있으면 `app-config.local.yaml`을 로드한다. 기본 제공 프로젝트
설정에서 `app-config.local.yaml`은 `.gitignore`에 들어 있으므로 로컬 개발용 설정
덮어쓰기와 시크릿을 넣기에 좋다.

config 플래그를 하나라도 지정하면 기본 `app-config.yaml` 파일은 로드되지 **않는다**.
이 파일도 포함하려면 다음처럼 플래그로 명시해야 한다.

```shell
yarn start --config ../../app-config.yaml --config ../../app-config.staging.yaml --config https://some.domain.io/app-config.yaml
```

로드한 설정 파일은 모두 다음 규칙에 따라 병합한다.

- 설정마다 우선순위가 다르며, 우선순위가 높은 설정이 낮은 설정의 값을
  대체한다.
- 원시 값은 완전히 대체된다. 배열도 내용 전체가 대체된다.
- 오브젝트는 깊게 병합된다. 즉 포함된 설정 중 하나라도 특정 경로에 값을 갖고
  있으면 그 값을 찾는다.
- 설정 파일의 `null` 값은 설정이 명시적으로 없다는 뜻으로 처리한다. 즉 읽을 때
  우선순위가 낮은 설정으로 넘어가지 않으며, 설정이 없는 것처럼 처리된다.

설정의 우선순위는 다음 규칙을 순서대로 적용해 정한다.

- `APP_CONFIG_` 환경 변수의 설정이 우선순위가 가장 높고, 그다음이
  파일이다.
- config 플래그로 로드한 파일은 우선순위 순으로 정렬되며, 마지막 플래그의
  우선순위가 가장 높다.
- config 플래그를 지정하지 않으면 `app-config.local.yaml`이 `app-config.yaml`보다
  우선순위가 높다.

<a id="includes-and-dynamic-data"></a>

## 인클루드와 동적 데이터

인클루드는 `$` 접두사가 붙은 특수 데이터 로딩 키로 지원하며, 이 키로 여러 방법으로
데이터를 읽어 올 수 있다. 외부 설정 값을 로드하려면 `$env`나 `$file` 같은 특수 인클루드
키 중 하나를 담은 오브젝트를 넣는다. 지원하는 인클루드 키 전체 목록은 아래에 있다.
예를 들어 다음 설정은 설정 키 `backend.mySecretKey`를 환경 변수 `MY_SECRET_KEY`에서
읽는다.

```yaml
backend:
  mySecretKey:
    $env: MY_SECRET_KEY
```

위 설정에서 `config.getString('backend.mySecretKey')`를 호출하면 백엔드가 시작될 때의
환경 변수 `MY_SECRET_KEY` 값을 반환한다. 모든 인클루드는 시작할 때 로드하므로 파일이나
환경 변수의 내용을 바꿔도 런타임에는 반영되지 않는다.

현재 지원하는 인클루드 로딩 방법은 다음과 같다.

### 환경 변수 인클루드

환경 변수에서 문자열 값을 읽는다. 예를 들어 다음 설정은 `MY_SECRET` 환경 변수에서
문자열 값을 로드한다.

```yaml
$env: MY_SECRET
```

다만 [환경 변수 치환](#environment-variable-substitution)을 쓰는 편이 더 편리한
경우가 많다.

### 파일 인클루드

텍스트 파일의 내용 전체를 문자열 값으로 읽는다. 파일 경로는 원본 설정 파일을 기준으로
한다. 예를 들어 다음 설정은 설정 파일 기준 위치의 `my-secret.txt` 내용을 읽는다.

```yaml
$file: ./my-secret.txt
```

### 파일 포함하기

`$include` 키워드로 외부 파일에서 설정 값을 로드할 수 있다. `.json`, `.yml`, `.yaml`
파일의 데이터를 로드하고 파싱할 수 있다. URL 프래그먼트(`#`)에 점으로 구분한 키 목록을
넣어 파일 안의 특정 경로에 있는 값을 가리킬 수도 있다.

예를 들어 다음 설정은 `my-secrets.json`에서 `my-secret-key`를 읽는다.

```yaml
$include: ./my-secrets.json#deployment.key
```

`my-secrets.json` 파일 예시:

```json
{
  "deployment": {
    "key": "my-secret-key"
  }
}
```

<a id="environment-variable-substitution"></a>

## 환경 변수 치환

설정 파일은 `${MY_VAR}` 문법으로 환경 변수 치환을 지원한다. 예를 들면 다음과 같다.

```yaml
app:
  baseUrl: https://${HOST}
```

모든 환경 변수가 있어야 한다. 하나라도 없으면 설정 값 전체가 `undefined`로
평가된다.

치환 문법은 `$${...}`로 이스케이프할 수 있으며, 이는 `${...}`로 해석된다.

환경 변수가 설정되지 않았거나 선언만 되고 값이 없을 때 기본값이나 대체 값을 주도록
파라미터 치환 문법(예: `${MY_VAR:-default-value}`)도 지원한다. 예를 들면 다음과 같다.

```yaml
app:
  baseUrl: https://${HOST:-localhost:3000}
```

위 예에서 `HOST`가 설정되지 않았거나 값이 없으면 `localhost:3000`으로
치환된다.

## 인클루드와 환경 변수 치환 함께 쓰기

인클루드와 환경 변수 치환을 함께 써서 특정 환경의 시크릿 설정을 읽는 식으로 활용할 수
있다. 예를 들면 다음과 같다.

```yaml
integrations:
  github:
    - host: github.com
      apps:
        - $include: secrets.${BACKSTAGE_ENVIRONMENT}.yaml
```

`secrets.prod.yaml` 예시:

```yaml
appId: 1
webhookUrl: https://smee.io/foo
clientId: someGithubAppClientId
clientSecret: someGithubAppClientSecret
webhookSecret: someWebhookSecret
privateKey: |
  -----BEGIN RSA PRIVATE KEY-----
  SomeRsaPrivateKeySecurelyStored
  -----END RSA PRIVATE KEY-----
```

:::caution
개인 키 같은 민감한 정보는 하드코딩하지 않는 것이 좋다.
:::

노출되거나 오용되지 않도록 이 파일 전체를 시크릿으로 다루고 Vault 같은 안전한 저장소에 보관하기를 권장한다. 이 예시의 키 부분은 키가 올바르게 들어가도록 yaml | 문법을 쓰는 형식만 보여 준다.
