---
title: 로그인 아이덴티티와 리졸버
description: Backstage 사용자 아이덴티티와 로그인 리졸버 소개
---

기본적으로 Backstage의 모든 인증 프로바이더는 접근 위임(access delegation) 용도로만
설정된다. 이를 통해 Backstage는 사용자를 대신해 외부 시스템에 리소스와 액션을
요청할 수 있다. 예를 들어 CI에서 빌드를 다시 실행할 수 있다.

인증 프로바이더로 사용자를 로그인시키려면 프로바이더에 로그인을 명시적으로
활성화하고, 외부 아이덴티티를 Backstage 안의 사용자 아이덴티티로 어떻게 매핑할지도
알려 줘야 한다. 이는 내장 로그인 리졸버를 고르거나 직접 리졸버를 제공해서 한다.
두 방법 모두 아래에서 설명한다.

## 빠른 시작

`npx @backstage/create-app`으로 만든 Backstage 프로젝트에는
[게스트 인증 프로바이더](./guest/provider.md)가 설정되어 있다. 이
프로바이더는 모든 사용자가 하나의 "guest" 아이덴티티를 공유하게 한다. 테스트나
로컬에서 빠르게 시작할 때는 유용하지만 프로덕션에서 쓰기에는 안전하지 않으며,
이 프로바이더는 프로덕션에서 동작하지 않는다.

그래서 Backstage 인스턴스를 세울 때 초기에 할 일 중 하나는 프로덕션에 쓸 수 있는
인증 프로바이더를 고르는 것이다. 전체 프로바이더 목록과 설치·설정 방법은
[인증 개요 페이지](./index.md)를 참고한다.

<a id="backstage-user-identity"></a>

## Backstage 사용자 아이덴티티

Backstage의 사용자 아이덴티티는 크게 두 가지 정보로 이루어진다. 사용자
[엔티티 참조](../features/software-catalog/references.md)와 소유권 참조 집합이다.
사용자가 로그인하면 Backstage 토큰이 생성되고, 이 토큰으로 Backstage 생태계 안에서
사용자를 식별한다.

사용자 엔티티 참조는 Backstage에 로그인한 사용자를 고유하게 식별해야 한다.
소프트웨어 카탈로그에도 일치하는 사용자 엔티티가 있는 편이 좋지만 필수는 아니다.
카탈로그에 사용자 엔티티가 있으면 사용자에 관한 추가 데이터를 저장하는 데 쓸 수 있다.
이것이 있어야 동작하는 플러그인도 있을 수 있다.

소유권 참조도 엔티티 참조이며, 마찬가지로 이 엔티티들이 카탈로그에 있는 편이
좋지만 필수는 아니다. 소유권 참조는 사용자가 소유권을 주장하는 참조 집합으로,
사용자가 무엇을 소유하는지 판단하는 데 쓰인다. 예를 들어 사용자
Jane(`user:default/jane`)은 소유권 참조로 `user:default/jane`,
`group:default/team-a`, `group:default/admins`를 가질 수 있다. 이 소유권 클레임에 따르면
`user:jane`, `team-a`, `admins` 중 하나가 소유자로 표시된 엔티티는 모두
Jane이 소유한 것으로 간주된다.

소유권 클레임에는 사용자 엔티티 참조 자체가 들어 있는 경우가 많지만 필수는 아니다.
소유권 클레임은 `maintainer`나 `operator` 상태 클레임처럼 소유권과 비슷한 다른
관계를 판단하는 데도 쓸 수 있다는 점도 알아 두자.

사용자 아이덴티티를 담는 Backstage 토큰은 JWT다. 사용자 엔티티 참조는 페이로드의
`sub` 클레임에 저장된다. 소유권 참조는 기존 백엔드 시스템에서는 사용자 정의 `ent`
클레임에 저장되지만, 새 시스템에서는 인증 백엔드의 사용자 정보 API 엔드포인트로
제공된다. 사용자 참조와 소유권 참조는 항상 전체 엔티티 참조여야 하며, `jane`이나
`user:jane` 같은 줄임 표기를 쓰면 안 된다.

