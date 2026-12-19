---
title: GitHub 조직 데이터
description: GitHub 조직의 사용자와 그룹을 Backstage로 가져오기
sidebar:
  label: 조직 데이터
---

Backstage 카탈로그는 GitHub 또는 GitHub Enterprise 조직에서 사용자와 팀 같은 조직 데이터를 직접 수집하도록 설정할 수 있다. 수집하면 조직 구성을 그대로 반영한
[`User`](../../features/software-catalog/descriptor-format.md#kind-user)와
[`Group`](../../features/software-catalog/descriptor-format.md#kind-group) `kind` 엔티티 계층이 만들어진다.

:::note

카탈로그에 `User`와 `Group` 엔티티를 추가할 뿐, 인증은 제공하지 않는다. 인증은
[GitHub 인증 프로바이더](../../auth/github/provider.md)를 참고한다.

:::

## 권한

GitHub Org 프로바이더를 설치하기 전에 올바른 권한이 있는지 확인해야 한다.

- Personal Access Token 권한은 [GitHub 로케이션](./locations.md#token-scopes) 문서에 있다.
- GitHub App 권한은 [GitHub Apps](./github-apps.md#app-permissions) 문서에 있다.

## 설치

GitHub Org 프로바이더는 기본으로 설치되어 있지 않으므로 백엔드에 직접 추가해야 한다. 백엔드 패키지에 `@backstage/plugin-catalog-backend-module-github-org` 의존성을 추가한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-github-org
```

다음으로 `app-config.yaml`에 기본 설정을 추가한다.

```yaml title="app-config.yaml"
catalog:
  providers:
    githubOrg:
      id: production
      githubUrl: https://github.com
      orgs: ['organization-1', 'organization-2', 'organization-3']
      schedule:
        initialDelay: { seconds: 30 }
        frequency: { hours: 1 }
        timeout: { minutes: 50 }
```

마지막으로 다음 줄을 추가해 백엔드를 수정한다.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-catalog-backend-module-github-org'));
```

### 설정 상세

위 설치 단계에서는 필요한 설정의 간단한 예시만 보였다. 이 절에서는 여러 설정 옵션을 자세히 설명한다.

```yaml title="app-config.yaml"
catalog:
  providers:
    githubOrg:
      - id: github
        githubUrl: https://github.com
        orgs: ['organization-1', 'organization-2', 'organization-3']
        schedule:
          initialDelay: { seconds: 30 }
          frequency: { hours: 1 }
          timeout: { minutes: 50 }
        pageSizes:
          teams: 25
          teamMembers: 50
          organizationMembers: 50
      - id: ghe
        githubUrl: https://ghe.mycompany.com
        orgs: ['internal-1', 'internal-2', 'internal-3']
        schedule:
          initialDelay: { seconds: 30 }
          frequency: { hours: 1 }
          timeout: { minutes: 50 }
        excludeSuspendedUsers: true
```

`githubOrg` 바로 아래에는 설정 목록이 있으며, 각 항목은 다음 요소로 이루어진다.

- `id`: 이 프로바이더의 안정적인 ID. 이 프로바이더가 만든 엔티티는 이 ID와 연결되므로, 시간이 지나도 바꾸지 않도록 주의해야 한다. 바꾸면 고아 엔티티(orphan)나 충돌이 생길 수 있다.
- `githubUrl`: 이 프로바이더가 가져올 대상
- `orgs` (선택): 가져올 GitHub 조직 목록. 조직을 하나만 나열하면 생성되는 Group 엔티티가 `default` 네임스페이스를 쓰고, 둘 이상이면 조직 이름을 네임스페이스로 쓴다. 기본값은 지정한 GitHub 인스턴스에서 접근할 수 있는 모든 조직을 가져오는 것이다(GitHub App 통합에서만 지원). 여러 조직을 가져올 때 어떤 조직에 GitHub App이 설치되어 있지 않거나 자격 증명을 확인할 수 없으면, 프로바이더는 명확한 경고를 로그에 남기고 수집 실행을 중단한다. 기존 카탈로그 엔티티가 조용히 삭제되는 일을 막기 위해서다.
- `schedule`: 사용할 갱신 스케줄. 구조는 다음과 같다: [`SchedulerServiceTaskScheduleDefinitionConfig`](https://backstage.io/api/stable/interfaces/_backstage_backend-plugin-api.index.SchedulerServiceTaskScheduleDefinition.html)
- `pageSizes` (선택): `RESOURCE_LIMITS_EXCEEDED` 오류를 막기 위해 GitHub GraphQL API 쿼리의 페이지 크기를 설정한다. 다음 페이지 크기를 설정할 수 있다.

  - `teams`: 조직의 팀을 조회할 때 페이지당 가져올 팀 수(기본값 25)
  - `teamMembers`: 팀 멤버를 조회할 때 페이지당 가져올 멤버 수(기본값 50)
  - `organizationMembers`: 페이지당 가져올 조직 멤버 수(기본값 50)

  페이지 크기를 줄이면 API 호출이 늘고 동기화 시간이 조금 길어진다. 대신 팀과 멤버가 많은 조직에서 API 리소스 한도에 걸리는 일을 막을 수 있다.

- `excludeSuspendedUsers` (선택): 조직 사용자를 조회할 때 정지된 사용자를 제외할지 여부. GitHub Enterprise 인스턴스에서만 쓸 수 있다. GitHub.com API에 쓰면 오류가 난다.
- `fetchEmailForGithubApps` (선택): 인증에 GitHub App을 쓸 때도 GitHub GraphQL API에서 공개 이메일 필드를 요청한다. 기본적으로는 personal access token을 쓸 때만 공개 이메일을 요청한다. GitHub App 설치 토큰은 예전에 이 필드에 접근할 수 없었기 때문이다. 지금은 일부 GitHub 인스턴스가 이를 허용하므로, GitHub App이 사용자 이메일을 읽을 수 있다면 이 플래그를 켠다. GitHub 인스턴스가 지원하지 않으면 전체 사용자 동기화가 "Resource not accessible by integration" 오류로 실패한다. 이 설정은 엔티티 프로바이더에만 영향을 주고 레거시 프로세서(`GithubOrgReaderProcessor`, `GithubMultiOrgReaderProcessor`)에는 영향을 주지 않는다. 기본값은 `false`.
- `defaultUserTransformer.useVerifiedEmails` (선택): User 엔티티 프로필을 채울 때 사용자의 GitHub 공개 이메일보다 조직의 인증된 도메인 이메일을 우선한다. 켜면 기본 트랜스포머가 인증된 도메인 이메일 중 첫 번째를 쓰고(플러스 주소 라우팅 태그는 제거), 없으면 공개 이메일로 대체한다. 기본값은 `false`.

### 이벤트 지원

GitHub Org 카탈로그 모듈은 이벤트 지원이 켜진 채로 제공된다.
모듈이 관련 토픽을 구독하며, 이 이벤트가 `EventsService`로 발행되기를 기대한다.

토픽:

- `github.installation`
- `github.membership`
- `github.organization`
- `github.team`

또한 [`events-backend-module-github`의 이벤트 라우터](https://github.com/backstage/backstage/tree/master/plugins/events-backend-module-github/README.md)를 설치해야 한다.
이 라우터는 일반 토픽 `github`로 받은 이벤트를 이벤트 유형에 따라 더 구체적인 토픽(예: `github.membership`)으로 전달한다.

GitHub의 웹훅 이벤트를 받으려면 이벤트를 Backstage로 어떻게 수집하고 `EventsService`에 어떻게 발행할지 정해야 한다.
다음 중에서 고를 수 있다(확장 가능).

- [HTTP 엔드포인트로 받기](https://github.com/backstage/backstage/tree/master/plugins/events-backend/README.md)
- [AWS SQS 큐로 받기](https://github.com/backstage/backstage/tree/master/plugins/events-backend-module-aws-sqs/README.md)
- [Google Pub/Sub로 받기](https://github.com/backstage/backstage/tree/master/plugins/events-backend-module-google-pubsub/README.md)
- [Kafka 토픽으로 받기](https://github.com/backstage/backstage/tree/master/plugins/events-backend-module-kafka/README.md)

공식 문서에서 [웹훅 설정](https://docs.github.com/en/developers/webhooks-and-events/webhooks/creating-webhooks)과 [요청 보호](https://docs.github.com/en/developers/webhooks-and-events/webhooks/securing-your-webhooks) 방법을 확인할 수 있다.
웹훅은 `organization`, `team`, `membership` 이벤트를 전달하도록 설정해야 한다.

<a id="custom-transformers"></a>

## 사용자 정의 트랜스포머

GitHub API 응답을 Backstage 엔티티로 매핑하는 변환 로직을 직접 넣을 수 있다. 사용자 요청과 팀 요청에 적용해 엔티티를 추가로 처리하거나 수정할 수 있다.

이렇게 하려면 `GitHubOrgEntityProvider`에 함수를 전달한다. `UserTransformer`, `TeamTransformer` 중 하나 또는 둘 다 전달할 수 있다. 이 함수는 API가 반환한 항목(사용자 또는 팀)마다 호출된다. 엔티티(User 또는 Group)를 반환하거나, 그 항목을 가져오지 않으려면 `undefined`를 반환한다.

`defaultUserTransformer`와 `defaultOrganizationTeamTransformer`도 있다. 몇 가지 속성만 바꾸면 된다면 이 기본 트랜스포머를 그대로 쓰고 기본 변환의 응답만 덧붙여 수정하면 된다.

트랜스포머를 쓰는 예시는 다음과 같다.

```ts title="packages/backend/src/index.ts"
import { createBackend } from '@backstage/backend-defaults';
import { createBackendModule } from '@backstage/backend-plugin-api';
import { githubOrgEntityProviderTransformsExtensionPoint } from '@backstage/plugin-catalog-backend-module-github-org';
import { myTeamTransformer, myUserTransformer } from './transformers';

const githubOrgModule = createBackendModule({
  pluginId: 'catalog',
  moduleId: 'github-org-extensions',
  register(env) {
    env.registerInit({
      deps: {
        githubOrg: githubOrgEntityProviderTransformsExtensionPoint,
      },
      async init({ githubOrg }) {
        githubOrg.setTeamTransformer(myTeamTransformer);
        githubOrg.setUserTransformer(myUserTransformer);
      },
    });
  },
});

const backend = createBackend();

// Other items

backend.add(import('@backstage/plugin-catalog-backend'));

backend.add(import('@backstage/plugin-catalog-backend-module-github-org'));
backend.add(githubOrgModule);

backend.start();
```

`myTeamTransformer`와 `myUserTransformer` 트랜스포머 함수는 아래 절의 예시에 나온다.

<a id="transformer-examples"></a>

### 트랜스포머 예시

다음은 트랜스포머 종류별 예시이다. `packages/backend/src` 폴더에 `transformers.ts` 파일을 만들어 두는 것을 권장한다.

```ts title="packages/backend/src/transformers.ts"
import {
  TeamTransformer,
  UserTransformer,
  defaultUserTransformer,
} from '@backstage/plugin-catalog-backend-module-github';

// 이 팀 트랜스포머는 내장 로직을 사용자 정의 로직으로 완전히 대체한다.
export const myTeamTransformer: TeamTransformer = async team => {
  return {
    apiVersion: 'backstage.io/v1alpha1',
    kind: 'Group',
    metadata: {
      name: team.slug,
      annotations: {},
    },
    spec: {
      type: 'GitHub Org Team',
      profile: {},
      children: [],
    },
  };
};

// 이 사용자 트랜스포머는 내장 로직을 활용하면서 description 필드도 설정한다.
export const myUserTransformer: UserTransformer = async (user, ctx) => {
  const backstageUser = await defaultUserTransformer(user, ctx);
  if (backstageUser) {
    backstageUser.metadata.description = 'Loaded from GitHub Org Data';
  }
  return backstageUser;
};
```

### 조직 이메일로 GitHub 사용자 확인하기

사용자를 인증할 때는 카탈로그의 엔티티로 확인해야 한다. 흔히 쓰는 인증은 이메일을 키로 제공하는 사내 SSO 시스템일 수 있다. GitHub 사용자를 찾아 확인하려면, 인증된 비공개 도메인 이메일도 Backstage의 User 엔티티로 가져오는 것이 유용하다.

이 통합은 GitHub API에서 `organizationVerifiedDomainEmails`를 가져오려 시도하고, 이를 `UserTransformer`에 전달되는 객체의 일부로 제공한다. GitHub API는 GitHub 조직의 인증된 도메인을 쓰는 이메일만 반환한다. 사용자가 자기 계정에 그런 이메일을 설정해 두었다는 전제도 필요하다. 이 값은 GitHub App 인증을 쓰고, 이메일 접근을 허용하는 올바른 앱 권한이 있을 때만 반환된다.

기본 `userTransformer`를 덧붙여 수정하면 반환되는 아이덴티티의 이메일을 조직 이메일로 바꿀 수 있다.

```ts title="packages/backend/src/transformers.ts"
export const myVerifiedUserTransformer: UserTransformer = async (user, ctx) => {
  const backstageUser = await defaultUserTransformer(user, ctx);
  if (backstageUser && user.organizationVerifiedDomainEmails?.length) {
    backstageUser.spec.profile!.email =
      user.organizationVerifiedDomainEmails[0];
  }
  return backstageUser;
};
```

이 예시는 위 절의 [사용자 정의 트랜스포머](#custom-transformers)와 [트랜스포머 예시](#transformer-examples)를 따라 사용자 정의 트랜스포머를 구현했다고 가정한다.

이메일을 가져온 뒤에는 [사용자 정의 리졸버](../../auth/identity-resolver.md#building-custom-resolvers)를 만들어 사용자를 확인할 수 있다. 이 사용자 정의 리졸버에서 다음 예시처럼 사용자를 알맞게 매칭한다.

```ts
ctx.signInWithCatalogUser({
  filter: {
    kind: ['User'],
    'spec.profile.email': email as string,
  },
});
```
