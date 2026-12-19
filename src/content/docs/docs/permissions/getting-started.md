---
title: 시작하기
description: 통합 담당자로서 권한 프레임워크를 시작하는 방법
---

Backstage 통합 담당자는 정책을 작성해 권한을 제어한다. 정책은 쉽게 말해 사용자와 (선택적) 리소스에 대한 특정 동작의 인가 요청을 받아, 그 권한을 인가할지 여부를 결정해 반환하는 비동기 함수이다. 통합 담당자는 정책을 처음부터 직접 구현하거나, 다른 사람이 작성한 재사용 가능한 정책을 도입할 수 있다.

## 사전 요구 사항

권한 프레임워크는 다른 Backstage 시스템 몇 가지에 의존한다. 정책 작성에 들어가기 전에 이 시스템들을 먼저 설정해야 한다.

### Backstage를 최신 버전으로 업그레이드

사용 중인 Backstage에 권한과 관련된 최신 기능이 모두 들어 있게 하려면 최신 버전으로 업그레이드해야 한다. [Backstage 업그레이드 도우미](https://backstage.github.io/upgrade-helper/)를 쓰면 업그레이드 중 필요한 변경을 빠뜨리지 않았는지 확인하기 좋다.

### 로그인할 때 그룹 멤버십을 채우는 아이덴티티 리졸버 제공

**참고**: 기존 Backstage 인스턴스에서 작업한다면 어떤 형태로든 아이덴티티 리졸버가 이미 설정되어 있을 가능성이 크다.

Backstage의 다른 많은 부분처럼 권한 프레임워크도 그룹 멤버십 정보를 활용한다. 사용자를 설정에 일일이 나열하지 않고 그룹으로 정책을 작성할 수 있어 정책 작성이 단순해진다. 그룹 멤버십은 조건부 권한에도 자주 유용하다. 예를 들어 사용자가 엔티티를 소유한 그룹의 멤버일 때 그 엔티티에 대한 동작 권한을 부여할 수 있다.

[IdentityResolver 문서](../auth/identity-resolver.md)에서 로그인할 때 그룹 멤버십을 확인하는 과정을 설명한다.

## 사용자 정의 권한 정책 만들기

`yarn new`로 새 모듈의 뼈대를 만들어 사용자 정의 권한 정책을 만들고, 프레임워크가 올바르게 설정되었는지 검증한다.

1. Backstage에는 모두 허용하는 기본 정책이 들어 있다. 사용자 정의 정책이 적용되도록 이를 제거한다. 백엔드에서 다음 줄을 제거한다.

   ```ts title="packages/backend/src/index.ts"
   // permission plugin
   backend.add(import('@backstage/plugin-permission-backend'));
   /* highlight-remove-start */
   backend.add(
     import('@backstage/plugin-permission-backend-module-allow-all-policy'),
   );
   /* highlight-remove-end */
   ```

2. Backstage 루트 디렉터리에서 새 권한 정책 모듈의 뼈대를 만든다. 프롬프트가 나오면 모듈 ID로 `custom`을 입력한다.

   ```bash title="from your Backstage root directory"
   yarn new --select permission-policy-module
   ```

   뼈대로 만든 모듈의 `src/policy/`에는 기본적으로 모든 요청을 허용하는 정책 클래스가 있다.

   ```ts
   import { UserInfoService } from '@backstage/backend-plugin-api';
   import {
     AuthorizeResult,
     PolicyDecision,
   } from '@backstage/plugin-permission-common';
   import {
     PermissionPolicy,
     PolicyQuery,
     PolicyQueryUser,
   } from '@backstage/plugin-permission-node';

   export class CustomPolicy implements PermissionPolicy {
     constructor(private readonly userInfo: UserInfoService) {}

     async handle(
       _request: PolicyQuery,
       _user?: PolicyQueryUser,
     ): Promise<PolicyDecision> {
       return { result: AuthorizeResult.ALLOW };
     }
   }
   ```

3. 템플릿이 새 모듈을 백엔드에 자동으로 등록한다. `packages/backend/src/index.ts`에 다음과 같은 줄이 들어 있는지 확인한다.

   ```ts title="packages/backend/src/index.ts"
   // permission plugin
   backend.add(import('@backstage/plugin-permission-backend'));
   /* highlight-add-next-line */
   backend.add(
     import('@internal/backstage-plugin-permission-backend-module-custom'),
   );
   ```

이제 사용자 정의 권한 정책이 갖춰졌다. 다음 절에서 권한 프레임워크가 동작하는지 테스트할 때 이 정책을 쓴다.

## 권한 시스템 활성화와 테스트

이제 권한 프레임워크가 동작하는지 테스트한다. 사용자 정의 권한 정책을 그대로 쓴 다음, 접근을 거부하도록 수정한다.

1. `app-config.yaml`에서 `permission.enabled` 속성을 `true`로 설정한다.

   ```yaml title="app-config.yaml"
   permission:
     enabled: true
   ```

2. `yarn start`를 실행한다. 브라우저에 Backstage가 열려야 한다.
3. 카탈로그에 엔티티가 보여야 한다.
4. 정책 클래스에서 `return { result: AuthorizeResult.ALLOW };`를 `return { result: AuthorizeResult.DENY };`로 바꾼다.
5. `yarn start`를 다시 실행한다. 브라우저에 Backstage가 열려야 한다.
6. 이번에는 카탈로그에 엔티티가 하나도 보이지 않아야 한다. 보인다면 중간에 문제가 생긴 것이므로 위 단계를 다시 확인해야 한다.
7. 4단계에서 바꾼 내용을 되돌려 해당 줄이 `return { result: AuthorizeResult.ALLOW };`가 되게 한다.

축하한다! 프레임워크 설정이 모두 끝났으니, [직접 정책을 작성해](./writing-a-policy.md) 조직에 가장 알맞은 권한 정책을 만들 수 있다.