로그인 리졸버가 `ctx.issueToken`을 호출하면 `sub`와 `ent` 클레임의 엔티티 참조는
정규 형식으로 변환된다. 예를 들어 `User:default/Jane`은 `user:default/jane`이 된다.
`ent`의 중복 참조는 제거된다. `ent` 클레임을 생략하면 정규화된 `sub` 하나만 담은
목록이 기본값이 된다.

<a id="sign-in-resolvers"></a>

## 로그인 리졸버

:::caution
로그인 리졸버는 누가 어떤 아이덴티티로 Backstage 인스턴스에 접근하는지를 정하는
요소이므로 설정할 때 주의해야 한다. 항상 **인증 프로바이더 하나에 로그인 리졸버
하나만** 설정한다. 로그인 리졸버를 더 둘 이유는 사용자가 여러 방법으로 Backstage에
로그인하게 하려는 경우뿐인데, 이렇게 하면 계정 탈취 위험이 커진다.
:::

사용자를 Backstage에 로그인시키려면 서드파티 인증 프로바이더의 사용자 아이덴티티를
Backstage 사용자 아이덴티티로 매핑해야 한다. 이 매핑은 조직과 인증 프로바이더에 따라
크게 다를 수 있어서 사용자 아이덴티티를 판단하는 기본 방법은 없다. 대신 로그인에 쓸
인증 프로바이더에는 로그인 리졸버를 설정해야 한다. 로그인 리졸버는 이 사용자
아이덴티티 매핑을 만드는 함수다.

로그인 리졸버 함수의 입력은 해당 인증 프로바이더로 로그인에 성공한 결과와, 사용자를
조회하고 토큰을 발급하는 여러 헬퍼가 담긴 컨텍스트 오브젝트다. 바로 쓸 수 있는 내장
로그인 리졸버도 여럿 있으며, 조금 뒤에서 다룬다.

여러 인증 프로바이더를 로그인에 쓰도록 설정할 수는 있지만 이때는 주의해야 한다.
여러 인증 프로바이더 사이에 겹치는 사용자가 없게 하거나, 여러 프로바이더로 로그인할
수 있는 사용자는 항상 같은 Backstage 아이덴티티를 얻게 하는 것이 가장 좋다.
대부분의 조직에서는 로그인 방법을 하나만 제공하는 것이 가장 합리적이다.

### 내장 리졸버 사용하기

대부분의 인증 프로바이더에는 고를 수 있는 내장 로그인 리졸버가 있다. 가장 흔한
유스케이스를 대상으로 하므로, 필요에 맞으면 코드를 전혀 쓰지 않고 하나 이상을
고르면 된다. 그래도 선택은 해야 한다. 위에서 말했듯 내장 리졸버가 있어도 기본으로
선택된 것은 없다.

내장 로그인 리졸버는 [앱 설정](../conf/index.md)에서 해당 프로바이더 설정 옆에
지정한다. 다음은 GitHub 예시다.

```yaml title="in e.g. app-config.yaml"
auth:
  environment: development
  providers:
    github:
      development:
        clientId: ${AUTH_GITHUB_CLIENT_ID}
        clientSecret: ${AUTH_GITHUB_CLIENT_SECRET}
        enterpriseInstanceUrl: ${AUTH_GITHUB_ENTERPRISE_INSTANCE_URL}
        signIn:
          resolvers:
            - resolver: userIdMatchingUserEntityAnnotation
```

쓸 수 있는 리졸버 목록은 프로바이더마다 다르다. 업스트림 프로바이더 서비스가
반환하는 정보 모델에 따라 달라지는 경우가 많기 때문이다. 목록은 각 프로바이더의
문서를 참고한다.

위 예시의 `userIdMatchingUserEntityAnnotation`은 GitHub 프로바이더 전용이다.
모든 인증 프로바이더에 공통인 `emailMatchingUserEntityProfileEmail`이나
`emailLocalPartMatchingUserEntityName` 리졸버를 골라도 된다.

