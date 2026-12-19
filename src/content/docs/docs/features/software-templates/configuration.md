---
title: 소프트웨어 템플릿 설정
description: Backstage 소프트웨어 템플릿의 설정 옵션
sidebar:
  label: 설정
---

Backstage 소프트웨어 템플릿은 소스 코드를 만든다. 그래서 Backstage 애플리케이션이
리포지터리를 만들 수 있도록 설정되어 있어야 한다.

`app-config.yaml`에 조직이 쓰는 소스 코드 리포지터리에 맞는
[Backstage 통합](https://backstage.io/docs/integrations/)을 추가하면 된다.

:::note

`app-config.yaml`에 통합이 이미 설정되어 있을 수도 있다.

:::

다음 단계는 Backstage 앱에 [템플릿을 추가하는](http://backstage.io/docs/features/software-templates/adding-templates)
것이다.

<a id="publishing-defaults"></a>

## 퍼블리시 기본값

소프트웨어 템플릿은 `publish:github` 같은 _퍼블리시_ 액션을 정의해 새 리포지터리를
만들거나 기존 리포지터리에 풀 리퀘스트나 머지 리퀘스트를 제출할 수 있다. 작성자와 커밋
메시지는 `app-config.yaml`의 `scaffolder` 설정으로 정할 수 있다.

```yaml
scaffolder:
  defaultAuthor:
    name: M.C. Hammer # 기본값은 `Scaffolder`
    email: hammer@donthurtem.com # 기본값은 `scaffolder@backstage.io`
  defaultCommitMessage: "U can't touch this" # 기본값은 'Initial commit'
```

소프트웨어 템플릿으로 만든 새 리포지터리를 누가 볼 수 있는지 설정하려면 소프트웨어
템플릿 안에 `repoVisibility` 키를 추가한다.

```yaml
- id: publish
  name: Publish
  action: publish:github
  input:
    repoUrl: '{{ parameters.repoUrl }}'
    repoVisibility: public # 또는 'internal', 'private'
```

<a id="default-environment"></a>

### 기본 환경

스캐폴더(Scaffolder)는 모든 템플릿에 기본 파라미터와 시크릿을 제공하는 `defaultEnvironment` 설정을 지원한다. 공통 값을 한곳에 모으면 템플릿이 단순해지고 보안이 좋아진다.

```yaml
scaffolder:
  defaultEnvironment:
    parameters:
      region: eu-west-1
      organizationName: acme-corp
      defaultRegistry: registry.acme-corp.com
    secrets:
      AWS_ACCESS_KEY: ${AWS_ACCESS_KEY}
      GITHUB_TOKEN: ${GITHUB_TOKEN}
      DOCKER_REGISTRY_TOKEN: ${DOCKER_REGISTRY_TOKEN}
```

<a id="default-parameters"></a>

#### 기본 파라미터

템플릿에서 기본 파라미터는 `${{ environment.parameters.* }}`로 접근한다. 이름 충돌을 피하도록 기본 파라미터는 별도 컨텍스트에 분리되어 있다.

```yaml
 parameters:
    - title: Fill in some steps
      required:
        - organizationName
      properties:
        organizationName:
          title: organizationName
          type: string
          description: Unique name of the organization
          ui:autofocus: true
          ui:options:
            rows: 5

  steps:
    - id: deploy
      name: Deploy Application
      action: aws:deploy
      input:
        region: ${{ environment.parameters.region }}  # defaultEnvironment.parameters.region 값이 된다
        organization: ${{ parameters.organizationName }}  # 프론트엔드 입력값이 된다
        otherOrganization: ${{ environment.parameters.organizationName }}  # defaultEnvironment.parameters.organizationName 값이 된다
```

<a id="secrets"></a>

#### 시크릿

기본 시크릿은 환경 변수에서 값을 가져오며, 템플릿 액션에서 `${{ environment.secrets.* }}`로 접근한다. 시크릿은 액션 실행 중에만 쓸 수 있고 프론트엔드 폼에서는 쓸 수 없다.

```yaml
- id: deploy
  name: Deploy with credentials
  action: aws:deploy
  input:
    accessKey: ${{ environment.secrets.AWS_ACCESS_KEY }} # defaultEnvironment.secrets.AWS_ACCESS_KEY 값이 된다
```

**보안 참고:** 시크릿은 로그에서 자동으로 가려지며 백엔드 액션에서만 쓸 수 있고, 프론트엔드에는 절대 노출되지 않는다.

<a id="task-recovery"></a>

## 태스크 복구

스캐폴더는 워커가 재시작하거나 비정상 종료될 때 태스크를 자동으로 복구하는 기능을 지원한다. 이 기능을 활성화하면 `processing` 상태였던 태스크가 복구되어 중단된 지점부터 이어서 실행할 수 있다.

```yaml
scaffolder:
  taskRecovery:
    enabled: true
    staleTimeout: { seconds: 30 } # 선택. 기본값은 30초
```

태스크 복구를 활성화하면 다음과 같이 동작한다.

- 하트비트가 오래된 `processing` 상태 태스크는 자동으로 `open` 상태로 복구된다.
- 시크릿은 태스크가 종료 상태(완료/실패)에 이를 때까지 보존된다.
- 다시 시도할 때 완료된 단계는 건너뛰고, 마지막으로 끝나지 않은 단계부터 재개한다.
- 단계 출력이 복원되어 이후 단계가 이전 결과에 접근할 수 있다.

:::caution[멱등성 있는 액션을 쓴다]

태스크가 복구되거나 다시 시도되면 액션이 두 번 이상 실행될 수 있다. 액션은 성공했지만 워크스페이스 직렬화가 실패한 경우에 이런 일이 생길 수 있다. 워크스페이스가 저장되기 전까지는 단계가 완료로 기록되지 않기 때문이다. 따라서 복구 가능한 템플릿에서 쓰는 액션은 멱등성이 있어야 한다. 사용자 정의 액션에서는 [체크포인트](./writing-custom-actions.md#using-checkpoints-in-custom-actions)를 써서 이를 구현할 수 있다.

:::

<a id="workspace-serialization"></a>

### 워크스페이스 직렬화

기본적으로 태스크 복구는 태스크 워크스페이스(파일 시스템)를 영구 저장하지 않는다. 태스크가 파일을 다루고 워크스페이스가 재시작 후에도 남아 있어야 한다면, 워크스페이스 프로바이더 모듈을 설치하고 따로 설정해야 한다.

워크스페이스 직렬화는 **기본으로 활성화되어 있지 않다**. `workspaceProvider`를 설정해 명시적으로 켜야 한다.

```yaml
scaffolder:
  taskRecovery:
    enabled: true
    workspaceProvider: database # GCS는 'gcpBucket'
```

사용할 수 있는 워크스페이스 프로바이더는 다음과 같다.

- **`database`**: `@backstage/plugin-scaffolder-backend-module-workspace-database`로 워크스페이스를 데이터베이스에 저장한다. 50MB 제한이 있으며 프로덕션 사용은 권장하지 않는다.
- **`gcpBucket`**: `@backstage/plugin-scaffolder-backend-module-gcp`로 워크스페이스를 GCS 버킷에 저장한다. [워크로드 아이덴티티](https://cloud.google.com/iam/docs/workload-identity-federation)가 설정되어 있어야 한다. 버킷 이름은 `scaffolder.taskRecovery.gcsBucket.name`으로 설정한다.

프로바이더를 쓰려면 백엔드에 해당 모듈을 설치한다.

```bash
# 데이터베이스 저장소용(개발 전용)
yarn --cwd packages/backend add @backstage/plugin-scaffolder-backend-module-workspace-database

# GCS 저장소용(프로덕션)
yarn --cwd packages/backend add @backstage/plugin-scaffolder-backend-module-gcp
```

그런 다음 `packages/backend/src/index.ts`에서 백엔드에 모듈을 추가한다.

```ts
backend.add(
  import('@backstage/plugin-scaffolder-backend-module-workspace-database'),
);
```

<a id="migrating-from-experimental-flags"></a>

### 실험적 플래그에서 마이그레이션하기

이전의 실험적 설정을 쓰고 있었다면 새 설정이 이를 대체한다.

| 이전(실험적)                                                  | 새 설정                                     |
| ------------------------------------------------------------- | ------------------------------------------- |
| `scaffolder.EXPERIMENTAL_recoverTasks`                        | `scaffolder.taskRecovery.enabled`           |
| `scaffolder.EXPERIMENTAL_recoverTasksTimeout`                 | `scaffolder.taskRecovery.staleTimeout`      |
| `scaffolder.EXPERIMENTAL_workspaceSerialization`              | `scaffolder.taskRecovery.workspaceProvider` |
| `scaffolder.EXPERIMENTAL_workspaceSerializationProvider`      | `scaffolder.taskRecovery.workspaceProvider` |
| `scaffolder.EXPERIMENTAL_workspaceSerializationGcpBucketName` | `scaffolder.taskRecovery.gcsBucket.name`    |

템플릿별 `spec.EXPERIMENTAL_recovery` 필드는 더 이상 필요하지 않다. `taskRecovery.enabled`를 `true`로 설정하면 모든 태스크가 복구 대상이 된다.

이전 실험적 플래그는 대체 수단으로 아직 지원하지만 사용 중단(deprecated)되었으며, 향후 릴리스에서 제거된다. `EXPERIMENTAL_workspaceSerialization`을 쓴다면 해당 워크스페이스 프로바이더 모듈을 설치하고 등록한다. 데이터베이스 프로바이더 모듈은 처음 시작할 때 레거시 태스크 저장소에 있던 기존 데이터베이스 워크스페이스 스냅샷을 마이그레이션한다. `EXPERIMENTAL_workspaceSerializationProvider` 설정은 계속해서 `EXPERIMENTAL_workspaceSerialization`이 `true`일 때만 프로바이더를 선택한다.

<a id="requiring-scm-user-credentials"></a>

## SCM 사용자 자격 증명 요구하기

지원하는 SCM 액션이 로그인한 사용자가 명시적으로 제공한 자격 증명으로만 동작하도록
요구할 수 있다.

```yaml
scaffolder:
  requireScmUserCredentials: true
```

이 설정을 켜면 지원하는 내장 GitHub, GitLab, Bitbucket Cloud, Bitbucket Server,
Azure DevOps 변경 액션은 사용자가 제공한 토큰이 없는 요청을 거부한다.
`fetch:plain`, `fetch:plain:file`, `fetch:template`, `fetch:template:file` 액션도
GitHub와 GitLab 읽기에 같은 요구 사항을 적용한다. 사용자 토큰 입력을 받지 않는
사용자 정의 액션과 SCM 리더는 영향을 받지 않는다.

GitLab `publish:gitlab` 액션의 `setUserAsOwner`와 `ownerUsername` 입력은 이 설정과
함께 쓸 수 없다. 이 입력에는 GitLab 통합의 특권 자격 증명이 필요하기 때문이다.

<a id="customizing-the-scaffolderpage-with-grouping-and-filtering"></a>

## 그룹화와 필터링으로 ScaffolderPage 사용자 정의하기

아래 절은 레거시(JSX) 프론트엔드 시스템을 다룬다. 새 프론트엔드 시스템은 아래의
[새 프론트엔드 시스템에서 템플릿 페이지 사용자 정의하기](#customizing-the-templates-page-in-the-new-frontend-system)를
참고한다.

소프트웨어 템플릿이 몇 개를 넘어가면 특정 템플릿을 묶어 눈에 띄게 보여 주도록
`ScaffolderPage`를 사용자 정의하고 싶을 수 있다. 다음과 같이 `groups`를 만들어
`ScaffolderPage`에 전달하면 된다.

```tsx
<ScaffolderPage
  groups={[
    {
      title: 'Recommended',
      filter: entity =>
        entity?.metadata?.tags?.includes('recommended') ?? false,
    },
  ]}
/>
```

이 코드는 'recommended' 태그가 붙은 템플릿을 모두 묶어, 이 그룹이나 다른 그룹에 걸러지지
않은 템플릿보다 위쪽, 페이지 맨 위에 보여 준다.

`title` 대신 `titleComponent`를 전달해 그룹을 더 사용자 정의할 수도 있다. 그러면
`title` 값을 쓰는 기본 `ContentHeader` 대신 이 컴포넌트가 헤더로 쓰인다.

![그룹으로 묶인 템플릿](../../assets/software-templates/grouped-templates.png)

일부 템플릿을 숨기는 옵션도 있다.
다음과 같은 유스케이스에 쓸 수 있다.

- 아직 실험 단계라서, 예를 들어 기능 플래그와 함께 쓰려는 경우
- 템플릿 목록에서는 접근할 수 없게 하고, 특정 동작에서 미리 채운 데이터와 함께만 열려는 경우
- 대상 환경에 따라 다른 템플릿 집합을 보여 주려는 경우

```typescript jsx
<ScaffolderPage
  templateFilter={entity =>
    entity?.metadata?.tags?.includes('experimental') ?? false
  }
/>
```

<a id="customizing-the-templates-page-in-the-new-frontend-system"></a>

## 새 프론트엔드 시스템에서 템플릿 페이지 사용자 정의하기

새 프론트엔드 시스템에서는 템플릿 페이지가 익스텐션으로 만들어진다. 그래서 사용자
정의는 JSX props로 전달하지 않고 설정으로 한다.

<a id="defining-template-groups-in-app-configyaml"></a>

### `app-config.yaml`에서 템플릿 그룹 정의하기

`sub-page:scaffolder/templates` 익스텐션은 `groups` 설정 필드를 받는다.
각 그룹에는 `title`과 `filter` 조건식([엔티티 조건식 쿼리](https://backstage.io/docs/features/software-catalog/catalog-customization#entity-predicate-queries)
사용)이 있다. 어느 그룹에도 맞지 않는 템플릿은 자동으로 뒤에 붙는
"Other Templates" 그룹에 들어간다. 그룹을 설정하지 않으면 페이지는
"Templates" 그룹 하나만 렌더링한다.

```yaml
app:
  extensions:
    - sub-page:scaffolder/templates:
        config:
          groups:
            - title: Recommended Services
              filter:
                spec.type: service
            - title: Documentation
              filter:
                spec.type: documentation
```

조건식 값은 대소문자를 구분하지 않고 비교한다. `$exists`, `$in`, `$contains`,
`$hasPrefix` 매처와 `$all`, `$any`, `$not` 논리 연산자도 지원한다. 전체 문법은
[엔티티 조건식 쿼리 참조](https://backstage.io/docs/features/software-catalog/catalog-customization#entity-predicate-queries)를
참고한다.

<a id="filtering-templates-in-app-configyaml"></a>

### `app-config.yaml`에서 템플릿 필터링하기

`sub-page:scaffolder/templates` 익스텐션은 `templateFilter` 설정 필드를 받는다.
이 필드는 표시하기 전에 모든 템플릿에 적용되는 [엔티티 조건식 쿼리](https://backstage.io/docs/features/software-catalog/catalog-customization#entity-predicate-queries)다.
예를 들어 `wip` 태그가 붙은 템플릿을 제외하려면 다음과 같이 한다.

```yaml
app:
  extensions:
    - sub-page:scaffolder/templates:
        config:
          templateFilter:
            $not:
              metadata.tags:
                $contains: wip
```

<a id="filtering-templates-for-the-signed-in-user"></a>

### 로그인한 사용자에 맞게 템플릿 필터링하기

필터가 현재 보는 사용자나 다른 프론트엔드 API에 따라 달라진다면
`ScaffolderTemplateFilterBlueprint`를 쓴다. 이 블루프린트의 `useTemplateFilter`
파라미터는 모든 템플릿에 적용할 조건식을 반환하는 React 훅이다.

예를 들어 다음 모듈은 `owner-only` 태그가 붙은 템플릿을, 소유권 클레임이 템플릿의
`ownedBy` 관계와 일치하는 사용자에게만 보여 준다.

```tsx title="packages/app/src/modules/scaffolderOwnerFilter.tsx"
import { useCallback } from 'react';
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { useEntityOwnership } from '@backstage/plugin-catalog-react';
import { ScaffolderTemplateFilterBlueprint } from '@backstage/plugin-scaffolder-react/alpha';

const ownerFilter = ScaffolderTemplateFilterBlueprint.make({
  name: 'owner-filter',
  params: {
    useTemplateFilter() {
      const { loading, isOwnedEntity } = useEntityOwnership();

      return useCallback(
        template =>
          !template.metadata.tags?.includes('owner-only') ||
          (!loading && isOwnedEntity(template)),
        [loading, isOwnedEntity],
      );
    },
  },
});

export default createFrontendModule({
  pluginId: 'scaffolder',
  extensions: [ownerFilter],
});
```

이 훅에서 카탈로그를 조회해 조직별 그룹 계층 규칙을 구현할 수도 있다. 이 익스텐션과
`templateFilter` 설정 필드가 모두 있으면 템플릿은 두 필터를 모두 통과해야 한다. 템플릿
페이지에는 `ScaffolderTemplateFilterBlueprint` 익스텐션을 하나만 연결할 수 있다.

이 필터는 어떤 카드를 표시할지만 바꾼다. 템플릿이나 템플릿 액션에 접근 제어가 필요하면
권한 프레임워크를 쓴다.

<a id="replacing-the-default-templatecard"></a>

### 기본 `TemplateCard` 교체하기

`@backstage/plugin-scaffolder-react/alpha`에서 내보내는 `TemplateCard`는
교체 가능 컴포넌트(swappable component)다. 앱은 `TemplateCard`를 대상으로 하는
`SwappableComponentBlueprint` 익스텐션을 등록해 이를 교체할 수 있다.

```tsx
// packages/app/src/modules/appModuleScaffolder.tsx
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { SwappableComponentBlueprint } from '@backstage/plugin-app-react';
import { TemplateCard } from '@backstage/plugin-scaffolder-react/alpha';

export const appModuleScaffolder = createFrontendModule({
  pluginId: 'app',
  extensions: [
    SwappableComponentBlueprint.make({
      name: 'scaffolder-template-card',
      params: defineParams =>
        defineParams({
          component: TemplateCard,
          loader: () => import('./MyTemplateCard').then(m => m.MyTemplateCard),
        }),
    }),
  ],
});
```

`packages/app/src/App.tsx`에서 `createApp`의 `features` 배열에
`appModuleScaffolder`를 추가해 앱에 모듈을 연결한다.

`MyTemplateCard`는 `TemplateCardComponentProps`
(`{ template, additionalLinks?, onSelected? }`)를 받는다. 템플릿을 `onSelected`에
연결하는 일은 목록이 처리하므로, 카드는 자신을 선택할 때 `props.onSelected?.()`만
호출하면 된다. `packages/app/src/modules/BuiTemplateCard.tsx`의 예시 앱은 출발점으로
쓸 수 있는 Backstage UI(BUI) 구현을 보여 준다.

<a id="featuring-templates-on-the-homepage-requires-the-new-frontend-system"></a>

## 홈페이지에 템플릿 내세우기(새 프론트엔드 시스템 필요)

스캐폴더 플러그인은 선별한 템플릿을 소개하는 홈페이지 위젯을 제공한다.
이 위젯은 설정 가능한 카탈로그 태그(기본값 `featured`)가 붙은 템플릿을 템플릿 카드 한 줄로 보여 주며,
템플릿 페이지와 같은 교체 가능한 `TemplateCard`를 쓴다.

소개하려는 템플릿에 태그를 추가한다.

```yaml
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata:
  name: nodejs-service
  title: Node.js Service
  tags:
    - featured
```

이 위젯은 `app-config.yaml`에서 설정할 수 있다.

```yaml
app:
  extensions:
    - home-page-widget:scaffolder/featured-templates:
        config:
          title: Golden Paths
          tag: golden-path
```
