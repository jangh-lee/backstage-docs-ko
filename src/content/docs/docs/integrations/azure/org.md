---
title: Microsoft Entra 테넌트 데이터
description: Microsoft Entra ID의 사용자와 그룹을 Backstage로 가져오기
sidebar:
  label: 조직 데이터
---

Backstage 카탈로그는 Microsoft Graph API를 통해 Microsoft Entra ID 테넌트에서
조직 데이터(사용자와 팀)를 직접 수집하도록 설정할 수 있다.

## 설치

이 패키지는 기본으로 설치돼 있지 않으므로 백엔드 패키지에 `@backstage/plugin-catalog-backend-module-msgraph`를 추가해야 한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-msgraph
```

다음으로 `app-config.yaml`에 기본 설정을 추가한다.

```yaml title="app-config.yaml"
catalog:
  providers:
    microsoftGraphOrg:
      default:
        tenantId: ${AZURE_TENANT_ID}
        user:
          filter: userType eq 'member'
        group:
          filter: >
            securityEnabled eq false
            and mailEnabled eq true
            and groupTypes/any(c:c+eq+'Unified')
        schedule:
          frequency: PT1H
          timeout: PT50M
```

:::note
규모가 큰 조직에서는 이 플러그인이 오래 걸릴 수 있다. 처음 시도할 때 주기와 타임아웃을 낮게 설정하거나 사용자와 그룹을 대량으로 가져오지 않도록 주의한다.
:::

마지막으로 백엔드에 다음 줄을 추가한다.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-catalog-backend-module-msgraph'));
/* highlight-add-end */
```

## 대규모 테넌트의 증분 수집

전체 데이터셋을 한 번에 메모리에 올리기 어려운 매우 큰 Azure AD 테넌트에는 `@backstage/plugin-catalog-backend-module-msgraph-incremental` 패키지가 메모리 효율이 좋은 대안이다. 사용자와 그룹을 한 번에 한 페이지씩 처리하고 `@odata.nextLink` 커서를 저장하므로, 파드가 재시작돼도 마지막으로 끝낸 페이지부터 수집을 이어 간다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-incremental-ingestion
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-msgraph-incremental
```

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend'));
/* highlight-add-start */
backend.add(
  import('@backstage/plugin-catalog-backend-module-incremental-ingestion'),
);
backend.add(
  import('@backstage/plugin-catalog-backend-module-msgraph-incremental'),
);
/* highlight-add-end */
```

표준 모듈과 같은 `catalog.providers.microsoftGraphOrg` 설정을 쓴다. 증분 프로바이더는 `userGroupMember*`와 `groupIncludeSubGroups` 옵션을 지원하지 **않는다**. 이 옵션이 필요하면 `MicrosoftGraphOrgEntityProvider`를 사용한다.

|                            | `MicrosoftGraphOrgEntityProvider` | Incremental provider |
| -------------------------- | --------------------------------- | -------------------- |
| 메모리 사용량              | 전체 데이터셋을 RAM에 올림        | 한 번에 한 페이지     |
| 재시작 후 재개             | 처음부터 다시 시작                | 커서에서 재개        |
| `userGroupMember*` 옵션    | 지원                              | 지원 안 함           |
| `groupIncludeSubGroups`    | 지원                              | 지원 안 함           |
| 대규모 테넌트에 적합       | 아니요                            | 예                   |

## Microsoft Graph 인증

### 로컬 개발

로컬 개발 환경에서는 Azure CLI나 Azure PowerShell을 설치하고 로그인해 두기를 권장한다.
`@azure/identity-vscode`를 설치하면 Azure 익스텐션이 있는 VSCode를 쓸 수도 있다.
이렇게 설정하면 자격 증명을 따로 설정하거나 특별한 권한을 부여하지 않아도 플러그인이 Microsoft Graph API에 인증한다.
이 방법을 쓸 수 없다면 앱 등록(App Registration)을 만들어야 한다.

### 앱 등록

다른 인증 방법이 모두 동작하지 않으면 Azure 포털에서 앱 등록을 만들 수 있다.
기본적으로 Graph 플러그인에는 Microsoft Graph의 다음 애플리케이션 권한(위임된 권한이 아님)이 필요하다.

