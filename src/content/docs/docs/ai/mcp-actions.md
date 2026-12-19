---
title: MCP Actions 백엔드
description: MCP Actions Backend는 액션 레지스트리에 등록된 액션을 MCP 도구로 노출한다.
---

MCP Actions Backend는 [액션 레지스트리](../backend-system/core-services/actions-registry.md)에 등록된 [액션](../backend-system/core-services/actions.md)을 MCP 도구로 노출한다.

## 설치

이 플러그인은 `@backstage/plugin-mcp-actions-backend` 패키지로 설치한다. 백엔드 패키지에 추가하려면 다음 명령을 실행한다.

```bash title="From your root directory"
yarn --cwd packages/backend add @backstage/plugin-mcp-actions-backend
```

그런 다음 백엔드에 플러그인을 추가한다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();
// ...
backend.add(import('@backstage/plugin-mcp-actions-backend'));
// ...
backend.start();
```

## 액션 설정

MCP 도구로 노출할 플러그인 목록을 다음과 같이 `pluginSources` 설정에 채운다.

```yaml
backend:
  actions:
    pluginSources:
      - 'catalog'
      - 'my-custom-plugin'
```

액션 필터링에 관한 자세한 내용은 [액션 필터링 문서](../backend-system/core-services/actions.md#filtering-actions)를 참고한다.

## 액션 속성

액션을 등록할 때 `attributes` 필드를 설정해 액션의 동작을 설명한다. 그러면 클라이언트가 이를 바탕으로 판단할 수 있다. 예를 들어 파괴적인 액션을 호출하기 전에 사용자에게 경고하거나, 읽기 전용 액션은 확인 없이 실행하게 할 수 있다.

기본값은 보수적이다. 설정하지 않으면 액션은 멱등이 아니고 읽기 전용도 아닌 것으로 간주한다. `destructive`의 기본값은 `true`이지만, `readOnly`가 `true`이면 기본값이 `false`가 된다. **기본값이 액션의 특성을 제대로 나타내지 못하면 명시적으로 설정한다.**
전체 속성 정의와 기본값은 [액션 속성 참고 자료](../backend-system/core-services/actions-registry.md#action-attributes-reference)를 참고한다.

## 단일 MCP 서버의 이름과 설명

다음 설정으로 Backstage MCP 서버의 이름과 설명을 지정할 수 있다.

```yaml title="app-config.yaml"
mcpActions:
  name: 'My Company Backstage' # 기본값은 "backstage"
  description: 'Tools for managing your software catalog, creating new services from templates, and exploring your developer portal' # optional
```

:::tip
이름과 설명을 정할 때 다음을 염두에 둔다. 설명은 이 서버를 사용할지 결정하는 AI 에이전트의 관점에서 "이 서버는 무엇인가?"가 아니라 "이 도구로 무엇을 할 수 있는가?"에 답해야 한다. 즉 MCP 프로토콜이나 서버의 정체가 아니라 Backstage의 기능(카탈로그, 스캐폴더 등)을 설명한다.
:::

## 서버 지침

MCP 클라이언트가 서버와 그 도구를 어떻게 사용해야 하는지 설명하는 지침을 제공할 수 있다. 서버는 초기화 과정에서 이 지침을 클라이언트에 반환한다.

```yaml title="app-config.yaml"
mcpActions:
  instructions: 'Inspect existing catalog entities before creating new components.'
```

이름이 지정된 서버라면 서버마다 지침을 따로 설정한다.

## 네임스페이스가 붙은 도구 이름

기본적으로 MCP 도구 이름에는 플러그인 사이의 충돌을 피하기 위해 플러그인 ID 접두사가 붙는다. 예를 들어 `my-custom-plugin`이 `greet-user`로 등록한 액션은 `my-custom-plugin.greet-user`로 노출된다.

하위 호환성 때문에 짧은 이름이 필요하면 이 기능을 끌 수 있다.

```yaml title="app-config.yaml"
mcpActions:
  namespacedToolNames: false
