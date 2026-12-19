---
title: 서비스 간 인증
description: 이 절에서는 Backstage 플러그인 내부에서, 그리고 외부 호출자가 요청을 보낼 때 서비스 간 인증이 어떻게 동작하는지 설명한다.
---

이 글에서는 Backstage 백엔드 플러그인 사이, 그리고 이 플러그인에 요청을 보내려는
외부 호출자에게 Backstage의 _서비스 간 인증_ 이 어떻게 동작하는지 설명한다. 이는
다른 흐름을 쓰는 _사용자 인증 및 사용자-서비스 간 인증_ 과는 다르다.

각 절은 서로 다른 인증 흐름을 하나씩 설명한다.

## 표준 플러그인 간 인증

백엔드 시스템을 쓰고 `auth`, `httpAuth` 서비스 API로 자격 증명을 처리하는
Backstage 플러그인은 별도 설정 없이도 기본적으로 안전하다. 이런 플러그인은 다른
Backstage 백엔드 플러그인에 요청을 보낼 때 자체 서명 토큰을 자동으로 생성하고,
요청을 받는 쪽은 호출자의 공개 키 세트 엔드포인트를 이용해 검증한다.

다른 백엔드 플러그인에 요청을 보내려는 백엔드 플러그인은 다음과 같이 필요한 토큰을
얻는다. 여기서 `auth`와 `httpAuth`는 각각 `coreServices.auth`와
`coreServices.httpAuth`에서 주입받았다고 가정한다.

```ts
const credentials = await httpAuth.credentials(req);
const { token } = await auth.getPluginRequestToken({
  onBehalfOf: credentials,
  targetPluginId: '<plugin-id>', // e.g. 'catalog'
});
```

이 예제는 Express 요청 핸들러 안에 있다고 가정한다. `req`에서 호출자 자격
증명(보통 사용자나 서비스)을 꺼내고, 그 주체를 대신해 업스트림 요청을 보낸다.
참조할 수 있는 자격 증명이 들어오는 곳이라면 어디서든 이 패턴을 쓰는 것이 좋다.

다른 누군가를 대신하지 않고 완전히 자기 서비스로서 요청을 시작하려면 다음과
같이 한다.

```ts
const { token } = await auth.getPluginRequestToken({
  onBehalfOf: await auth.getOwnServiceCredentials(),
  targetPluginId: '<plugin-id>', // e.g. 'catalog'
});
```

호출자는 요청의 `Authorization` 헤더에 토큰을 그대로 실어 보낸다.

```yaml
Authorization: Bearer eyJhbG...
```

다른 시스템용 클라이언트처럼 토큰 대신 `credentials` 인자를 직접 받는 코드도 가끔
볼 수 있다. 이런 경우에는 토큰을 만들지 말고 위에서 얻은 자격 증명을 그대로
넘기면 된다. 클라이언트 코드가 내부에서 그 자격 증명을 알아서 처리한다.

기본적으로 플러그인 간 토큰은 ES256 알고리즘으로 서명한다. 데이터베이스 키
저장소를 쓰면 `backend.auth.pluginTokenAlgorithm`으로 다른 알고리즘을 고를 수 있다.
예를 들어 런타임이 해당 알고리즘을 지원한다면(호환되는 OpenSSL 빌드를 쓰는 Node 24
이상) `ML-DSA-65`로 설정한다.

```yaml
backend:
  auth:
    pluginTokenAlgorithm: ML-DSA-65
```

ES256 기본값을 유지하려면 이 옵션을 설정하지 않는다. 한 배포 안의 모든 백엔드는
서로의 토큰을 검증할 수 있도록 같은 알고리즘을 써야 한다. 이 옵션은 데이터베이스
키 저장소에 적용된다. 정적 `pluginKeyStore`를 쓴다면 대신 각 키 항목에
`algorithm`을 설정한다(아래 참고).

`backend.auth.pluginTokenAlgorithm`과 `auth.identityTokenAlgorithm`을 모두
`ML-DSA-65` 같은 ML-DSA 알고리즘으로 설정하면, 대리(on-behalf-of) 플러그인 토큰은
제한된 사용자 토큰을 안에 담고 큰 서명 두 개를 갖게 된다. 그 결과 `Authorization`
헤더는 보통 9–11 kB 정도가 되어 nginx의 기본 헤더당 8 kB 제한을 넘는다. 두 경로
모두에 ML-DSA를 활성화하기 전에 `large_client_header_buffers`(또는 그에 해당하는
프록시 설정)를 늘린다.

