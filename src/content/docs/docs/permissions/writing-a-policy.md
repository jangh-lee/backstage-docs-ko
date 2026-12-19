---
title: 권한 정책 작성
description: Backstage 통합 담당자가 직접 권한 정책을 작성하는 방법
---

[이전 절](./getting-started.md)에서는 `yarn new`로 권한 정책 모듈의 뼈대를 만들고, 정책이 올바르게 연결됐는지 확인했다.

생성된 정책 클래스는 다음과 같다.

```ts
export class CustomPolicy implements PermissionPolicy {
  constructor(private readonly userInfo: UserInfoService) {}

  async handle(
    _request: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    const _ownershipEntityRefs = user
      ? (await this.userInfo.getUserInfo(user.credentials)).ownershipEntityRefs
      : [];

    return { result: AuthorizeResult.ALLOW };
  }
}
```

기본 상태에서는 사용자의 소유권 클레임을 확인하지만, 결과와 관계없이 모든 요청을 허용한다. 특정 권한을 검사하도록 확장해 보자. 정책 클래스를 다음과 같이 바꾼다.

```ts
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
  async handle(
    request: PolicyQuery,
    _user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    if (request.permission.name === 'catalog.entity.delete') {
      return {
        result: AuthorizeResult.DENY,
      };
    }

    return { result: AuthorizeResult.ALLOW };
  }
}
```

이제 이 정책이 적용되면 카탈로그에서 엔티티를 삭제하는 기능은 누구에게도 허용되지 않는다. 여기에 쓰인 개념은 이어지는 절에서 더 자세히 다룬다.

## 정책의 구성