```

## 여러 MCP 서버

기본적으로 플러그인은 사용할 수 있는 모든 액션을 노출하는 MCP 서버 하나를 `/api/mcp-actions/v1`에서 제공한다. `mcpActions.servers`를 설정하면 액션을 목적별 서버 여러 개로 나눌 수 있으며, 각 키가 별도의 MCP 서버 엔드포인트가 된다.

```yaml title="app-config.yaml"
mcpActions:
  servers:
    catalog:
      name: 'Backstage Catalog'
      description: 'Tools for interacting with the software catalog'
      instructions: 'Inspect catalog entities before making changes.'
      filter:
        include:
          - id: 'catalog:*'
    scaffolder:
      name: 'Backstage Scaffolder'
      description: 'Tools for creating new software from templates'
      instructions: 'Use this server after checking the catalog.'
      filter:
        include:
          - id: 'scaffolder:*'
```

이 설정은 MCP 서버 엔드포인트 두 개를 만든다.

- `http://localhost:7007/api/mcp-actions/v1/catalog`
- `http://localhost:7007/api/mcp-actions/v1/scaffolder`

각 서버는 액션 ID에 대한 glob 패턴을 쓰는 include 필터 규칙으로 노출할 액션을 정한다. 예를 들어 `id: 'catalog:*'`는 카탈로그 플러그인이 등록한 모든 액션과 일치한다.

`/api/mcp-actions/v1`의 기본 서버는 `mcpActions.servers` 설정 여부와 관계없이 항상 사용할 수 있으며 등록된 모든 액션을 항상 노출한다. 이름이 지정된 서버는 기본 서버의 부분 집합이므로, 한 액션을 기본 서버와 여러 이름 지정 서버에 동시에 노출할 수 있다.

### 필터 규칙

include와 exclude 필터 규칙은 액션 ID에 대한 glob 패턴과 속성 일치를 지원한다. exclude 규칙이 include 규칙보다 우선한다. include 규칙을 지정하면 액션이 include 규칙 중 하나 이상과 일치해야 노출된다.

```yaml title="app-config.yaml"
mcpActions:
  servers:
    catalog:
      name: 'Backstage Catalog'
      filter:
        include:
          - id: 'catalog:*'
        exclude:
          - attributes:
              destructive: true
```

<a id="authentication-configuration"></a>

## 인증 설정

기본적으로 Backstage 백엔드는 모든 요청에 인증을 요구한다.

<a id="external-access-with-static-tokens"></a>

### 정적 토큰으로 외부 접근하기

:::caution
디바이스 인증이 완성될 때까지 쓰는 임시 우회 방법이다.
:::

