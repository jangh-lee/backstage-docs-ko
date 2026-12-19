---
title: "ui:options 예제"
description: 여러 picker의 ui:options 아래에 지정할 수 있는 입력 props
---

## EntityPicker

`EntityPicker` 필드 익스텐션의 `ui:options` 아래에 지정할 수 있는 입력 props다.

### `allowArbitraryValues`

임의의 사용자 입력을 허용할지 정한다. 기본값은 true다.

`allowArbitraryValues`는 엔티티를 선택할 때 입력 검증을 제공해, 입력한 값이 유효한 엔티티에 대응하도록 한다.

- `allowArbitraryValues`를 `false`로 두고 유효한 엔티티 추가

```yaml
entity:
  title: Entity
  type: string
  description: Entity of the component
  ui:field: EntityPicker
  ui:options:
    allowArbitraryValues: false
```

- `allowArbitraryValues`를 `true`(기본값)로 두고 임의의 엔티티 추가

```yaml
entity:
  title: Entity
  type: string
  description: Entity of the component
  ui:field: EntityPicker
  ui:options:
    allowArbitraryValues: true
```

### `allowedKinds`

사용 중단(deprecated): 대신 `catalogFilter`를 쓴다.

### `catalogFilter`

`catalogFilter`는 엔티티의 어떤 필드로든 선택지를 필터링할 수 있다.

- `kind`가 `Group`인 엔티티 모두 가져오기

```yaml
entity:
  title: Entity
  type: string
  description: Entity of the component
  ui:field: EntityPicker
  ui:options:
    catalogFilter:
      - kind: Group
```

- `kind`가 `Group`이고 spec.type이 `team`인 엔티티 가져오기

```yaml
entity:
  title: Entity
  type: string
  description: Entity of the component
  ui:field: EntityPicker
  ui:options:
    catalogFilter:
      - kind: Group
        spec.type: team
```