좀 더 자세히 살펴보자. [PolicyQuery](https://backstage.io/api/stable/types/_backstage_plugin-permission-node.index.PolicyQuery.html) 타입의 요청 객체는 [Permission 객체](https://backstage.io/api/stable/types/_backstage_plugin-permission-common.Permission.html)를 감싼 단순한 래퍼다. 이 권한 객체에는 사용자가 수행하려는 동작의 정보가 담겨 있다(자세한 내용은 [개념 페이지](./concepts.md) 참고).

위 정책은 요청된 동작이 카탈로그 엔티티 삭제인지 확인한다. 이 권한은 카탈로그 플러그인 작성자가 카탈로그 엔티티 등록 해제 동작을 나타내려고 만든 것이다. 해당하면 DENY인 [확정적 정책 결정(Definitive Policy Decision)](https://backstage.io/api/stable/types/_backstage_plugin-permission-common.DefinitivePolicyDecision.html)을 반환한다. 그 밖의 모든 경우에는 ALLOW를 반환하므로 기본적으로 허용하는 동작이 된다.

이전 절에서 확인했듯이, 이제 카탈로그 컴포넌트의 등록을 해제할 수 없다. 하지만 _누구도_ 컴포넌트를 등록 해제할 수 없으므로 현실적인 정책은 아니다. _컴포넌트의 소유자가 아니면_ 등록 해제를 막도록 정책을 개선해 보자.

## 조건부 결정

정책을 다음과 같이 바꾼다.

```ts
import {
  AuthorizeResult,
  PolicyDecision,
  /* highlight-add-next-line */
  isPermission,
} from '@backstage/plugin-permission-common';
/* highlight-add-start */
import {
  catalogConditions,
  createCatalogConditionalDecision,
} from '@backstage/plugin-catalog-backend/alpha';
import {
  catalogEntityDeletePermission,
} from '@backstage/plugin-catalog-common/alpha';
/* highlight-add-end */
import {
  PermissionPolicy,
  PolicyQuery,
  PolicyQueryUser,
} from '@backstage/plugin-permission-node';
/* highlight-add-next-line */
import { UserInfoService } from '@backstage/backend-plugin-api';


export class CustomPolicy implements PermissionPolicy {
  /* highlight-add-start */
  constructor(private readonly userInfo: UserInfoService) {}

  /* highlight-add-end */
  async handle(
    request: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    /* highlight-remove-next-line */
    if (request.permission.name === 'catalog.entity.delete') {
    /* highlight-add-next-line */
    if (isPermission(request.permission, catalogEntityDeletePermission)) {
      /* highlight-remove-start */
      return {
        result: AuthorizeResult.DENY,
      };
      /* highlight-remove-end */
      /* highlight-add-start */
      const ownershipRefs = user
        ? (await this.userInfo.getUserInfo(user.credentials)).ownershipEntityRefs
        : [];
      return createCatalogConditionalDecision(
        request.permission,
        catalogConditions.isEntityOwner({
          claims: ownershipRefs,
        }),
      );
      /* highlight-add-end */
    }
    return { result: AuthorizeResult.ALLOW };
  }
}
```

`UserInfoService`는 생성자를 통해 정책 클래스에서 이미 사용할 수 있다. 뼈대로 생성된 모듈이 자동으로 연결해 준다.

방금 추가한 코드를 차례로 살펴보자.

확정적 정책 결정을 반환하는 대신, 팩토리 메서드로 [조건부 정책 결정(Conditional Policy Decision)](https://backstage.io/api/stable/types/_backstage_plugin-permission-common.ConditionalPolicyDecision.html)을 만든다(자세한 내용은 [개념 페이지](./concepts.md) 참고). 정책만으로는 `user`가 엔티티 소유자인지 판단할 정보가 부족하므로, 이 기준을 조건부 결정에 담는다. 그런데 `request.permission`이 카탈로그 엔티티 [`ResourcePermission`](https://backstage.io/api/stable/types/_backstage_plugin-permission-common.ResourcePermission.html)이 아니면 `createCatalogConditionalDecision`은 컴파일되지 않는다. 이 타입 제약 덕분에 정책은 요청된 권한과 호환되는 조건부 결정만 반환한다. 이를 해결하려고 [`isPermission`](https://backstage.io/api/stable/functions/_backstage_plugin-permission-common.isPermission.html)으로 `request.permission`의 타입을 `ResourcePermission<'catalog-entity'>`로 [좁힌다(narrowing)](https://www.typescriptlang.org/docs/handbook/2/narrowing.html). 런타임 동작은 이전과 같지만, 해당 `if` 문 범위 안에서 `request.permission`의 타입이 바뀐 것을 확인할 수 있다.

`catalogConditions` 객체에는 카탈로그 플러그인이 정의한 모든 규칙이 들어 있다. 이 규칙들을 조합해 [`PermissionCriteria`](https://backstage.io/api/stable/types/_backstage_plugin-permission-common.PermissionCriteria.html) 객체를 만들 수 있지만, 여기서는 `isEntityOwner` 규칙만 있으면 된다. 이 규칙은 소유권을 판단하는 데 쓰는, User 아이덴티티와 Group 멤버십을 나타내는 엔티티 참조 목록을 받는다. `UserInfoService`로 사용자의 자격 증명에서 `ownershipEntityRefs`를 조회한다. 사용자가 익명일 수 있으므로 대체값으로 빈 배열을 넘긴다.

이제 Backstage 앱에서 본인이 소유한 엔티티는 등록 해제 버튼이 활성화되고, 그 밖의 엔티티는 비활성화된 것을 볼 수 있다.

## 리소스 유형

이번에는 소유자가 아니면 카탈로그 엔티티의 모든 동작을 막으려 한다고 하자. `if` 문을 고쳐 권한을 하나씩 검사하는 방법이 있다. 이렇게 작성해도 분명히 동작한다. 하지만 정책이 커질수록 유지보수가 어려워지고, 빠뜨린 권한이 있어도 알아차리기 어렵다. 요청된 권한의 리소스 유형을 검사하면 같은 정책을 더 확장하기 쉬운 방식으로 작성할 수 있다.

```ts
import {
  AuthorizeResult,
  PolicyDecision,
  /* highlight-remove-next-line */
  isPermission,
  /* highlight-add-next-line */
  isResourcePermission,
} from '@backstage/plugin-permission-common';
import {
  catalogConditions,
  createCatalogConditionalDecision,
} from '@backstage/plugin-catalog-backend/alpha';
/* highlight-remove-start */
import {
  catalogEntityDeletePermission,
} from '@backstage/plugin-catalog-common/alpha';
/* highlight-remove-end */
import {
  PermissionPolicy,
  PolicyQuery,
  PolicyQueryUser,
} from '@backstage/plugin-permission-node';
import { UserInfoService } from '@backstage/backend-plugin-api';

export class CustomPolicy implements PermissionPolicy {
  constructor(private readonly userInfo: UserInfoService) {}

  async handle(
    request: PolicyQuery,
    user?: PolicyQueryUser,
  ): Promise<PolicyDecision> {
    /* highlight-remove-next-line */
    if (isPermission(request.permission, catalogEntityDeletePermission)) {
    /* highlight-add-next-line */
    if (isResourcePermission(request.permission, 'catalog-entity')) {
      const ownershipRefs = user
        ? (await this.userInfo.getUserInfo(user.credentials)).ownershipEntityRefs
        : [];
      return createCatalogConditionalDecision(
        request.permission,
        catalogConditions.isEntityOwner({
          claims: ownershipRefs,
        }),
      );
    }

    return { result: AuthorizeResult.ALLOW };
  }
}
```

이 예시에서는 [`isResourcePermission`](https://backstage.io/api/stable/functions/_backstage_plugin-permission-common.isResourcePermission.html)으로 리소스 유형이 `catalog-entity`인 모든 권한을 매칭한다. `isPermission`처럼 이 헬퍼도 `request.permission`의 타입을 좁혀 `createCatalogConditionalDecision`을 쓸 수 있게 한다. 앞에서 본 동작에 더해, 소유자가 아니면 카탈로그 엔티티가 더 이상 보이지 않는다. 성공이다.

:::note

일부 카탈로그 권한은 `'catalog-entity'` 리소스 유형이 아니다. 예: [`catalogEntityCreatePermission`](https://github.com/backstage/backstage/blob/1e5e9fb9de9856a49e60fc70c38a4e4e94c69570/plugins/catalog-common/src/permissions.ts#L49). 이런 경우에는 아직 존재하지 않는 엔티티에 조건을 적용할 수 없으므로 확정적 결정이 필요하다.

:::