:::caution
[서비스 간 인증](../auth/service-to-service-auth.md#access-restrictions) 문서에 설명된 `permission`과 `permissionAttribute` 제한은 정적 토큰에 적용해 MCP 도구로 플러그인에 세분화된 접근 권한(예: `my-plugin.add-item`)을 주는 데 사용할 수 없다. 액션을 개별 플러그인으로 제한하려면 `accessRestrictions`를 사용할 수 있다.
:::

앱 설정에서 정적 토큰으로 외부 접근을 설정한다.

```yaml title="app-config.yaml"
backend:
  auth:
    externalAccess:
      - type: static
        options:
          token: ${MCP_TOKEN}
          subject: mcp-clients
        accessRestrictions:
          - plugin: mcp-actions
          - plugin: catalog
```

안전한 토큰을 생성한다.

```bash
node -p 'require("crypto").randomBytes(24).toString("base64")'
```

`MCP_TOKEN` 환경 변수를 설정하고, MCP 클라이언트가 다음 헤더를 보내도록 설정한다.

```http
Authorization: Bearer <token>
```

외부 접근 토큰과 서비스 간 인증에 관한 자세한 내용은
[서비스 간 인증 문서](../auth/service-to-service-auth.md)를 참고한다.

<a id="oauth-authentication"></a>

### OAuth 인증

MCP Actions Backend는 MCP 사양에 기반한 [Client ID Metadata Documents(CIMD)](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization#client-id-metadata-documents)를 지원한다.

CIMD를 쓰려면 다음 요건을 갖춰야 한다.

- 반드시 [새 프론트엔드 시스템](../frontend-system/architecture/00-index.md)을 사용해야 한다.
- `@backstage/plugin-auth-backend` 플러그인이 설정되어 있어야 한다.
- 새 `@backstage/plugin-auth` 프론트엔드 플러그인이 설정되어 있어야 한다.

다음 단계에 따라 새 `@backstage/plugin-auth` 프론트엔드 플러그인을 설치하고 설정한다.

1. `@backstage/plugin-auth` 프론트엔드 플러그인을 설치한다.

   ```bash
   yarn --cwd packages/app add @backstage/plugin-auth
   ```

2. [기능 디스커버리](../frontend-system/architecture/10-app.md#feature-discovery)를 사용하면 플러그인이 자동으로 추가된다. 명시적으로 등록하고 싶다면 다음과 같이 플러그인을 기능으로 등록한다.

   ```tsx title="packages/app/src/App.tsx"
   import authPlugin from '@backstage/plugin-auth';

   const app = createApp({
     features: [
       // ...other features
       authPlugin,
     ],
   });
   ```

<a id="client-id-metadata-documents"></a>

#### Client ID Metadata Documents

[Client ID Metadata Documents(CIMD)](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization#client-id-metadata-documents)는 MCP 서버에 권장되는 OAuth 인증 방식이다. [MCP 사양](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization)은 SHOULD 수준의 규범 표현으로 CIMD를 기본 클라이언트 등록 방식으로 지정한다.

CIMD를 사용하면 MCP 클라이언트 설정에 토큰을 직접 넣을 필요가 없다. 대신 클라이언트가 사용자를 대신해 토큰을 요청할 수 있다. Cursor나 Claude 같은 MCP 클라이언트에 MCP 서버를 추가하면 Backstage 인스턴스에 승인을 요청하는 팝업이 열린다(`auth` 플러그인이 제공한다).

`auth-backend` 플러그인에서 설정의 `auth.clientIdMetadataDocuments.enabled` 플래그로 CIMD를 활성화한다.

```yaml title="app-config.yaml"
auth:
  clientIdMetadataDocuments:
    enabled: true
    # 선택: 허용할 client_id URL을 재정의한다.
    # 기본값은 Claude, VS Code, ChatGPT Codex, Cursor, 내장
    # Backstage CLI다.
    # 참고: 이 값을 설정하면 Claude, VS Code, ChatGPT Codex,
    # Cursor 기본값을 완전히 대체한다. 내장 CLI 클라이언트는 이 백엔드가
    # 메타데이터 문서를 직접 제공하므로 항상 허용된다.
    # allowedClientIdPatterns:
    #   - 'https://claude.ai/*'
    #   - 'https://vscode.dev/*'
    #   - 'https://chatgpt.com/oauth/codex/*/client.json'
    #   - 'https://cursor.com/oauth/mcp-client.json'
    #   - 'https://my-custom-client.example.com/*'
    # 선택: 허용할 리디렉션 URI를 재정의한다.
    # 기본값은 루프백 주소(localhost, 127.0.0.1, [::1])다.
    # allowedRedirectUriPatterns:
    #   - 'http://localhost:*/*'
    #   - 'http://127.0.0.1:*/*'
    #   - 'http://[::1]:*/*'
```

<a id="pre-registered-clients"></a>

#### 사전 등록 클라이언트

일부 MCP 클라이언트와 통합 플랫폼은 CIMD도 동적 클라이언트 등록(Dynamic Client Registration)도 지원하지 않고, 고정된 클라이언트 ID, 클라이언트 시크릿, 인가 URL과 토큰 URL을 넣는 수동 OAuth 설정만 제공한다. 이런 클라이언트는 설정에 정적으로 등록할 수 있다.

```yaml title="app-config.yaml"
auth:
  staticClients:
    - clientId: my-integration
      clientName: My Integration
      # 선택. 시크릿이 있는 클라이언트는 토큰 엔드포인트에서도 인증해야 한다.
      clientSecret: ${MY_INTEGRATION_CLIENT_SECRET}
      # 리디렉션 URI는 정확히 일치해야 하며 와일드카드는 지원하지 않는다.
      redirectUris:
        - https://integration.example.com/oauth/callback
```

클라이언트 ID는 고유해야 하며 URL이면 안 된다. 클라이언트를 설정할 때 인가 URL로 `<backend-url>/api/auth/v1/authorize`를, 토큰 URL로 `<backend-url>/api/auth/v1/token`을 사용한다. CIMD를 지원하는 클라이언트에는 CIMD를 우선 쓰고, 지원하지 않는 클라이언트에는 사전 등록 클라이언트를 사용한다.

모든 정적 클라이언트는 시크릿이 있는 클라이언트를 포함해 PKCE를 사용해야 한다. 인가 요청마다 새 PKCE 챌린지를 보내고, 코드를 교환할 때 그에 맞는 검증자(verifier)를 보내도록 클라이언트를 설정한다. CIMD 클라이언트를 포함한 모든 클라이언트에 `S256` 챌린지 방식이 필요하다. `plain` 방식은 지원하지 않는다.

정적 클라이언트는 CIMD 클라이언트와 같은 스코프를 사용한다. `openid`, 그리고 리프레시 토큰이 활성화되어 있으면 `offline_access`다.

코드 교환에 `openid` 스코프가 포함되면 클라이언트는 자신의 클라이언트 ID를 audience로, 인가 요청에서 nonce를 보냈다면 그 nonce를 담은 ID 토큰을 받는다. Backstage API를 호출할 때는 액세스 토큰을 사용한다. Backstage는 클라이언트 ID `backstage`를 예약해 두었다.

`auth.staticClients`에서 클라이언트를 제거하고 백엔드를 재시작하면 그 클라이언트에 발급된 미사용 인가 코드와 리프레시 토큰을 더는 교환할 수 없다. HTTP Basic 인증을 쓰는 클라이언트는 Basic 자격 증명을 만들기 전에 클라이언트 ID와 시크릿을 폼 인코딩해야 한다.

기밀 클라이언트(confidential client)는 코드 교환과 리프레시 토큰 요청 모두에서 인증해야 한다. 자격 증명이 없거나 틀리면 `invalid_client`와 함께 HTTP 401을 반환한다. 공개 클라이언트(public client)는 시크릿을 비운 HTTP Basic으로 자신을 식별할 수 있다. 이 방식으로는 기밀 클라이언트를 인증하지 않는다.

#### 동적 클라이언트 등록에서 마이그레이션하기

Backstage는 이전에 실험적 기능으로 동적 클라이언트 등록(DCR)을 지원했다.
이 지원은 [Client ID Metadata Documents](#client-id-metadata-documents)로 대체되어 제거되었다.
설정에서 `auth.experimentalDynamicClientRegistration`을 제거하고
대신 CIMD를 활성화하거나 [사전 등록 클라이언트](#pre-registered-clients)를 설정한다.
CIMD 클라이언트는 메타데이터 문서 URL을 클라이언트 ID로 사용한다. 이전에 등록한
클라이언트 ID와 시크릿은 정적 클라이언트로 명시적으로 설정하지 않으면 더는 동작하지 않는다.

데이터베이스 마이그레이션은 등록된 클라이언트와 그 인가 세션, 오프라인 세션을
삭제한다. 기존 DCR 인가 코드와 리프레시 토큰은 동작하지 않게 되므로,
사용자는 CIMD 클라이언트나 사전 등록 클라이언트로 다시 로그인해야 한다. 이미 발급된 사용자 토큰은
만료될 때까지 유효하다.

<a id="configuring-mcp-clients"></a>

## MCP 클라이언트 설정하기

MCP 서버는 **Streamable HTTP** 프로토콜을 사용한다.

### 엔드포인트

기본 엔드포인트는 `http://localhost:7007/api/mcp-actions/v1`이다.

```json
{
  "mcpServers": {
    "backstage-actions": {
      "url": "http://localhost:7007/api/mcp-actions/v1",
      "headers": {
        "Authorization": "Bearer ${MCP_TOKEN}"
      }
    }
  }
}
```

`${MCP_TOKEN}` 환경 변수에는 [외부 접근용 정적 토큰](#external-access-with-static-tokens)을 넣는다.

### 여러 서버

`mcpActions.servers`를 설정하면 각 서버 키가 URL의 일부가 된다. 예를 들어 서버 이름이 `catalog`와 `scaffolder`라면 다음과 같다.

- `http://localhost:7007/api/mcp-actions/v1/catalog`
- `http://localhost:7007/api/mcp-actions/v1/scaffolder`

```json
{
  "mcpServers": {
    "backstage-catalog": {
      "url": "http://localhost:7007/api/mcp-actions/v1/catalog",
      "headers": {
        "Authorization": "Bearer ${MCP_TOKEN}"
      }
    },
    "backstage-scaffolder": {
      "url": "http://localhost:7007/api/mcp-actions/v1/scaffolder",
      "headers": {
        "Authorization": "Bearer ${MCP_TOKEN}"
      }
    }
  }
}
```

## 메트릭

MCP Actions Backend는 다음 작업에 대한 메트릭을 내보낸다.

- `mcp.server.operation.duration`: 개별 MCP 작업을 처리하는 데 걸린 시간
- `mcp.server.session.duration`: 서버 관점에서 본 MCP 세션의 지속 시간

이 메트릭을 사용할 수 있게 하는 방법은 [OpenTelemetry 튜토리얼](../tutorials/setup-opentelemetry.md)을 참고한다.

## 트레이싱

MCP Actions Backend는 [OpenTelemetry 서버 측 MCP 시맨틱 규칙](https://opentelemetry.io/docs/specs/semconv/gen-ai/mcp/#server)에 따라 [트레이싱 서비스](../backend-system/core-services/tracing.md)로 `tools/call` 호출마다 트레이스 스팬을 내보낸다. 각 스팬은 `tools/call <toolname>` 이름과 server 종류를 사용하며 표준 MCP 속성(`mcp.method.name`, `gen_ai.tool.name`, `gen_ai.operation.name`)을 포함한다. 알려진 Backstage 오류(`InputError`, `NotFoundError` 등)는 잡아서 `isError: true` 도구 응답으로 반환하며, 이때 스팬에 `error.type=tool_error`를 표시한다. 처리되지 않은 예외는 트레이싱 서비스가 자동으로 기록하고 스팬 상태를 `ERROR`로 설정한다.

이 속성 외에도 트레이싱 서비스는 인증된 주체(principal)의 유형을 `backstage.principal.type`(`user`, `service`, `none` 중 하나)으로 자동 첨부한다. 각 `tools/call` 스팬은 `backstage.plugin.id`(예: `catalog`, `scaffolder`)로 호출된 액션을 소유한 플러그인에도 귀속된다. 이 값은 기본값인 `mcp-actions`를 덮어쓰므로, 트레이싱 백엔드에서 MCP 전송 계층이 아니라 원래 플러그인을 기준으로 활동을 필터링할 수 있다.

### 배기지 전파

MCP Actions 라우터는 들어오는 HTTP 요청 헤더에서 OpenTelemetry 컨텍스트를 전파하므로, 트레이스 부모와 배기지(baggage)가 MCP 전송 계층을 거쳐도 유지된다. OpenTelemetry [`gen_ai.*` 속성 레지스트리](https://opentelemetry.io/docs/specs/semconv/registry/attributes/gen-ai/)의 다음 카디널리티가 낮은 식별자 항목은 MCP 클라이언트가 배기지에 설정하면 `tools/call` 스팬의 속성으로 자동 전달된다.

- `gen_ai.agent.id`
- `gen_ai.agent.name`
- `gen_ai.conversation.id`
- `gen_ai.provider.name`
- `gen_ai.request.model`

덕분에 트레이싱 백엔드는 별도 설정 없이 MCP 도구 호출을 원래 에이전트, 대화, 모델과 연관 지을 수 있다. 그 밖의 `gen_ai.*` 배기지 항목은 일부러 전달하지 않는다. 배기지는 임의의 상위 호출자가 설정할 수 있으므로, 접두사로 넓게 필터링하면 클라이언트가 카디널리티가 높거나 페이로드 형태인 키(예: `gen_ai.tool.call.result`, `gen_ai.prompt`)를 스팬에 몰래 실어 [도구 페이로드 수집 플래그](#capturing-tool-arguments-and-results)를 우회할 수 있다.

### 인증된 최종 사용자 수집하기

트레이싱 서비스는 인증된 주체의 아이덴티티를 `enduser.id`(사용자 주체는 사용자 엔티티 참조, 서비스 주체는 서비스 subject)로 추가로 포함할 수 있다. 이 기능은 백엔드 전체 설정 플래그로 제어하며 **기본적으로 비활성화되어 있다**.

```yaml title="app-config.yaml"
backend:
  tracing:
    capture:
      endUser: true # 기본값은 false
```

이 플래그는 MCP Actions만이 아니라 [트레이싱 서비스](../backend-system/core-services/tracing.md)로 스팬을 만드는 모든 플러그인에 적용된다.

<a id="capturing-tool-arguments-and-results"></a>

### 도구 인자와 결과 수집하기

`mcpActions.tracing.capture.toolPayload`를 활성화하면 도구의 입력 인자와 출력 결과가 스팬에 `gen_ai.tool.call.arguments`와 `gen_ai.tool.call.result`로 기록된다.

```yaml title="app-config.yaml"
mcpActions:
  tracing:
    capture:
      toolPayload: true # 기본값은 false
```

:::caution
이 속성에는 엔티티 페이로드, 스캐폴더 입력, 자유 형식 텍스트 같은 민감한 정보가 들어갈 수 있으므로 OpenTelemetry GenAI 시맨틱 규칙에서 옵트인(Opt-In)으로 표시되어 있다. 트레이싱 백엔드의 데이터 처리 방식이 MCP 도구가 받고 만들어 내는 페이로드 종류에 적합할 때만 이 플래그를 활성화한다.
:::

이 스팬을 사용할 수 있게 하는 방법은 [OpenTelemetry 튜토리얼](../tutorials/setup-opentelemetry.md)을 참고한다.

## 문제 해결

### OAuth 인증 중 `invalid_client` 오류

인증할 때 MCP 클라이언트에 `invalid_client` 오류가 나타나면 다음을 확인한다.

1. **설정 위치**: `auth.clientIdMetadataDocuments`(또는 `auth.experimentalDynamicClientRegistration`) 설정은 `backend.auth:`가 아니라 최상위 `auth:` 키 아래에 있어야 한다.

   ```yaml title="app-config.yaml"
   # 올바른 예
   auth:
     clientIdMetadataDocuments:
       enabled: true

   # 잘못된 예 — 동작하지 않는다
   backend:
     auth:
       clientIdMetadataDocuments:
         enabled: true
   ```

2. **VS Code에 캐시된 자격 증명**: VS Code는 이전 시도에서 받은 오래된 OAuth 클라이언트 ID를 캐시할 수 있다. VS Code 명령 팔레트를 열어 `Authentication: Remove Dynamic Authentication Providers`를 실행한 다음, Backstage 항목(예: `localhost:7007`)을 선택해 지운다. MCP 서버를 재시작하고 다시 시도한다.

3. **리디렉션 URI 패턴**: 최근 Backstage 버전을 쓴다면 `allowedRedirectUriPatterns`를 명시적으로 설정해야 할 수 있다. VS Code라면 `vscode.dev`와 루프백 주소 패턴을 포함한다.

   ```yaml title="app-config.yaml"
   auth:
     clientIdMetadataDocuments:
       enabled: true
       allowedRedirectUriPatterns:
         - 'https://vscode.dev/*'
         - 'https://insiders.vscode.dev/*'
         - 'http://localhost:*/*'
         - 'http://127.0.0.1:*/*'
         - 'http://[::1]:*/*'
   ```

4. **새 프론트엔드 시스템 요건**: OAuth 인증에는 [새 프론트엔드 시스템](../frontend-system/architecture/00-index.md)이 필요하다. 기존 프론트엔드 시스템을 쓰고 있다면 OAuth 인증을 사용하기 위해 [새 프론트엔드 시스템으로 마이그레이션](../frontend-system/architecture/00-index.md)한다. 마이그레이션할 수 없다면 대안으로 [정적 토큰](#external-access-with-static-tokens)을 사용한다.