- `GroupMember.Read.All`
- `User.Read.All`
- `Organization.Read.All`

:::note
`Organization.Read.All`이 필요한 이유는 프로바이더가 테넌트의 Microsoft Graph Organization 리소스(`/organization/{tenantId}`)를 읽어 루트 Backstage Group 엔티티로 변환하기 때문이다. 사용자 정의 조직 트랜스포머를 쓸 때도 필요하다.
:::

조직에서 이 권한에 관리자 동의를 요구한다면 동의를 받아야 한다.

ClientId/ClientSecret으로 인증할 때는 `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET` 환경 변수를 설정하거나 설정 파일에 값을 지정한다.

```yaml
microsoftGraphOrg:
  default:
    ##...
    clientId: 9ef1aac6-b454-4e69-9cf5-7199df049281
    clientSecret: REDACTED
```

클라이언트 시크릿 대신 인증서로 인증하려면 `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_CERTIFICATE_PATH` 환경 변수를 설정한다.

### 관리 ID

관리 ID(Managed Identity)를 지원하고 ID가 설정된 리소스(예: Azure App Services, Azure Container Apps)에 배포하면 별도 설정 없이 관리 ID를 인식한다.
앱에 관리 ID가 여러 개면 `AZURE_CLIENT_ID` 환경 변수를 설정해 Azure Identity가 사용할 ID를 알려 줘야 할 수 있다.