:::caution
이메일 기반 로그인 리졸버를 쓸 때는 설정한 인증 프로바이더가 의도한 사용자만
로그인하게 하고, 아이덴티티마다 신뢰할 수 있는 이메일 주소를 제공하는지 확인한다.
이 주소는 프로바이더가 검증했거나, 변경할 수 없고 신뢰할 수 있는 조직 소스에서
프로비저닝된 것이어야 한다. 일치하는 카탈로그 사용자가 있다는 것만으로는
로그인하는 사용자가 그 주소를 실제로 소유한다고 확인되지 않는다.
:::

:::caution
`emailLocalPartMatchingUserEntityName` 리졸버를 쓸 때는 권한이 있는 사용자만
로그인할 수 있도록 `allowedDomains` 옵션을 설정할 것을 강력히 권장한다.
:::

`emailLocalPartMatchingUserEntityName` 리졸버를 쓴다면 다음과 같이
`allowedDomains` 옵션도 설정하는 것이 좋다.

```yaml title="Within the provider configuration"
auth:
  providers:
    github:
      development:
        ...
        signIn:
          resolvers:
            - resolver: emailLocalPartMatchingUserEntityName
              allowedDomains:
                - acme.org
```

<a id="building-custom-resolvers"></a>

### 사용자 정의 리졸버 만들기

내장 리졸버가 맞지 않으면 코드로 완전히 사용자 정의한 로그인 리졸버를 제공할 수도
있다. [사용 가능한 프로바이더 중 하나](./index.md)의 설치 안내를 따랐다면 아마
백엔드에 의존성 하나와 코드 한 줄, 그리고 약간의 설정을 추가했을 것이다.

GitHub를 예로 들면 백엔드 코드에서 관련된 부분은 다음과 같다.

```ts title="in packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-auth-backend'));
backend.add(import('@backstage/plugin-auth-backend-module-github-provider'));
```

사용자 정의 로그인 리졸버를 제공하려면 일반적으로 마지막 import를 지우고, 같은
패키지의 기능을 써서 프로바이더를 직접 만든다.

`app-config.yaml`의 `auth` 설정에 `resolvers` 필드가 없는지 확인한다. 있으면
그쪽이 우선한다.

```yaml title="in e.g. app-config.yaml"
auth:
  environment: development
  providers:
    github:
      development:
        clientId: ${AUTH_GITHUB_CLIENT_ID}
        clientSecret: ${AUTH_GITHUB_CLIENT_SECRET}
        enterpriseInstanceUrl: ${AUTH_GITHUB_ENTERPRISE_INSTANCE_URL}
/* highlight-remove-start */
        signIn:
          resolvers:
            - resolver: userIdMatchingUserEntityAnnotation
/* highlight-remove-end */
```

```ts title="in packages/backend/src/index.ts"
/* highlight-add-start */
import { createBackendModule } from '@backstage/backend-plugin-api';
import { githubAuthenticator } from '@backstage/plugin-auth-backend-module-github-provider';
import {
  authProvidersExtensionPoint,
  createOAuthProviderFactory,
} from '@backstage/plugin-auth-node';

const customAuth = createBackendModule({
  // 대상 플러그인이 auth이므로 이 ID는 정확히 "auth"여야 한다
  pluginId: 'auth',
  // 이 ID는 고유해야 하지만 무엇이든 될 수 있다
  moduleId: 'custom-auth-provider',
  register(reg) {
    reg.registerInit({
      deps: { providers: authProvidersExtensionPoint },
      async init({ providers }) {
        providers.registerProvider({
          // 이 ID는 실제 프로바이더 설정과 일치해야 한다. 예를 들어
          // auth.providers.github를 가리킨다면 "github"여야 한다.
          providerId: 'github',
          // OAuth 기반이 아니라 프록시 기반 프로바이더라면
          // createProxyAuthProviderFactory를 대신 쓴다
          factory: createOAuthProviderFactory({
            authenticator: githubAuthenticator,
            async signInResolver(info, ctx) {
              /*********************************************************************
               * 사용자 정의 리졸버 코드는 여기에 둔다. 이 글 아래쪽을 참고한다!     *
               * "info"는 업스트림(여기서는 github)의 로그인 결과이고,              *
               * "ctx"에는 토큰 발급 등에 유용한 유틸리티가 들어 있다.              *
               *********************************************************************/
            },
          }),
        });
      },
    });
  },
});
/* highlight-add-end */

backend.add(import('@backstage/plugin-auth-backend'));
/* highlight-remove-next-line */
backend.add(import('@backstage/plugin-auth-backend-module-github-provider'));
/* highlight-add-next-line */
backend.add(customAuth);
```