spec.\* 값의 자세한 내용은 [여기](../software-catalog/descriptor-format.md#kind-group)를 참고한다.

### `defaultKind`

기본 엔티티 `kind`.

```yaml
system:
  title: System
  type: string
  description: System of the component
  ui:field: EntityPicker
  ui:options:
    catalogFilter:
      kind: System
    defaultKind: System
```

### `defaultNamespace`

엔티티가 속한 네임스페이스의 ID. 기본값은 `default`다.

- `default` 네임스페이스(기본값)의 엔티티 모두 나열하기

```yaml
entity:
  title: Entity
  type: string
  description: Entity of the component
  ui:field: EntityPicker
  ui:options:
    defaultNamespace: default
```

- `payment` 네임스페이스의 엔티티 모두 나열하기

```yaml
entity:
  title: Entity
  type: string
  description: Entity of the component
  ui:field: EntityPicker
  ui:options:
    defaultNamespace: payment
```

### `autoSelect`

입력이 포커스를 잃을 때 강조된 선택지를 자동으로 선택할지 정한다. 기본값은 `true`다.

`false`로 설정하면 사용자는 드롭다운에서 클릭하거나 Enter를 눌러 선택지를 명시적으로 골라야 한다. 선택지를 필터링하려고 입력하다가 실수로 선택되는 일을 막는다.

- `autoSelect`가 `true`인 기본 동작(포커스를 잃으면 자동 선택)

```yaml
entity:
  title: Entity
  type: string
  description: Entity of the component
  ui:field: EntityPicker
  ui:options:
    autoSelect: true
```

- `autoSelect`를 `false`로 두어 명시적 선택 요구

```yaml
entity:
  title: Entity
  type: string
  description: Entity of the component
  ui:field: EntityPicker
  ui:options:
    autoSelect: false
```

## MultiEntityPicker

`MultiEntityPicker` 필드 익스텐션의 `ui:options` 아래에 지정할 수 있는 입력 props다.

### `allowArbitraryValues`

임의의 사용자 입력을 허용할지 정한다. 기본값은 true다.

`allowArbitraryValues`는 엔티티를 선택할 때 입력 검증을 제공해, 입력한 값이 유효한 엔티티에 대응하도록 한다.

- `allowArbitraryValues`를 `false`로 두고 유효한 엔티티 추가

```yaml
entity:
  title: Entities
  type: array
  description: Entities of the component
  ui:field: MultiEntityPicker
  ui:options:
    allowArbitraryValues: false
```

- `allowArbitraryValues`를 `true`(기본값)로 두고 임의의 엔티티 추가

```yaml
entity:
  title: Entities
  type: array
  description: Entities of the component
  ui:field: MultiEntityPicker
  ui:options:
    allowArbitraryValues: true
```

### `catalogFilter`

`catalogFilter`는 엔티티의 어떤 필드로든 선택지를 필터링할 수 있다.

- `kind`가 `Group`인 엔티티 모두 가져오기

```yaml
entity:
  title: Entities
  type: array
  description: Entities of the component
  ui:field: MultiEntityPicker
  ui:options:
    catalogFilter:
      - kind: Group
```

- `kind`가 `Group`이고 spec.type이 `team`인 엔티티 가져오기

```yaml
entity:
  title: Entities
  type: array
  description: Entities of the component
  ui:field: MultiEntityPicker
  ui:options:
    catalogFilter:
      - kind: Group
        spec.type: team
```

spec.\* 값의 자세한 내용은 [여기](../software-catalog/descriptor-format.md#kind-group)를 참고한다.

### `defaultKind`

기본 엔티티 `kind`.

```yaml
system:
  title: System
  type: array
  description: Systems of the component
  ui:field: MultiEntityPicker
  ui:options:
    catalogFilter:
      kind: System
    defaultKind: System
```

### `defaultNamespace`

엔티티가 속한 네임스페이스의 ID. 기본값은 `default`다.

- `default` 네임스페이스(기본값)의 엔티티 모두 나열하기

```yaml
entity:
  title: Entity
  type: array
  description: Entities of the component
  ui:field: MultiEntityPicker
  ui:options:
    defaultNamespace: default
```

- `payment` 네임스페이스의 엔티티 모두 나열하기

```yaml
entity:
  title: Entity
  type: array
  description: Entities of the component
  ui:field: MultiEntityPicker
  ui:options:
    defaultNamespace: payment
```

## `OwnerPicker`

`OwnerPicker` 필드 익스텐션의 `ui:options` 아래에 지정할 수 있는 입력 props다.

### `allowArbitraryValues`

임의의 사용자 입력을 허용할지 정한다. 기본값은 true다.

`allowArbitraryValues`는 소유자를 선택할 때 입력 검증을 제공해, 입력한 값이 유효한 소유자에 대응하도록 한다.

- `allowArbitraryValues`를 `false`로 두고 유효한 소유자 추가

```yaml
owner:
  title: Owner
  type: string
  description: Owner of the component
  ui:field: OwnerPicker
  ui:options:
    allowArbitraryValues: false
```

- `allowArbitraryValues`를 `true`(기본값)로 두고 임의의 소유자 추가

```yaml
owner:
  title: Owner
  type: string
  description: Owner of the component
  ui:field: OwnerPicker
  ui:options:
    allowArbitraryValues: true
```

### `allowedKinds`

사용 중단(deprecated): 대신 `catalogFilter`를 쓴다.

### `catalogFilter`

`catalogFilter`는 엔티티의 어떤 필드로든 선택지를 필터링할 수 있다.

- `kind`가 `Group`인 엔티티 모두 가져오기

```yaml
owner:
  title: Owner
  type: string
  description: Owner of the component
  ui:field: OwnerPicker
  ui:options:
    catalogFilter:
      - kind: Group
```

- `kind`가 `Group`이고 spec.type이 `team`인 엔티티 가져오기

```yaml
owner:
  title: Owner
  type: string
  description: Owner of the component
  ui:field: OwnerPicker
  ui:options:
    catalogFilter:
      - kind: Group
        spec.type: team
```

spec.\* 값의 자세한 내용은 [여기](../software-catalog/descriptor-format.md#kind-group)를 참고한다.

### `defaultNamespace`

소유자가 속한 네임스페이스의 ID. 기본값은 `default`다.

- `default` 네임스페이스(기본값)의 소유자 나열하기

```yaml
owner:
  title: Owner
  type: string
  description: Owner of the component
  ui:field: OwnerPicker
  ui:options:
    catalogFilter:
      - kind: Group
    defaultNamespace: default
```

- `payment` 네임스페이스의 소유자 나열하기

```yaml
owner:
  title: Owner
  type: string
  description: Owner of the component
  ui:field: OwnerPicker
  ui:options:
    catalogFilter:
      - kind: Group
    defaultNamespace: payment
```

## RepoUrlPicker

`RepoUrlPicker` 필드 익스텐션의 `ui:options` 아래에 지정할 수 있는 입력 props다.

### `allowedHosts`

`allowedHosts`에는 이 템플릿이 게시할 수 있게 하려는 위치를 설정해야 한다.
`app-config.yaml`의 통합 설정에 나열된 호스트라면 어느 것이든
쓸 수 있다.

- `github.com`의 리포지터리에만 게시

```yaml
repoUrl:
  title: Repository Location
  type: string
  ui:field: RepoUrlPicker
  ui:options:
    allowedHosts:
      - github.com
```

### `allowedOrganizations`

해당 SCM 플랫폼에서 허용하는 조직 목록. 템플릿이 특정 조직에만 게시하도록 제한할 수 있다.

- `my_organization` 조직의 리포지터리에만 게시

```yaml
repoUrl:
  title: Repository Location
  type: string
  ui:field: RepoUrlPicker
  ui:options:
    allowedOrganizations:
      - my_organization
```

### `allowedProjects`

해당 SCM 플랫폼에서 허용하는 프로젝트 목록. 템플릿이 특정 프로젝트에만 게시하도록 제한할 수 있다.

- `project_1` 프로젝트의 리포지터리에만 게시

```yaml
repoUrl:
  title: Repository Location
  type: string
  ui:field: RepoUrlPicker
  ui:options:
    allowedProjects:
      - project_1
```

### `allowedRepos`

해당 SCM 플랫폼에서 허용하는 리포지터리 목록. 템플릿이 특정 리포지터리 이름에만 게시하도록 제한할 수 있다.

- `repo_1`과 `repo_2` 리포지터리에만 게시

```yaml
repoUrl:
  title: Repository Location
  type: string
  ui:field: RepoUrlPicker
  ui:options:
    allowedRepos:
      - repo_1
      - repo_2
```

### `allowedOwners`

해당 SCM 플랫폼에서 허용하는 소유자 목록. `allowedOwners` 옵션을 설정하면 템플릿이 특정 사용자/그룹이 소유한 리포지터리에만 게시하도록 제한할 수 있다.

- 소유자가 `owner_1`과 `owner_2`인 리포지터리에만 게시

```yaml
repoUrl:
  title: Repository Location
  type: string
  ui:field: RepoUrlPicker
  ui:options:
    allowedOwners:
      - owner_1
      - owner_2
```

### `requestUserCredentials`

정의하면 해당 SCM 플랫폼에 인증하기 위해 사용자 자격 증명을 요청한다.

```yaml
repoUrl:
  title: Repository Location
  type: string
  ui:field: RepoUrlPicker
  ui:options:
    requestUserCredentials:
      secretsKey: USER_OAUTH_TOKEN
      additionalScopes:
        github:
          - workflow:write
```

`secretsKey`는 템플릿 시크릿 컨텍스트 안에서 자격 증명을 저장하는 데 쓰는 키이고, `additionalScopes`는 추가로 요청할 권한 스코프다.

지원하는 `additionalScopes` 값은 `gerrit`, `github`, `gitlab`, `bitbucket`, `azure`다.

### `ownerLabel`

소유자/네임스페이스 필드의 사용자 정의 레이블. 해당 SCM 프로바이더 picker의 기본 레이블을 재정의한다.

- 기본 `Owner` 레이블 대신 `GitLab Namespace` 표시

```yaml
repoUrl:
  title: Repository Location
  type: string
  ui:field: RepoUrlPicker
  ui:options:
    ownerLabel: GitLab Namespace
```

### `ownerDescription`

소유자/네임스페이스 필드의 사용자 정의 설명. 기본 도움말 텍스트를 재정의한다.

- 소유자 필드에 사용자 정의 안내 표시

```yaml
repoUrl:
  title: Repository Location
  type: string
  ui:field: RepoUrlPicker
  ui:options:
    ownerDescription: Your username or group path where the repository will be created
```

### `repoLabel`

리포지터리 이름 필드의 사용자 정의 레이블. 기본 `Repository` 레이블을 재정의한다.

- 기본 레이블 대신 `New Repository Name` 표시

```yaml
repoUrl:
  title: Repository Location
  type: string
  ui:field: RepoUrlPicker
  ui:options:
    repoLabel: New Repository Name
```

### `repoDescription`

리포지터리 이름 필드의 사용자 정의 설명. 기본 도움말 텍스트를 재정의한다.

- 리포지터리 이름 필드에 사용자 정의 안내 표시

```yaml
repoUrl:
  title: Repository Location
  type: string
  ui:field: RepoUrlPicker
  ui:options:
    repoDescription: Type a new repository name
```

### `disableRepoAutocomplete`

true면 리포지터리 이름에 자동 완성 드롭다운 대신 일반 텍스트 입력을 렌더링한다.

- 리포지터리 자동 완성 드롭다운 비활성화

```yaml
repoUrl:
  title: Repository Location
  type: string
  ui:field: RepoUrlPicker
  ui:options:
    disableRepoAutocomplete: true
```

## RepoBranchPicker

`RepoBranchPicker` 필드 익스텐션의 `ui:options` 아래에 지정할 수 있는 입력 props다.

GitLab 브랜치 자동 완성에는 GitLab 스캐폴더(Scaffolder) 백엔드 모듈과
`requestUserCredentials`가 필요하다. 리포지터리는 `repoUrl`이라는 이름의 필드에서
선택해야 한다. 중첩된 GitLab 네임스페이스를 지원한다. 자동 완성을 쓸 수 없을 때도
브랜치를 직접 입력할 수 있다.

### `requestUserCredentials`

정의하면 해당 SCM 플랫폼에 인증하기 위해 사용자 자격 증명을 요청한다.

```yaml
repoUrl:
  title: Repository Branch
  type: string
  ui:field: RepoBranchPicker
  ui:options:
    requestUserCredentials:
      secretsKey: USER_OAUTH_TOKEN
      additionalScopes:
        github:
          - workflow:write
```

`secretsKey`는 템플릿 시크릿 컨텍스트 안에서 자격 증명을 저장하는 데 쓰는 키이고, `additionalScopes`는 추가로 요청할 권한 스코프다.

지원하는 `additionalScopes` 값은 `gerrit`, `github`, `gitlab`, `bitbucket`, `azure`다.

`RepoUrlPicker` 필드 익스텐션도 쓰고 있다면 거기서 이 부분을 그대로 복제하면 된다.

## RepoOwnerPicker

`RepoOwnerPicker` 필드 익스텐션의 `ui:options` 아래에 지정할 수 있는 입력 props다.

### `host`

자동 완성에 쓸 소유자를 가져올 SCM 통합 호스트.

- `github.com`에서 소유자 가져오기

```yaml
repoUrl:
  title: Repository Owner
  type: string
  ui:field: RepoOwnerPicker
  ui:options:
    host: github.com
```

### `excludedOwners`

자동 완성에서 제외할 소유자 목록.

- 자동 완성에서 소유자 `owner_1` 제외

```yaml
repoUrl:
  title: Repository Owner
  type: string
  ui:field: RepoOwnerPicker
  ui:options:
    excludedOwners:
      - owner_1
```

### `requestUserCredentials`

정의하면 해당 SCM 플랫폼에 인증하기 위해 사용자 자격 증명을 요청한다.

```yaml
repoUrl:
  title: Repository Owner
  type: string
  ui:field: RepoOwnerPicker
  ui:options:
    requestUserCredentials:
      secretsKey: USER_OAUTH_TOKEN
      additionalScopes:
        github:
          - workflow:write
```

`secretsKey`는 템플릿 시크릿 컨텍스트 안에서 자격 증명을 저장하는 데 쓰는 키이고, `additionalScopes`는 추가로 요청할 권한 스코프다.

지원하는 `additionalScopes` 값은 `gerrit`, `github`, `gitlab`, `bitbucket`, `azure`다.