관리 ID에 위 _앱 등록_에서 설명한 것과 같은 권한을 부여하려면 [이 가이드](https://docs.microsoft.com/en-us/azure/app-service/tutorial-connect-app-access-microsoft-graph-as-app-javascript?tabs=azure-powershell)를 따른다.

## 가져올 사용자와 그룹 필터링

기본적으로 플러그인은 디렉터리의 **활성화된** 사용자와 모든 그룹을 가져온다.
비활성화된 사용자 계정(`accountEnabled eq false`)은 자동으로 제외된다.
[필터](https://learn.microsoft.com/en-us/graph/filter-query-parameter)와 [검색](https://learn.microsoft.com/en-us/graph/search-query-parameter) 쿼리로 더 세밀하게 조정할 수 있다. 사용자 정의 `user.filter`는 기본 `accountEnabled eq true` 필터와 `and`로 결합된다.

### 그룹

검색 쿼리나 필터를 설정하면 더 적은 수의 그룹을 가져올 수 있다.
`filter`와 `search`를 모두 지정하면 두 조건을 모두 만족하는 그룹만 수집한다.

```yaml
microsoftGraphOrg:
  providerId:
    group:
      filter: securityEnabled eq false and mailEnabled eq true and groupTypes/any(c:c+eq+'Unified')
      search: '"description:One" AND ("displayName:Video" OR "displayName:Drive")'
```

`search`나 `filter` 쿼리에 일치하는 그룹만이 아니라 일치한 그룹의 구성원인 그룹까지 수집하려면 `includeSubGroups` 설정을 쓴다.

```yaml
microsoftGraphOrg:
  providerId:
    group:
      filter: securityEnabled eq false and mailEnabled eq true and groupTypes/any(c:c+eq+'Unified')
      search: '"description:One" AND ("displayName:Video" OR "displayName:Drive")'
      includeSubGroups: true
```

이 그룹 외에 조직을 나타내는 그룹이 하나 더 만들어진다.
가져온 모든 그룹은 이 그룹의 하위 그룹이 된다.

기본적으로 프로바이더는 msgraph `/group` 엔드포인트로 그룹을 가져오지만, `path` 설정으로 다른 엔드포인트를 쓸 수 있다. `/microsoft.graph.group`이 포함된 엔드포인트는 모두 올바른 유형의 그룹 오브젝트를 반환한다. 자세한 내용은 [사용법](#using-path-parameter)을 참고한다.

### 사용자

사용자를 가져오는 방식은 두 가지다. 첫 번째는 `filter`에 일치하는 사용자 오브젝트를 모두 가져오는 방식이다.
`accountEnabled eq true` 기본 필터는 자동으로 적용되며, 직접 지정한 필터와 결합된다.

```yaml
microsoftGraphOrg:
  providerId:
    user:
      filter: userType eq 'member'
```

두 번째는 특정 그룹의 구성원인 사용자를 가져오는 방식이다.
`search`와 `filter` 쿼리에 일치하는 그룹마다 그룹 구성원을 각각 가져온다.
직접 구성원만 가져오며, 간접(transitive) 구성원은 가져오지 않는다.

```yaml
microsoftGraphOrg:
  providerId:
    userGroupMember:
      filter: "displayName eq 'Backstage Users'"
      search: '"description:One" AND ("displayName:Video" OR "displayName:Drive")'
```

기본적으로 프로바이더는 msgraph `/user` 엔드포인트로 사용자를 가져오지만, `path` 설정으로 다른 엔드포인트를 쓸 수 있다. `/microsoft.graph.user`가 포함된 엔드포인트는 모두 올바른 유형의 사용자 오브젝트를 반환한다. 자세한 내용은 [사용법](#using-path-parameter)을 참고한다.

<a id="using-path-parameter"></a>

### `path` 파라미터 사용하기

기본적으로 프로바이더는 msgraph `/group`과 `/user` 엔드포인트로 그룹과 사용자를 가져오지만, `path` 설정으로 다른 엔드포인트를 쓸 수 있다.
`/microsoft.graph.user`가 포함된 엔드포인트는 모두 올바른 유형의 사용자 오브젝트를, `/microsoft.graph.group`이 포함된 엔드포인트는 모두 올바른 유형의 그룹 오브젝트를 반환한다.

#### 예시

다음과 같은 조직 구조가 있을 때 `path` 파라미터를 쓰면 `someRootGroup` 그룹의 모든 하위 단계 구성원인 사용자와 그룹을 모두 가져올 수 있다.

<div align="center">

![조직 구조](../../assets/integrations/azure/org.svg)

</div>

설정은 다음과 같다.

```yaml
microsoftGraphOrg:
  providerId:
    group:
      path: /groups/{someRootGroup id}/transitiveMembers/microsoft.graph.group
    user:
      path: /groups/{someRootGroup id}/transitiveMembers/microsoft.graph.user
```

transitive members 엔드포인트를 쓰면 `someRootGroup` 그룹의 모든 하위 단계 구성원인 사용자와 그룹이 모두 반환된다.

### 사용자 사진

기본적으로 사용자 사진을 가져와 각 사용자 엔티티에 추가한다. 규모가 매우 큰 조직에서는 시간이 _아주_ 오래 걸려 현실적이지 않을 수 있다. 이때는 `loadPhotos`를 `false`로 설정해 끌 수 있다.

```yaml
microsoftGraphOrg:
  providerId:
    user:
      filter: ...
      loadPhotos: false
```

`userGroupMember`를 쓰는 경우에도 `loadPhotos` 설정은 `search`와 `filters` 없이 `users:` 아래에서 관리해야 한다.

```yaml
microsoftGraphOrg:
  providerId:
    user:
      loadPhotos: false
    userGroupMember:
      filter: "displayName eq 'Backstage Users'"
      search: '"description:One" AND ("displayName:Video" OR "displayName:Drive")'
```

## 변환 사용자 정의하기

사용자 정의 트랜스포머를 제공하면 수집한 엔티티를 바꿀 수 있다.
내장 로직을 완전히 대체할 수도 있고, 기본 트랜스포머(`defaultGroupTransformer`, `defaultUserTransformer`, `defaultOrganizationTransformer`)를 활용해 일부만 조정할 수도 있다.
`undefined`를 반환하면 엔티티를 Backstage에서 제외할 수도 있다.

사용자 정의 트랜스포머를 쓸 때는 반환되는 데이터를 바꾸고 싶을 수 있다.
필요한 데이터를 얻도록 Microsoft Graph 쿼리를 조정하는 설정 옵션이 여러 가지 있다.

```yaml
microsoftGraphOrg:
  providerId:
    user:
      expand: manager
    group:
      expand: member
      select: ['id', 'displayName', 'description']
```

### 프로바이더 설정 트랜스포머 사용하기

동적 설정 스케일링을 쓰면 `msgraph` 카탈로그 플러그인이 다시 배포하지 않고도 실행 중에 설정을 조정할 수 있다. 실시간 이벤트나 바뀌는 조건에 따라 설정을 갱신해야 할 때 유용하다. 예를 들어 동기화 스케줄, 필터, 검색 파라미터를 동적으로 조정해 성능과 응답성을 최적화할 수 있다.

:::note
예약된 수집 때마다 쓰이지 않는 필드(예: `id`, `schedule`)를 조정해도 효과가 없다.
:::

:::caution
실행 중에 설정을 동적으로 바꾸면 시스템 불안정이나 설정 오류 같은 의도하지 않은 결과가 생길 수 있다. 트랜스포머가 기대한 대로 동작하는지 꼼꼼히 검토한다.
:::

#### 활용 예시

- **필터 스케일링**: `userGroupMember`, `groupFilter` 같은 필터를 동적으로 조정한다.
- **검색 파라미터 조정**: `groupSearch`, `userSelect` 같은 검색 파라미터를 실행 중에 바꾼다.

### 사용자 정의 트랜스포머 사용하기

`microsoftGraphOrgEntityProviderTransformExtensionPoint`를 확장해 트랜스포머를 설정할 수 있다. 예시는 다음과 같다.

```ts title="packages/backend/src/index.ts"
import { createBackendModule } from '@backstage/backend-plugin-api';
import { microsoftGraphOrgEntityProviderTransformExtensionPoint } from '@backstage/plugin-catalog-backend-module-msgraph/alpha';
import {
  myUserTransformer,
  myGroupTransformer,
  myOrganizationTransformer,
  myProviderConfigTransformer,
} from './transformers';

backend.add(
  createBackendModule({
    pluginId: 'catalog',
    moduleId: 'microsoft-graph-extensions',
    register(env) {
      env.registerInit({
        deps: {
          /* highlight-add-start */
          microsoftGraphTransformers:
            microsoftGraphOrgEntityProviderTransformExtensionPoint,
          /* highlight-add-end */
        },
        async init({ microsoftGraphTransformers }) {
          /* highlight-add-start */
          microsoftGraphTransformers.setUserTransformer(myUserTransformer);
          microsoftGraphTransformers.setGroupTransformer(myGroupTransformer);
          microsoftGraphTransformers.setOrganizationTransformer(
            myOrganizationTransformer,
          );
          microsoftGraphTransformers.setProviderConfigTransformer(
            myProviderConfigTransformer,
          );
          /* highlight-add-end */
        },
      });
    },
  }),
);
```

`myUserTransformer`, `myGroupTransformer`, `myOrganizationTransformer`, `myProviderConfigTransformer` 트랜스포머 함수는 아래 절의 예시에서 가져온 것이다.

### 트랜스포머 예시

다음은 트랜스포머 종류별 예시다. 이 트랜스포머들은 `packages/backend/src` 폴더에 `transformers.ts` 파일을 만들어 두기를 권장한다.

먼저 파일의 기본 구조를 만든다. 트랜스포머 종류마다 기본 트랜스포머를 그대로 통과시키는 함수를 둔다.

```ts title="packages/backend/src/extensions/transformers.ts"
import * as MicrosoftGraph from '@microsoft/microsoft-graph-types';
import {
  defaultGroupTransformer,
  defaultUserTransformer,
  defaultOrganizationTransformer,
  microsoftGraphOrgEntityProviderTransformExtensionPoint,
  MicrosoftGraphProviderConfig,
} from '@backstage/plugin-catalog-backend-module-msgraph';
import { GroupEntity, UserEntity } from '@backstage/catalog-model';
import { createBackendModule } from '@backstage/backend-plugin-api';

// Group 트랜스포머는 MS Graph에서 수집한 그룹을 변환한다
export async function myGroupTransformer(
  group: MicrosoftGraph.Group,
  groupPhoto?: string,
): Promise<GroupEntity | undefined> {
  const backstageGroup = await defaultGroupTransformer(group, groupPhoto);
  return backstageGroup;
}

// User 트랜스포머는 MS Graph에서 수집한 사용자를 변환한다
export async function myUserTransformer(
  graphUser: MicrosoftGraph.User,
  userPhoto?: string,
): Promise<UserEntity | undefined> {
  const backstageUser = await defaultUserTransformer(graphUser, userPhoto);
  return backstageUser;
}

// Organization 트랜스포머는 루트 MS Graph Organization을 Group으로 변환한다
export async function myOrganizationTransformer(
  graphOrganization: MicrosoftGraph.Organization,
): Promise<GroupEntity | undefined> {
  const backstageOrg = await defaultOrganizationTransformer(graphOrganization);
  return backstageOrg;
}

// Provider Config 트랜스포머는 플러그인 설정을 수정할 수 있게 한다
export async function myProviderConfigTransformer(
  provider: MicrosoftGraphProviderConfig,
): Promise<MicrosoftGraphProviderConfig> {
  return provider;
}

// 이 함수들을 모듈로 감싸면 카탈로그 플러그인에 쉽게 주입할 수 있다
export default createBackendModule({
  pluginId: 'catalog',
  moduleId: 'msgraph-org',
  register(reg) {
    reg.registerInit({
      deps: {
        microsoftGraphTransformers:
          microsoftGraphOrgEntityProviderTransformExtensionPoint,
      },
      async init({ microsoftGraphTransformers }) {
        // 트랜스포머를 사용자 정의 함수로 지정한다
        microsoftGraphTransformers.setUserTransformer(myUserTransformer);
        microsoftGraphTransformers.setGroupTransformer(myGroupTransformer);
        microsoftGraphTransformers.setOrganizationTransformer(
          myOrganizationTransformer,
        );
        microsoftGraphTransformers.setProviderConfigTransformer(
          myProviderConfigTransformer,
        );
      },
    });
  },
});
```

이제 필요에 맞게 각 트랜스포머를 사용자 정의한다.

다음 Group 트랜스포머 예시는 기본 로직을 완전히 없애고 사용자 정의 로직으로 대체한다.

```ts
export async function myGroupTransformer(
  group: MicrosoftGraph.Group,
  groupPhoto?: string,
): Promise<GroupEntity | undefined> {
  // highlight-remove-start
  const backstageGroup = await defaultGroupTransformer(group, groupPhoto);
  return backstageGroup;
  // highlight-remove-end
  // highlight-add-start
  // 모든 그룹 이름 앞에 조직 단위가 붙어 있다: 'Engineering - Team A'
  // 그룹 이름에서 조직 단위를 떼어 네임스페이스로 쓰려 한다
  const groupNameArr = group.displayName.split(' - ');
  const displayName = groupNameArr[1];
  // 공백을 하이픈으로 바꾸고 소문자로 변환해 이름과 네임스페이스를 표준화한다
  const namespace = groupNameArr[0].replace(' ', '-').toLowerCase();
  const groupName = groupNameArr[1].replace(' ', '-').toLowerCase();

  return {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Group',
    metadata: {
      name: groupName,
      description: group.description,
      annotations: {},
    },
    spec: {
      type: 'team',
      displayName: displayName,
      email: group.mail,
      children: [],
    },
  };
  // highlight-add-end
}
```

다음 User 트랜스포머 예시는 내장 로직을 활용하면서 사용자 이름을 바꾸고 설명을 설정한다.

```ts
export async function myUserTransformer(
  graphUser: MicrosoftGraph.User,
  userPhoto?: string,
): Promise<UserEntity | undefined> {
  const backstageUser = await defaultUserTransformer(graphUser, userPhoto);
  // highlight-add-start
  // 기본 트랜스포머가 엔티티를 반환했는지 확인한다
  if (backstageUser) {
    // 이 엔티티가 어디서 왔는지 알 수 있게 설명을 갱신한다
    backstageUser.metadata.description =
      'Loaded from Microsoft Entra ID via MyCustomUserTransformer';

    // 기본 트랜스포머는 사용자 이름을 유효하지 않은 문자를 치환한 이메일 주소로 설정한다: 'user_domain.com'
    // 사용자 이름을 도메인을 뺀 이메일 주소의 로컬 부분(소문자)으로 설정한다
    const newName = backstageUser.metadata.name.split('_')[0].toLowerCase();
    backstageUser.metadata.name = newName;

    return backstageUser;
  }
  return undefined;
  // highlight-add-end
  // highlight-remove-start
  return backstageUser;
  // highlight-remove-end
}
```

다음 Organization 트랜스포머 예시는 `undefined`를 반환해 조직 그룹을 완전히 제거한다.

```ts
export async function myOrganizationTransformer(
  graphOrganization: MicrosoftGraph.Organization,
): Promise<GroupEntity | undefined> {
  // highlight-remove-start
  const backstageOrg = await defaultOrganizationTransformer(graphOrganization);
  return backstageOrg;
  // highlight-remove-end
  // highlight-add-start
  // 조직 트랜스포머는 그룹 관계 트리의 기준이 되는 그룹을 만든다
  // 이 그룹이 필요 없으므로 엔티티 대신 undefined를 반환한다
  return undefined;
  // highlight-add-end
}
```

다음 Config 트랜스포머 예시는 그룹 필터를 확장해 'azure-group-a'도 포함한다.

```ts
export async function myProviderConfigTransformer(
  provider: MicrosoftGraphProviderConfig,
): Promise<MicrosoftGraphProviderConfig> {
  // highlight-add-start
  // 설정 파일의 필터가 의존하는 속성 때문에 이 중요한 그룹의 수집이 간헐적으로 실패했다
  // 필터가 이 그룹을 항상 찾도록 한다
  if (!provider.groupFilter?.includes('azure-group-a')) {
    provider.groupFilter = `${provider.groupFilter} or displayName eq 'azure-group-a'`;
  }
  // highlight-add-end
  return provider;
}
```

이제 새 모듈을 백엔드에 추가하면 된다.

```ts title="packages/backend/src/index.ts"
// 실제 파일에는 이보다 많은 내용이 있다

const backend = createBackend();

...

// highlight-add-start
backend.add(import('./extensions/transformers'));
// highlight-add-end

...

backend.start();
```

## 문제 해결

### 데이터가 없음

먼저 로그에서 `Reading msgraph users and groups` 메시지를 확인한다.
이 메시지가 보이지 않으면 프로바이더를 등록했는지, 스케줄이 올바른지 확인한다.

`Read 0 msgraph users and 0 msgraph groups` 로그가 보이면 검색과 필터 인자를 확인한다.

시작 메시지(`Reading msgraph users and groups`)는 보이는데 종료 메시지(`Read X msgraph users and Y msgraph groups`)가 보이지 않으면 데이터 양이 많아 작업이 오래 걸리는 것일 가능성이 높다.
기본 동작은 모든 사용자와 그룹을 가져오는 것인데, 필요한 양보다 많은 경우가 흔하다.
더 작은 데이터 집합을 가져와 본다(예: `filter: displayName eq 'John Smith'`).

### 인증 / 토큰 오류

[Azure Identity 인증 문제 해결](https://aka.ms/azsdk/js/identity/troubleshoot)을 참고한다.

### Error while reading users or organization from Microsoft Graph: Authorization_RequestDenied - Insufficient privileges to complete the operation

- 앱 등록이나 관리 ID에 필요한 권한(`GroupMember.Read.All`, `User.Read.All`, `Organization.Read.All`)을 모두 부여했는지 확인한다.
- 권한이 `Delegated`가 아니라 `Application` 권한인지 확인한다.
- 조직에서 "관리자 동의(Admin consent)"를 요구하도록 설정했다면 애플리케이션 권한에 동의가 이루어졌는지 확인한다.
- 그룹 쿼리가 Microsoft Teams 그룹을 반환한다면 추가 권한(예: `Team.ReadBasic.All`, `TeamMember.Read.All`)을 부여해야 할 수 있다.
- `select`나 `expand` 필드를 추가했다면 그 필드에도 추가 권한이 필요할 수 있다.