올바른 ID를 만드는 규칙은 [이름 짓기 패턴 문서](../backend-system/architecture/08-naming-patterns.md)를
참고한다. 이 예시에서는 모듈 선언을 `packages/backend/src/index.ts`에 바로 넣었지만
단순하게 보여 주기 위해서일 뿐이다. 다른 패키지를 포함해 원하는 곳 어디에 두고
그곳에서 import해도 된다.

`createOAuthProviderFactory` / `createProxyAuthProviderFactory` 함수에는 프로필과
상태 변환을 위한 옵션이 더 있다. 여기서는 다루지 않지만 필요할 때를 위해 알아 두면 좋다.

그렇다면 일반적인 로그인 리졸버 콜백 본문은 어떤 모습일까? 다음은 예시다.

```ts
// ...
async signInResolver(info, ctx) {
  const { profile: { email } } = info;

  // 프로필에 이메일 주소가 항상 있다는 보장은 없다.
  // `info.result`에서 프로바이더별 정보를 더 찾을 수도 있다.
  // 보통 `fullProfile` 오브젝트와, 추가 조회에 쓸 수 있는 ID 토큰이나
  // 액세스 토큰이 들어 있다.
  if (!email) {
    throw new Error('User profile contained no email');
  }

  // 여기에 직접 만든 검증 로직을 넣을 수 있다.
  // 위와 같이 오류를 던지면 로그인을 막을 수 있다.
  myEmailValidator(email);

  // 이 예시 리졸버는 이메일의 로컬 부분을 이름으로 그대로 쓴다.
  const [name] = email.split('@');

  // 이 헬퍼 함수는 카탈로그에서 사용자를 조회해 로그인을 처리한다.
  // 조회는 참조, 어노테이션, 사용자 정의 필터 중 하나로 할 수 있다.
  //
  // 이 헬퍼는 사용자 토큰도 발급하며, 표준 그룹 멤버십 로직으로
  // 사용자의 소유권 참조를 정한다.
  //
  // ctx에는 다른 메서드도 많으니 자유롭게 살펴보자!
  return ctx.signInWithCatalogUser({
    entityRef: { name },
  });
}
```

로그인 리졸버 함수에서 오류를 던지면 로그인 시도는 즉시 거부되고, 오류 내용이
사용자 인터페이스에 표시된다.

