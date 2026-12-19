---
title: 오프라인 접근
description: Backstage CLI와 MCP 클라이언트에서 갱신 토큰으로 수명이 긴 세션을 활성화하고 취소하는 방법
---

기본적으로 Backstage 사용자 토큰은 수명이 짧다. [Backstage CLI](../tooling/cli/module-auth.md)나
[MCP 클라이언트](../ai/mcp-actions.md#oauth-authentication)처럼 인증 백엔드의 OAuth
흐름으로 로그인하는 클라이언트는 `offline_access` 스코프로 오프라인 접근을 요청할 수도
있다. 그러면 갱신 토큰을 받게 되고, 이 토큰으로 사용자가 다시 로그인하지 않아도 새
사용자 토큰을 얻을 수 있다.

각 갱신 토큰은 인증 백엔드 데이터베이스에 저장되는 오프라인 세션에 속한다. 최초
액세스 토큰과 갱신된 액세스 토큰의 `client_id` 클레임은 세션을 시작한 OAuth
클라이언트를 식별한다.

## 오프라인 접근 활성화하기

오프라인 접근은 기본적으로 꺼져 있다. `app-config.yaml`에서 활성화한다.

```yaml title="app-config.yaml"
auth:
  experimentalRefreshToken:
    enabled: true
```

꺼져 있을 때 `offline_access` 스코프를 요청한 클라이언트는 로그인은 되지만 갱신 토큰을
받지 못한다.

## 세션 수명 설정하기

`auth.experimentalRefreshToken` 아래에서 다음 옵션을 쓸 수 있다.

| 옵션                                     | 기본값    | 설명                                                                                                   |
| ---------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------ |
| `tokenLifetime`                          | `30 days` | 갱신 토큰을 쓰지 않을 때 유효한 기간. 쓸 때마다 갱신 토큰이 새 토큰으로 교체된다.                       |
| `maxRotationLifetime`                    | `1 year`  | 얼마나 자주 쓰는지와 관계없는 세션의 최대 수명. 이 기간이 지나면 사용자가 다시 로그인해야 한다.         |
| `maxTokensPerUser`                       | `20`      | 사용자당 최대 세션 수. 한도에 도달하면 가장 오래전에 쓴 세션이 제거된다.                               |
| `dangerouslyDisableCatalogPresenceCheck` | `false`   | 토큰 갱신 시 사용자가 카탈로그에 아직 있는지 확인하는 검사를 끈다. [아래](#users-removed-from-the-catalog)를 참고한다. |

클라이언트는 사용자당 세션을 최대 하나만 갖는다. 같은 클라이언트로 다시 로그인하면
이전 세션이 교체된다.

## 세션 종료하기

### 클라이언트에서 로그아웃하기

클라이언트는 표준 취소(revocation) 엔드포인트인 `/api/auth/v1/revoke`로 자신의 갱신
토큰을 취소할 수 있다. 요청에는 클라이언트를 식별하는 `client_id`가 있어야 한다.

### 사용자의 모든 세션 취소하기

다른 백엔드 서비스는 사용자의 모든 오프라인 세션을 한 번에 취소할 수 있다. 예를 들어
관리자가 모든 클라이언트에서 사용자를 로그아웃시켜야 할 때 쓴다. 본문에 사용자 엔티티
참조를 담아 `/api/auth/v1/offline-sessions/revoke`로 `POST` 요청을 보낸다.

```json
{ "userEntityRef": "user:default/jane.doe" }
```

응답에는 취소된 세션 수가 들어 있다. 예: `{ "revokedCount": 2 }`. 모든 취소는 감사
이벤트로 기록된다.

[서비스 자격 증명](./service-to-service-auth.md)만 받으므로 사용자는 이 엔드포인트를
직접 호출할 수 없다. 요청이 허용되는지 확인하는 책임은 호출하는 서비스에 있다. 예를
들어 관리자에게만 이 엔드포인트를 노출할 수 있다.

<a id="users-removed-from-the-catalog"></a>

### 카탈로그에서 제거된 사용자

토큰이 갱신될 때 인증 백엔드는 사용자 엔티티가 카탈로그에 아직 있는지 확인한다.
없으면 세션이 취소되고 갱신이 실패한다. Backstage 인스턴스에서
[카탈로그에 사용자 없이 로그인하기](./identity-resolver.md#sign-in-without-users-in-the-catalog)를
허용한다면 `dangerouslyDisableCatalogPresenceCheck`를 설정해 이 검사를 끌 수 있다.
이 검사를 끄면 제거된 사용자의 세션은 만료될 때까지 유효하다.

### 이미 발급된 액세스 토큰

세션을 취소하면 클라이언트는 새 사용자 토큰을 얻지 못한다. 이미 발급된 사용자 토큰은
만료될 때까지 유효하다.
[`auth.backstageTokenExpiration`](https://github.com/backstage/backstage/blob/master/plugins/auth-backend/README.md#configuring-token-expiration-in-app-config)으로
유효 기간을 줄일 수 있다.