이 흐름에는 `backend.auth.dangerouslyDisableDefaultAuthPolicy` 옵션도 있다. 어떤
이유로든 백엔드 플러그인 사이의 토큰 발급과 검증을 모두 완전히 꺼야 한다면 `true`로
설정할 수 있다. 이렇게 하면 백엔드가 안전하지 않게 되어 누구나 인증 없이 호출할 수
있으므로, 최후의 수단으로만, 그리고 배포가 VPN 같은 안전한 인그레스 뒤에 있을
때만 쓴다.

외부 호출자는 이 흐름을 쓸 수 없다. 이 흐름은 백엔드 플러그인이 다른 백엔드
플러그인을 호출할 때 내부에서만 쓴다.

플러그인 간 토큰에는 토큰을 발급한 플러그인의 외부 기본 URL로 설정된
`iss`(발급자) 클레임이 들어 있다. 제한된 사용자 토큰에 발급자를 추가하는 실험적
옵션도 있으며, [발급자 클레임](#issuer-claims)에서 설명한다.

<a id="issuer-claims"></a>

### 발급자 클레임

`auth.experimentalUserIdentityProofIssuer`는 백엔드가 대리 요청과 함께 보내는
제한된 사용자 토큰에 발급자를 추가한다. 이 설정은 인증 백엔드만 읽는다. 활성화하기
전에 배포 안의 모든 백엔드를 이 설정을 지원하는 `@backstage/backend-defaults`
버전으로 업그레이드한다. 그렇지 않으면 이전 버전으로 실행 중인 백엔드의 대리
요청이 실패한다.

```yaml
auth:
  experimentalUserIdentityProofIssuer: true
```

이 옵션은 임시다. 옵션이 제거되면 제한된 사용자 토큰에는 항상 발급자 클레임이
들어간다.

### 엄격한 발급자 검증

`backend.auth.strictIssuerValidation`을 설정하면, 백엔드는 사용자 토큰과 플러그인
토큰의 발급자가 디스커버리 서비스가 반환하는 발급 플러그인의 외부 기본 URL과
정확히 일치하지 않는 한 토큰을 거부한다. 제한된 사용자 토큰을 포함한 사용자 토큰은
`auth` 플러그인이 발급해야 하고, 플러그인 토큰은 주체(subject)에 적힌 플러그인이
발급해야 한다.

```yaml
backend:
  auth:
    strictIssuerValidation: true
```

디스커버리 서비스가 플러그인마다 하나의 안정적인 외부 기본 URL을 반환할 때만 이
옵션을 활성화한다. 발급자가 없는 제한된 사용자 토큰은 거부되므로, 먼저 인증
백엔드에서 `auth.experimentalUserIdentityProofIssuer`도 활성화해야 한다. 그 옵션을
활성화하기 전에 발급된 사용자 토큰은 발급자 없는 제한된 사용자 토큰만 만들 수
있으므로, 엄격한 발급자 검증을 활성화하기 전에 그 토큰이 만료되기를 기다린다(기본
1시간). 그렇지 않으면 해당 사용자가 다시 로그인하거나 토큰이 갱신될 때까지 백엔드가
그 사용자를 대신해 보내는 요청이 실패한다.

### 플러그인 간 인증용 정적 키

읽기 전용 데이터베이스 레플리카에서 워커 노드를 실행하는 경우처럼 특별한
상황에서는 표준 데이터베이스 기반 공개 키 방식을 쓰지 않고 싶을 수 있다. 대안으로
토큰 서명과 검증에 쓸 정적 키를 설정에 넣을 수 있다.

키는 `openssl` 명령줄 유틸리티로 만들 수 있다.

- 먼저 ES256 알고리즘으로 개인 키를 생성한다.

  ```sh
  openssl ecparam -name prime256v1 -genkey -out private.ec.key
  ```

- PKCS#8 형식으로 변환한다.

  ```sh
  openssl pkcs8 -topk8 -inform PEM -outform PEM -nocrypt -in private.ec.key -out private.key
  ```

- 공개 키를 추출한다.

  ```sh
  openssl ec -inform PEM -outform PEM -pubout -in private.key -out public.key
  ```

이제 `private.key`와 `public.key` 파일이 생겼다. 절대 경로를 알 수 있는 곳에 두고,
그에 맞게 app-config를 설정한다.

```yaml
backend:
  auth:
    # 플러그인 간 키 저장소를 설정하는 새 섹션이다
    pluginKeyStore:
      type: static
      static:
        keys:
          - publicKeyFile: /absolute/path/to/public.key
            privateKeyFile: /absolute/path/to/private.key
            keyId: some-custom-id
            # 선택 사항. 기본값은 ES256이다. 키 자료와 일치해야 한다.
            # algorithm: ES256
```

각 키 항목의 `algorithm`을 키 자료에 맞게 설정한다. 예를 들어 파일에 ML-DSA 키가
들어 있다면 `ML-DSA-65`를 쓴다. 이런 키를 생성하려면 양자 내성 암호를 지원하는
런타임이 필요하다. 위의 OpenSSL 명령은 ES256 전용이다.

모든 노드가 같은 키 세트로 이 설정을 똑같이 갖고 있으면, 데이터베이스를 건드리지
않고도 서로 통신할 수 있다.

`keys` 값이 배열이라는 점을 눈여겨보자. 이는 키 교체에 유용하다. 서명에는 항상 첫
번째 항목을 쓰지만, 토큰 검증에는 그 뒤의 항목도 모두 쓴다. 따라서 새 키 쌍을 맨 위
항목으로 넣고 기존 키는 그대로 두기만 하면, 이전 맨 위 항목으로 서명한 토큰을 받는
쪽에서 한동안 계속 받아들이게 할 수 있다. 다만 오래된 개인 키는 쓰이지 않으므로
제거해도 된다.

## 정적 토큰

이 접근 방식은 Backstage 백엔드 플러그인에 요청을 보내려는 외부 호출자에게 나눠 줄
수 있는 무작위 정적 토큰으로 이루어진다. 명령줄 스크립트, 웹훅 같은 가장 기본적인
호출자에게 유용하다.

이 접근 방식은 app-config 키 `backend.auth.externalAccess`에 `static` 유형 항목을
하나 이상 추가해 설정한다.

```yaml title="in e.g. app-config.production.yaml"
backend:
  auth:
    externalAccess:
      - type: static
        options:
          token: ${CICD_TOKEN}
          subject: cicd-system-completion-events
        # 제한은 선택 사항이다. 아래를 참고한다
        accessRestrictions:
          - plugin: events
      - type: static
        options:
          token: ${ADMIN_CURL_TOKEN}
          subject: admin-curl-access
```

토큰은 공백이 없는 문자열이면 무엇이든 되지만, 보안을 위해 무차별 대입으로 쉽게
추측할 수 없을 만큼 길어야 한다. 예를 들어 명령줄에서 생성할 수 있다.

```shell
node -p 'require("crypto").randomBytes(24).toString("base64")'
```

주체(subject)는 공백이 없는 문자열이어야 한다. 주체는 각 호출자를 식별하는 데
쓰이며, 요청을 받는 플러그인이 얻는 자격 증명 객체의 일부가 된다.

호출자는 Backstage 플러그인을 호출할 때 요청의 `Authorization` 헤더에 토큰을
그대로 실어 보내야 한다.

```yaml
Authorization: Bearer eZv5o+fW3KnR3kVabMW4ZcDNLPl8nmMW
```

## JWKS 토큰 인증

이 접근 방식은 설정한 JSON Web Key Set(JWKS)으로 외부 호출자의 토큰을 인증한다.
Auth0 같은 서드 파티 도구로 Backstage 인스턴스에 인증하는 호출자에게 유용하다.

이 접근 방식은 app-config 키 `backend.auth.externalAccess`에 `jwks` 유형 항목을
하나 이상 추가해 설정할 수 있다.

```yaml title="in e.g. app-config.production.yaml"
backend:
  auth:
    externalAccess:
      - type: jwks
        options:
          url: https://example.com/.well-known/jwks.json
          issuer: https://example.com
          algorithm: RS256
          audience: example, other-example
          subjectPrefix: custom-prefix
          claims:
            department: platform
            scope:
              $contains:
                $any: [catalog:read, catalog:write]
      - type: jwks
        options:
          url: https://another-example.com/.well-known/jwks.json
          issuer: https://example.com
```

URL은 JWKS를 반환하는, 인증이 필요 없는 엔드포인트를 가리켜야 한다.

`issuer`는 인증하는 앱이 받아들일 JWT 발급자를 지정한다. 전달된 JWT에는 지정한
발급자 중 하나와 일치하는 `iss` 클레임이 있어야 한다.

`algorithm`은 JWT 검증에 쓸 알고리즘을 지정한다. 전달된 JWT는 나열한 알고리즘 중
하나로 서명되어 있어야 한다.

`audience`는 JWT의 대상(audience)을 지정한다. 전달된 JWT에는 지정한 대상 중 하나와
일치하는 "aud" 클레임이 있거나, 대상이 지정되어 있지 않아야 한다.

`claims`는 JWT의 클레임을 기준으로 받아들일 호출자를 선택적으로 제한한다. 검증된 JWT
페이로드를 평가하는
[필터 술어 표현식](../features/software-catalog/catalog-customization.md#entity-predicate-queries)이며,
일치하지 않는 토큰은 거부된다. 키는 클레임 이름이고, 점으로 구분한 경로로 중첩
클레임을 매칭할 수 있다. 여러 값 중 하나를 허용하려면 `$in`을, 값이 배열인 클레임의
항목을 매칭하려면 `$contains`를 쓴다. `scope` 클레임은 관례상 개별 스코프를 공백으로
구분한 문자열이므로(OAuth 방식), 평가 전에 배열로 나누며 역시 `$contains`로 매칭할
수 있다. JWT 클레임 값은 대소문자를 구분하고 타입이 있으므로 클레임은 엄격하게
매칭한다. 문자열 비교는 대소문자를 구분하고, 숫자는 숫자와만 일치하므로 `2`는
`"2"`와 일치하지 않는다. `claims` 검사는 위의 `issuer`, `algorithm`, `audience`
검사에 더해 적용되므로 모두 통과해야 한다. 예를 들어 위 설정은 `department` 클레임이
`platform`이고 `scope` 클레임에 `catalog:read`나 `catalog:write`가 들어 있는 토큰만
받아들인다.

JWKS 설정은 사용하는 인증 프로바이더의 문서를 참고한다.

토큰 검증에서 반환된 주체는 요청을 받는 플러그인이 얻는 자격 증명 객체의 일부가
된다. 모든 주체에는 `external:` 접두사가 붙지만, 사용자 정의 `subjectPrefix`를
지정하면 JWKS 서비스가 반환한 주체 앞에 덧붙는다(예: `external:custom-prefix:sub`).

호출자는 Backstage 플러그인을 호출할 때 요청의 `Authorization` 헤더에 토큰을 실어
보내야 한다.

```yaml
Authorization: Bearer eyJhbG...
```

<a id="access-restrictions"></a>

## 접근 제한

각 `externalAccess` 항목에는 선택적으로 `accessRestrictions` 키를 둘 수 있으며,
이 키는 해당 접근 방식으로 할 수 있는 일을 제한한다. 예제를 보자.

```yaml title="in e.g. app-config.production.yaml"
backend:
  auth:
    externalAccess:
      - type: static
        options:
          token: ${CICD_TOKEN}
          subject: cicd-system-completion-events
        accessRestrictions:
          - plugin: events
```

이 짧은 예제에는 항목이 하나뿐이다. CICD 토큰으로 접근하려는 누구든 `events` 백엔드
플러그인이 아닌 다른 곳에 접근하면 거부된다는 뜻이다. 더 많은 플러그인을 대상으로
허용하려면 배열에 항목을 추가하면 된다.

:::note

`accessRestrictions`를 추가하지 않으면 해당 접근 방식은 모든 플러그인의 모든
기능에 제한 없이 접근할 수 있다. 위험을 줄이기 위해 가능하면 접근 제한을 지정하기를
권장한다.

:::

각 항목에는 다음 필드 중 하나 이상이 있다.

- **`plugin`**: 필수. 문자열로 된 플러그인 ID다. 예: `'catalog'`. 이 플러그인에
  요청을 보낼 수 있도록 허용한다. 아래 필드를 추가로 설정해 더 세밀하게 제한할 수
  있다.

  예:

  ```yaml
  accessRestrictions:
    # 다른 플러그인에 대한 접근은 거부된다
    - plugin: my-plugin
  ```

- **`permission`**: 선택. 권한 이름 모음(쉼표/공백으로 구분한 문자열 또는 문자열
  배열)이다. 지정하면 이 접근 방식은 위에서 지정한 ID의 플러그인에서 이 이름의
  권한으로 하는 작업만 할 수 있다.

  이 설정은 애초에 권한 검사가 활성화된 곳에만 적용된다. 권한 시스템으로 전혀
  보호되지 않는 엔드포인트는 이 설정의 영향을 받지 않는다.

  예:

  ```yaml
  accessRestrictions:
    - plugin: my-plugin
      # 다른 권한 검사는 모두 거부된다.
      permission:
        - my-plugin.add-item
        - my-plugin.remove-item
      # 축약형도 지원한다:
      # permission: my-plugin.add-item, my-plugin.remove-item
  ```

- **`permissionAttribute`**: 선택. 권한 속성의 키-값 객체이며, 각 값은 허용할 값의
  모음(쉼표/공백으로 구분한 문자열 또는 문자열 배열)이다. 지정하면 이 접근 방식은
  권한에 이 속성이 있는 작업만 할 수 있다.

  이 설정은 애초에 권한 검사가 활성화된 곳에만
  적용된다. 권한 시스템으로 전혀 보호되지 않는
  엔드포인트는 이 설정의 영향을
  받지 않는다.

  실제로는 보통 `action` 속성을 `'create'`, `'read'`, `'update'`, `'delete'` 값으로
  제한하는 데 쓴다.

  예:

  ```yaml
  accessRestrictions:
    - plugin: my-plugin
      permissionAttribute:
        # 수정과 삭제는 거부된다.
        action:
          - create
          - read
        # 축약형도 지원한다:
        # action: create, read
  ```

## 토큰 검증과 발급에 사용자 정의 로직 추가하기

`pluginTokenHandlerDecoratorServiceRef`와 `externalTokenHandlersServiceRef`를 쓰면 `AuthService` 구현 전체를 다시 구현하지 않고도 기존 토큰 핸들러를 확장할 수 있다.
로깅, 메트릭, 사용자 정의 토큰 검증처럼 핸들러에 로직을 더하려 할 때 특히 유용하다.

<a id="plugintokenhandler-decoration"></a>

### PluginTokenHandler 데코레이션

`pluginTokenHandlerDecoratorServiceRef`로 플러그인 토큰을 만들고 검증하는 데 쓰는 기본 PluginTokenHandler를 데코레이션할 수 있다.

`PluginTokenHandler` 인터페이스에는 메서드가 두 개 있다.

- `issueToken`: 플러그인용 토큰을 발급한다. `pluginId`와 `targetPluginId`를 인자로 받으며, 다른 사용자를 대신해 토큰을 발급할 때 쓰는 선택적 `limitedUserToken` 객체와 토큰에 넣을 선택적 `additionalClaims`도 받는다. 발급한 토큰이 담긴 객체로 이행되는 프로미스를 반환한다.

- `verifyToken`: 토큰을 검증한다. 토큰을 인자로 받고, 토큰의 주체와 선택적 제한된 사용자 토큰이 담긴 객체로 이행되는 프로미스를 반환한다.

```ts
import {
  PluginTokenHandler,
  pluginTokenHandlerDecoratorServiceRef,
} from '@backstage/backend-defaults/auth';
import { createServiceFactory } from '@backstage/backend-plugin-api';

const decoratedPluginTokenHandler = createServiceFactory({
  service: pluginTokenHandlerDecoratorServiceRef,
  deps: {},
  async factory() {
    return (defaultImplementation: PluginTokenHandler) =>
      new CustomTokenHandler(defaultImplementation);
  },
});
```

#### 플러그인 토큰에 사용자 정의 클레임 추가하기

데코레이터는 기본 구현에 `additionalClaims`를 넘겨 모든 플러그인 토큰에 사용자 정의 클레임을 추가할 수 있다. 클레임은 토큰을 발급할 때마다 발급하는 플러그인, 대상 플러그인, 그리고 (있다면) 토큰을 대신 발급받는 사용자를 바탕으로 계산된다.

```ts
const pluginTokenClaims = createServiceFactory({
  service: pluginTokenHandlerDecoratorServiceRef,
  deps: {},
  async factory() {
    return (defaultImplementation: PluginTokenHandler) => ({
      verifyToken: token => defaultImplementation.verifyToken(token),
      issueToken: async options =>
        defaultImplementation.issueToken({
          ...options,
          additionalClaims: {
            department: await lookUpDepartment(options.pluginId),
          },
        }),
    });
  },
});
```

사용자 정의 클레임으로 플러그인 토큰의 표준 클레임인 `iss`, `sub`, `aud`, `iat`, `exp`, `obo`를 대체할 수는 없다. 이 중 하나라도 설정하면 토큰 발급이 실패한다. 플러그인 토큰은 각 백엔드가 발급하므로, 클레임을 추가해야 하는 모든 백엔드에 데코레이터를 설치한다.

### 사용자 정의 ExternalTokenHandler 추가하기

`externalTokenHandlersServiceRef`로 기본 구현에 사용자 정의 외부 토큰 핸들러를 추가할 수 있다.

서비스 팩토리는 설정의 토큰 유형(예: 'custom', 'api-key')과 일치하는 `type` 속성이 있는 객체를 반환해야 한다. Backstage는 이 유형의 토큰을 만나면 이 유형과 일치하는 모든 설정 항목으로 `initialize` 메서드를 호출한다. 팩토리는 이 토큰을 처리하고 검증할 토큰 핸들러를 하나 반환하거나 핸들러 배열을 반환할 수 있다.

:::note

토큰을 검증할 때 모든 토큰 핸들러를 시험한다. 성능에 영향을 줄 수 있으므로 토큰 핸들러를 많이 추가할 때는 이 점을 고려한다.

:::

예를 들어 `custom` 유형용 사용자 정의 외부 토큰 핸들러를 추가하려 한다면

설정은 다음과 같다.

```yaml title="in e.g. app-config.production.yaml"
backend:
  auth:
    externalAccess:
      - type: custom
        options:
          customOptions: additional-value
        accessRestrictions:
          - plugin: events
      - type: custom
        options:
          customOptions: another-value
        accessRestrictions:
          - plugin: events
```

사용자 정의 토큰 핸들러는 다음과 같이 구현할 수 있다.

```ts
import {
  ExternalTokenHandler,
  externalTokenHandlersServiceRef,
  createExternalTokenHandler,
} from '@backstage/backend-defaults/auth';
import { createServiceFactory } from '@backstage/backend-plugin-api';

const customExternalTokenHandlers = createServiceFactory({
  service: externalTokenHandlersServiceRef,
  deps: {},
  async factory() {
    return createExternalTokenHandler({
      type: 'custom',
      initialize({ options }) {
        // 설정에서 핸들러 컨텍스트를 초기화한다
        const customOptions = options.getString('customOptions');
        return { customOptions };
      },
      async verifyToken(token, context) {
        // 사용자 정의 토큰 검증 로직을 여기에 둔다
        // 토큰이 유효하지 않으면 undefined를 반환한다
        // 토큰이 유효하면 { subject: 'your-subject' }를 반환한다

        if (token === 'valid-token') {
          return { subject: `custom:${context.customOptions}` };
        }
        return undefined;
      },
    });
  },
});
```

`createExternalTokenHandler` 헬퍼를 쓰면 새 API로 외부 토큰 핸들러를 더 간단하게 만들 수 있다.

- **`type`**: 설정과 일치하는 토큰 핸들러 유형의 문자열 식별자
- **`initialize`**: 이 유형의 설정 항목마다 한 번씩 호출된다. 설정 옵션을 받아 `verifyToken`에 넘길 컨텍스트 객체를 반환한다.
- **`verifyToken`**: 토큰을 검증할 때마다 토큰과 컨텍스트를 받아 호출된다. 유효하면 주체를, 아니면 `undefined`를 반환한다.

```ts
// 외부 API를 호출하는 더 복잡한 핸들러 예제
const apiTokenHandler = createExternalTokenHandler({
  type: 'api-validation',
  initialize({ options }) {
    const apiBaseUrl = options.getString('apiBaseUrl');
    const apiKey = options.getString('apiKey');
    return { apiBaseUrl, apiKey };
  },
  async verifyToken(token, { apiBaseUrl, apiKey }) {
    try {
      const response = await fetch(`${apiBaseUrl}/validate-token`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token }),
      });

      if (response.ok) {
        const { userId } = await response.json();
        return { subject: `api:${userId}` };
      }
    } catch (error) {
      // 오류를 기록하되 던지지 않는다. 유효하지 않은 토큰이면 undefined를 반환한다
    }
    return undefined;
  },
});
```