`ctx` 컨텍스트에는 여러 방식으로 토큰을 발급하는
[유용한 함수가 여럿 있다](https://backstage.io/api/stable/types/_backstage_plugin-auth-node.AuthResolverContext.html).

### 사용자 정의 소유권 판단

로그인 중에 일어나는 멤버십 판단과 토큰 생성을 더 세밀하게 제어하려면
`ctx.signInWithCatalogUser`를 저수준 호출 여러 개로 바꿀 수 있다.

```ts
// File: packages/backend/src/plugins/auth.ts

// ...
async signInResolver({ profile: { email } }, ctx) {
  if (!email) {
    throw new Error('User profile contained no email');
  }

  // 이 단계는 카탈로그를 호출해 사용자 엔티티를 조회한다. 예를 들어
  // 다른 외부 시스템 호출로 바꿀 수도 있다.
  const { entity } = await ctx.findCatalogUser({
    annotations: {
      'acme.org/email': email,
    },
  });

  // 이 단계에서는 표준 로직으로 사용자 엔티티에서 소유권 참조를 추출한다.
  // 엔티티 자신에 대한 참조와, 대상 `kind`가 `Group`인
  // 각 `memberOf` 관계의 대상을 사용한다.
  //
  // 카탈로그 조회를 엔티티를 반환하지 않는 다른 방식으로 바꿨다면
  // 이 단계도 바꿔야 한다.
  //
  // 예를 들어 특정 그룹을 걸러 내고 싶을 때도 바꿀 수 있다.
  //
  // `ctx.resolveOwnershipEntityRefs(...)`는 기본적으로 사용자가 직접
  // MEMBER_OF 관계를 맺은 그룹만 포함한다.
  // 사용자가 간접적으로 속한 그룹을 클레임 배열에 넣어도 전혀 문제없지만,
  // 지금은 카탈로그가 이 그룹 목록에 직접 접근하는 방법을 제공하지 않는다.
  const { ownershipEntityRefs } = await ctx.resolveOwnershipEntityRefs(entity);

  // 마지막 단계는 토큰 발급이다. 앞으로 옵션이 더 생길 수 있다.
  return ctx.issueToken({
    claims: {
      sub: stringifyEntityRef(entity),
      ent: ownershipEntityRefs,
    },
  });
}
```

<a id="sign-in-without-users-in-the-catalog"></a>

### 카탈로그에 사용자 없이 로그인하기

:::caution
사용자가 카탈로그에 있는지 확인하지 않고 로그인시키는 것은 위험할 수 있다.
예를 들어 이메일 도메인을 확인하는 식으로, 사용자 정의 리졸버가 예상한 사용자만
로그인하게 하는지 꼼꼼히 확인한다.
:::

카탈로그를 조직 데이터로 채우면 소프트웨어 생태계를 더 강력한 방식으로 탐색할 수
있지만, 늘 가능하거나 우선순위가 높은 선택지는 아닐 수 있다. 카탈로그에 사용자
엔티티가 채워져 있지 않아도 사용자를 로그인시킬 수는 있다.

##### 카탈로그 사용자 요구 사항을 우회하는 사용자 정의 로그인 리졸버

지금은 이 시나리오를 위한 내장 로그인 리졸버가 없으므로 직접 구현해야 할 수 있다.

카탈로그에 없는 사용자를 로그인시키려면 위 예시에서 카탈로그 조회 단계만 건너뛰면
된다. 사용자를 조회하는 대신, 확보한 정보로 바로 토큰을 발급한다. 한 가지
주의할 점은 소유권 참조를 정하기가 까다로울 수 있다는 것이다. 다만 외부 서비스를
조회하는 등의 방법으로 해결할 수 있다. 보통은 최소한 사용자 자신을 유일한 소유권
참조로 쓰는 것이 좋다.

카탈로그를 사용자 허용 목록으로 쓰지 않게 되므로, 로그인할 수 있는 사용자를
제한하는 것이 중요한 경우가 많다. 아래 예시처럼 이메일 도메인을 간단히 확인할 수도
있고, 전달받은 결과 오브젝트의 사용자 액세스 토큰으로 사용자가 속한 GitHub 조직을
조회할 수도 있다.

```ts
import { stringifyEntityRef, DEFAULT_NAMESPACE } from '@backstage/catalog-model';

// ...
async signInResolver({ profile }, ctx) {
  if (!profile.email) {
    throw new Error(
      'Login failed, user profile does not contain an email',
    );
  }
  // 이메일을 로컬 부분과 도메인으로 나눈다.
  const [localPart, domain] = profile.email.split('@');

  // 다음으로 이메일 도메인을 확인한다. 외부 서비스에서 사용자를
  // 조회하지 않는다면 이런 확인을 넣는 것을 권장한다.
  if (domain !== 'acme.org') {
    throw new Error(
      `Login failed, '${profile.email}' does not belong to the expected domain`,
    );
  }

  // `stringifyEntityRef`를 쓰면 참조 형식이 올바르게 맞춰진다
  const userEntity = stringifyEntityRef({
    kind: 'User',
    name: localPart,
    namespace: DEFAULT_NAMESPACE,
  });
  return ctx.issueToken({
    claims: {
      sub: userEntity,
      ent: [userEntity],
    },
  });
}
```

##### `dangerouslyAllowSignInWithoutUserInCatalog` 옵션 사용하기

이 요구 사항을 우회하는 또 다른 방법은 리졸버에 `dangerouslyAllowSignInWithoutUserInCatalog` 옵션을 켜는 것이다.
사용자 인증은 평소처럼 이루어지지만, 이 설정은 사용자가 카탈로그에 있는지 확인하는 검사를 건너뛴다.
카탈로그에서 사용자 엔티티를 찾지 못해도 리졸버 수준에서 얻을 수 있는 식별 정보로 Backstage 사용자 토큰이 발급된다.

예시는 다음과 같다.

```yaml title="Within the provider configuration"
auth:
  providers:
    github:
      development:
        ...
        signIn:
          resolvers:
            - resolver: emailLocalPartMatchingUserEntityName
              dangerouslyAllowSignInWithoutUserInCatalog: true
```

:::caution
프로덕션에서 이 옵션을 켜면 보안 위험이 생긴다.
:::

이 옵션을 켜면 Backstage에 온보딩되지 않은 예상치 못한 사용자에게 접근이 허용될 수
있다. 로그인한 사용자와 연결할 사용자 엔티티가 없으므로 권한이 예상대로 적용되지
않을 수 있으며, 이런 사용자는 게스트 사용자와 같은 권한을 갖게 된다. 특히 권한
시스템을 쓸 때는 이런 사용자에게 부여되는 권한을 신중하게 검토해야 한다.

## 사용자 정의 사용자 토큰 클레임

인증 백엔드에 사용자 토큰 클레임 프로바이더를 설치하면 사용자 토큰에 직접 정한 클레임을 추가할 수 있다. 각 프로바이더는 사용자 토큰이 발급될 때마다 호출되며, 토큰에 추가할 클레임을 반환한다.

실험적 기능이므로 이 익스텐션 포인트는 `alpha` 진입점에서만 제공되며 이후 릴리스에서 바뀔 수 있다.

```ts
import { createBackendModule } from '@backstage/backend-plugin-api';
import { userTokenClaimsExtensionPoint } from '@backstage/plugin-auth-node/alpha';

export const authModuleDepartmentClaims = createBackendModule({
  pluginId: 'auth',
  moduleId: 'department-claims',
  register(reg) {
    reg.registerInit({
      deps: { claims: userTokenClaimsExtensionPoint },
      async init({ claims }) {
        claims.addUserTokenClaimsProvider({
          async getAdditionalClaims({ identity }) {
            return {
              claims: {
                department: await lookUpDepartment(identity.userEntityRef),
              },
            };
          },
        });
      },
    });
  },
});
```

프로바이더는 몇 개든 설치할 수 있다. 프로바이더가 `sub`나 `ent` 같은 표준 클레임을 설정하거나, 둘 이상의 프로바이더 또는 프로바이더와 로그인 리졸버가 같은 클레임을 설정하면 토큰 발급이 실패한다.

이 클레임은 백엔드가 대리(on-behalf-of) 요청에 함께 보내는 제한된 사용자 토큰에도 들어간다. Backstage 1.58보다 오래된 버전을 실행하는 백엔드는 이 제한된 사용자 토큰을 만들 수 없다. 그러므로 배포의 모든 백엔드가 Backstage 1.58 이상을 실행할 때만 프로바이더를 설치한다. 그렇지 않으면 오래된 버전을 실행하는 백엔드의 대리 요청이 실패한다.

프로바이더는 세션이 갱신될 때를 포함해 사용자 토큰이 발급될 때마다 호출된다. 그러므로 조회 결과를 캐시하는 식으로 빠르게 동작하게 한다.

플러그인 간 토큰에 클레임을 추가하려면 [PluginTokenHandler 데코레이션](./service-to-service-auth.md#plugintokenhandler-decoration)을 참고한다.

## 프로필 변환

사용자 정의 로그인 리졸버처럼 사용자 정의 프로필 변환 함수도 작성할 수 있다. 이 함수는
인증 응답을 검증하고 사용자에게 보여 줄 프로필로 변환한다. 표시 이름이나 프로필 사진
같은 것을 여기서 바꿀 수 있다.

사용자를 인가하고 검증하는 곳도 여기다. 사용자가 Backstage에 접근하면 안 되는 경우
오류를 던지면 된다.

```ts
const customAuth = createBackendModule({
  // 대상 플러그인이 auth이므로 이 ID는 정확히 "auth"여야 한다
  pluginId: 'auth',
  // 이 ID는 고유해야 하지만 무엇이든 될 수 있다
  moduleId: 'custom-auth-provider',
  register(reg) {
    reg.registerInit({
      deps: { providers: authProvidersExtensionPoint },
      async init({ providers }) {
        providers.registerProvider({
          // 이 ID는 실제 프로바이더 설정과 일치해야 한다. 예를 들어
          // auth.providers.github를 가리킨다면 "github"여야 한다.
          providerId: 'github',
          // OAuth 기반이 아니라 프록시 기반 프로바이더라면
          // createProxyAuthProviderFactory를 대신 쓴다
          factory: createOAuthProviderFactory({
            authenticator: githubAuthenticator,
            async profileTransform(result, ctx) {
              /**********************************************************************
               * 사용자 정의 변환 코드는 여기에 둔다!                                *
               * "info"는 업스트림(여기서는 github)의 로그인 결과이고,               *
               * "ctx"에는 유용한 유틸리티가 들어 있다.                              *
               **********************************************************************/
              return {
                profile: {
                  email,
                  picture,
                  displayName,
                },
              };
            },
          }),
        });
      },
    });
  },
});
```

만든 모듈은 위에서처럼 `backend.add`로 추가하는 것을 잊지 말자.

## 흔한 로그인 리졸버 오류

로그인 리졸버에서 흔히 만나는 오류는 두 가지다.

첫 번째는 "The 'Auth Provider Name' provider is not configured to support sign-in"이다. GitHub 인증 프로바이더에서는 다음과 같이 나타난다.

![GitHub 프로바이더가 로그인을 지원하도록 설정되지 않음](../assets/auth/github-provider-not-configured-to-support-sign-in.png)

이 오류의 원인은 다음과 같다.

- 인증 프로바이더 설정에 `signIn.resolvers`가 추가되지 않았다. 추가하면 오류가 해결된다.
- 인증 프로바이더 설정에 문법 오류가 있다. `yarn backstage-cli config:check --strict`를 실행하면 문법 오류를 찾는 데 도움이 된다.

두 번째로 흔한 오류는 "Failed to sign-in, unable to resolve user identity"다. GitHub 인증 프로바이더에서는 다음과 같이 나타난다.

![로그인 실패, 사용자 아이덴티티를 확인할 수 없음](../assets/auth/github-unable-to-resolve-identity.png)

이 오류는 설정한 로그인 리졸버가 카탈로그에서 일치하는 사용자를 찾지 못해서 생긴다. 해결하려면 조직에서 이 데이터의 기준이 되는 소스에서 사용자(User)와 그룹(Group) 데이터를 가져와야 한다. [Entra ID(Azure AD/MS Graph)](../integrations/azure/org.md), [GitHub](../integrations/github/org.md), [GitLab](../integrations/gitlab/org.md) 등의 기존 조직 데이터 프로바이더를 쓰거나, 맞는 것이 없으면 [사용자 정의 엔티티 프로바이더](../features/software-catalog/external-integrations/entity-providers.md)를 만들 수 있다.
