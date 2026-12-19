---
title: 카탈로그 엔티티의 잘 알려진 어노테이션
description: 의미가 정해진 잘 알려진 어노테이션 목록. 카탈로그 엔티티에 붙일 수 있고 플러그인이 필요에 따라 사용한다.
sidebar:
  label: 잘 알려진 어노테이션
---

이 절에서는 의미가 정해진 잘 알려진
[어노테이션](descriptor-format.md#annotations-optional)을 나열한다. 이 어노테이션은
카탈로그 엔티티에 붙일 수 있고 플러그인이 필요에 따라 사용한다.

<a id="annotations"></a>

## 어노테이션

현재 활발히 쓰이는 것으로 알려진 어노테이션 목록이다(전체 목록은 아니다).

### backstage.io/managed-by-location

```yaml
# 예시:
metadata:
  annotations:
    backstage.io/managed-by-location: url:http://github.com/backstage/backstage/blob/master/catalog-info.yaml
```

이 어노테이션의 값은 로케이션 참조 문자열로, 엔티티를 처음 가져온 원천을 가리킨다.
카탈로그가 등록된 로케이션에서 데이터를 가져올 때 이 어노테이션을 자동으로 추가하며,
보통은 사람이 직접 쓰는 값이 아니다. 이 어노테이션은 카탈로그가 지원하는 어떤 유형의
일반 로케이션이든 가리킬 수 있다. 그러므로 항상 `url` 유형이라거나, 단일 파일을
나타낸다고 가정할 수 없다. 또 한 로케이션이 여러 엔티티의 원천이 될 수 있으므로 이는
다대일 관계를 나타낸다.

값의 형식은 `<type>:<target>`이다. target에도 콜론이 들어갈 수 있으므로, 값을
단순히 `:`로 나눠 항목 두 개짜리 배열을 기대하는 방식은 권장하지 않는다. target
부분의 형식은 유형에 따라 다르며 빈 문자열일 수도 있지만, 구분자 콜론은 항상 있다.

### backstage.io/managed-by-origin-location

```yaml
# 예시:
metadata:
  annotations:
    backstage.io/managed-by-origin-location: url:http://github.com/backstage/backstage/blob/master/catalog-info.yaml
```

이 어노테이션의 값은 로케이션 참조 문자열(위 참고)이다. 이 값은 등록되어 엔티티를
생성하게 만든 로케이션을 가리킨다. 대부분의 경우 `backstage.io/managed-by-location`과
`backstage.io/managed-by-origin-location`은 같다. 원래 로케이션이 다른 로케이션에
위임하면 둘이 달라진다. 흔한 예로, 로케이션이 `bootstrap:bootstrap`으로 등록되는
경우가 있다. 이는 해당 로케이션이 Backstage 설치본의 `app-config.yaml`에 들어 있다는
뜻이다.

### backstage.io/orphan

이 어노테이션은 아예 없거나, 정확히 _문자열_ 값 `"true"`로 존재한다. 절대 직접
추가해서는 안 된다. 대신 카탈로그가 처리 루프의 일부로, 엔티티를 "활성" 또는 "살아
있는" 상태로 유지해 주는 등록된 로케이션이나 설정 로케이션이 없는 엔티티에 이
어노테이션을 넣는다.

예를 들어 사용자가 먼저 `Location` `kind` 엔티티를 가리키는 로케이션 URL을 등록하고,
그 엔티티가 가까이 있는 다른 파일 두 개의 `Component` `kind` 엔티티 두 개를 참조한다고
하자. 결과적으로 카탈로그에는 엔티티 세 개가 들어간다. 이제 사용자가 원래 `Location`
엔티티를 고쳐 첫 번째 `Component` `kind` 엔티티만 참조하게 했다고 하자. 이때 다른
`Component` 엔티티는 의도적으로 카탈로그에서 제거되지 _않는다_(안전을 위해서다). 대신
이 고아 표시 어노테이션이 붙어, 원한다면 사용자가 직접 조치해야 완전히 제거할 수
있음을 분명히 한다.

```yaml
# 예시:
metadata:
  annotations:
    backstage.io/orphan: 'true'
```

### backstage.io/techdocs-ref

```yaml
# 예시:
metadata:
  annotations:
    backstage.io/techdocs-ref: dir:.
```

이 어노테이션의 값은 TechDocs 소스 콘텐츠가 _어디에_ 저장되어 있는지 알려 준다. 그래야
콘텐츠를 읽고 문서를 생성할 수 있다. 보통은 `catalog-info.yaml` 자체의 위치를 기준으로
관련 `mkdocs.yml` 파일이 있는 경로를 쓴다.

카탈로그 엔티티의 문서가 엔티티 소스 코드와 함께 있지 않은 드문 경우에는, 이
어노테이션 값이 위에서 설명한 로케이션 참조 문자열 형식에 맞는 절대 URL을 가리킬 수
있다. 예: `url:https://github.com/backstage/backstage/tree/master`

### backstage.io/techdocs-visibility

```yaml
# 예시:
metadata:
  annotations:
    backstage.io/techdocs-visibility: restricted
```

TechDocs 권한 검사가 활성화되어 있으면 권한 정책이 이 어노테이션으로 접근을 제한해야
할 문서를 식별할 수 있다. 이 어노테이션 자체가 접근을 강제하지는 않는다. 어떻게
쓸지는 권한 정책이 정한다. [TechDocs 접근 제한하기](../techdocs/how-to-guides.md#how-to-restrict-access-to-techdocs-using-permissions)를
참고한다.

### backstage.io/techdocs-entity

```yaml
# 예시:
metadata:
  annotations:
    backstage.io/techdocs-entity: component:default/example
```

이 어노테이션의 값은 TechDocs를 소유한 외부 엔티티를 알려 준다. 이를 이용하면
TechDocs 페이지에 TechDocs를 중복해 넣거나 같은 문서를 여러 번 빌드하지 않고도 한
원천의 TechDocs를 참조할 수 있다.

여러 시스템이 하나의 리포지터리를, 그리고 아마도 하나의 TechDocs 위치를 공유하는 복잡한
구성에서 쓰는 어노테이션이다.

### backstage.io/techdocs-entity-path

```yaml
# 예시:
metadata:
  annotations:
    backstage.io/techdocs-entity: component:default/example
    backstage.io/techdocs-entity-path: /path/to/this/component
```

이 어노테이션의 값은 TechDocs를 소유한 외부 엔티티 안에서 이 컴포넌트의 TechDocs가 있는 경로를 알려 준다.
[backstage.io/techdocs-entity](#backstageiotechdocs-entity)와 함께 쓰면 다른 엔티티의 TechDocs 루트뿐 아니라
그 안의 깊은 위치로 바로 링크할 수 있다.

### backstage.io/view-url, backstage.io/edit-url

```yaml
# 예시:
metadata:
  annotations:
    backstage.io/view-url: https://some.website/catalog-info.yaml
    backstage.io/edit-url: https://github.com/my-org/catalog/edit/master/my-service.jsonnet
```

이 어노테이션으로 카탈로그 페이지의 링크를 사용자 정의할 수 있다. 보기 URL은 이
엔티티를 정의하는 정식 메타데이터 YAML을 가리켜야 한다. 편집 URL은 메타데이터의 소스
파일을 가리켜야 한다. 위 예시에서 `my-org`는 모노레포의 Jsonnet 파일로 카탈로그
데이터를 생성하므로 보기 링크와 편집 링크를 바꿔야 한다.

### backstage.io/source-location

```yaml
# 예시:
metadata:
  annotations:
    backstage.io/source-location: url:https://github.com/my-org/my-service/
```

엔티티(보통 `Component`)의 소스 코드를 가리키는 `Location` 참조다. 카탈로그 파일을
소스 코드 리포지터리 자체에서 수집하지 않을 때 유용하다. URL이 폴더를 가리킨다면 상대
경로 해석이 일관되게 동작하도록 끝에 `'/'`를 붙이는 것이 중요하다.

### backstage.io/source-template

```yaml
# 예시:
metadata:
  annotations:
    backstage.io/source-template: template:default/create-react-app-template
```

해당 엔티티를 처음 만들 때 사용한 스캐폴더(Scaffolder) 템플릿의 엔티티 참조를
나타낸다. "비슷한 것 만들기" 같은 경험을 제공하거나, 카탈로그 전반에서 소프트웨어
표준을 얼마나 지키는지 추적하는 데 유용하다.

이 값은 `catalog:write` 액션으로 `catalog-info.yaml` 파일을 만들 때만 엔티티에
자동으로 추가된다. 그 밖의 경우에는 템플릿에 포함된 엔티티 정의에 이 어노테이션이
들어가도록 템플릿 작성자가 챙겨야 한다.

### jenkins.io/job-full-name

```yaml
# 예시:
metadata:
  annotations:
    jenkins.io/job-full-name: folder-name/job-name
```

이 어노테이션의 값은 이 엔티티를 빌드하는 Jenkins 잡의 경로다.

`app-config.yaml`에 인스턴스를 여러 개 설정했다면 값은 `[folder-path]`만 쓰거나
`[instanceName]:[folder-path]` 형식으로 쓸 수 있다.

이 어노테이션을 지정하면 해당 엔티티에 대해 Backstage의 Jenkins 관련 기능이 활성화될
수 있다.

### github.com/project-slug

```yaml
# 예시:
metadata:
  annotations:
    github.com/project-slug: backstage/backstage
```

이 어노테이션의 값은 이 엔티티와 관련된 [GitHub](https://github.com)(공개 GitHub 또는
비공개 GitHub Enterprise 설치본) 리포지터리를 식별하는 슬러그(slug)다. 형식은
`<organization or owner>/<repository>`이며, 브라우저에서 해당 리포지터리를 볼 때 URL
주소 표시줄에 보이는 값과 같다.

이 어노테이션을 지정하면 해당 엔티티에 대해 Backstage의 GitHub 관련 기능이 활성화된다.

### github.com/team-slug

```yaml
# 예시:
metadata:
  annotations:
    github.com/team-slug: backstage/maintainers
```

이 어노테이션의 값은 이 엔티티와 관련된 [GitHub](https://github.com)(공개 GitHub 또는
비공개 GitHub Enterprise 설치본) 팀을 식별하는 슬러그다. 형식은 `<organization>/<team>`이며,
브라우저에서 해당 팀을 볼 때 URL 주소 표시줄에 보이는 값과 같다.

이 어노테이션은 [Group 엔티티](descriptor-format.md#kind-group)에 붙여 해당 엔티티가
GitHub의 그 팀에서 왔음을 표시하는 데 쓸 수 있다.

### github.com/user-login

```yaml
# 예시:
metadata:
  annotations:
    github.com/user-login: freben
```

이 어노테이션의 값은 이 엔티티와 관련된 [GitHub](https://github.com)(공개 GitHub 또는
비공개 GitHub Enterprise 설치본) 사용자를 식별하는 로그인 이름이다. 형식은
`<username>`이며, 브라우저에서 해당 사용자를 볼 때 URL 주소 표시줄에 보이는 값과
같다.

이 어노테이션은 [User 엔티티](descriptor-format.md#kind-user)에 붙여 해당 엔티티가
GitHub의 그 사용자에서 왔음을 표시하는 데 쓸 수 있다.

### github.com/user-id

```yaml
# 예시:
metadata:
  annotations:
    github.com/user-id: 'MDQ6VXNlcmJhY2tzdGFnZS5leGFtcGxl'
```

이 어노테이션의 값은 이 엔티티와 관련된 [GitHub](https://github.com)(공개 GitHub 또는
비공개 GitHub Enterprise 설치본) 사용자를 식별하는 전역 노드 ID다. REST API의
`node_id` 필드, GraphQL API의 `id` 필드에 해당한다. 사용자가 바꿀 수 있는 사용자
이름과 달리 노드 ID는 바뀌지 않는다.

이 어노테이션은 [User 엔티티](descriptor-format.md#kind-user)에 붙여 해당 엔티티가
GitHub의 그 사용자에서 왔음을 표시하는 데 쓸 수 있다. 이 어노테이션이 있으면
`userIdMatchingUserEntityAnnotation` 로그인 리졸버가 인증 중에 GitHub 사용자 ID로
사용자를 매칭할 수 있다.

### gitlab.com/user-id

```yaml
# 예시:
metadata:
  annotations:
    gitlab.com/user-id: '123456'
```

이 어노테이션의 값은 이 엔티티와 관련된 [GitLab](https://gitlab.com)(공개 GitLab 또는
비공개 GitLab 설치본) 사용자를 식별하는 숫자 사용자 ID다. 자체 호스팅 GitLab
인스턴스에서는 어노테이션 키가 `{integration-host}/user-id`가 되며, 여기서
`{integration-host}`는 GitLab 인스턴스의 호스트 이름이다. 바뀔 수 있는 사용자 이름과
달리 사용자 ID는 바뀌지 않는다.

이 어노테이션은 [User 엔티티](descriptor-format.md#kind-user)에 붙여 해당 엔티티가
GitLab의 그 사용자에서 왔음을 표시하는 데 쓸 수 있다. 이 어노테이션이 있으면
`userIdMatchingUserEntityAnnotation` 로그인 리졸버가 인증 중에 GitLab 사용자 ID로
사용자를 매칭할 수 있다.

### gocd.org/pipelines

```yaml
# 예시:
metadata:
  annotations:
    gocd.org/pipelines: backstage,backstage-pr,backstage-builder
```

이 어노테이션의 값은 CI/CD 정보를 가져올 GoCD 파이프라인 이름을 쉼표로 구분한
목록이다.

파이프라인 이름은 보통 파이프라인 정의용 `gocd.yml` 파일에 정의되어 있다.

이 어노테이션을 지정하면 해당 엔티티에 대해 Backstage의 GoCD 관련 기능이 활성화된다.

### periskop.io/service-name

```yaml
# 예시:
metadata:
  annotations:
    periskop.io/service-name: pump-station
```

이 어노테이션의 값은 해당 엔티티의 periskop 프로젝트 이름이다.

이 어노테이션을 지정하면 periskop 플러그인이 설치된 경우 해당 엔티티에 대해 Backstage의
[Periskop](https://periskop.io/) 관련 기능이 활성화된다.

### sentry.io/project-slug

```yaml
# 예시:
metadata:
  annotations:
    sentry.io/project-slug: backstage/pump-station
```

이 어노테이션의 값은 조직 안의 [Sentry](https://sentry.io) 프로젝트 슬러그(또는 ID)다.
값은 `[organization]/[project-slug]` 형식이나 `[project-slug]`만 쓰는 형식일 수 있다.
조직 슬러그를 생략하면 `app-config.yaml`의 값(`sentry.organization`)을 대신 쓴다.

이 어노테이션을 지정하면 해당 엔티티에 대해 Backstage의 Sentry 관련 기능이 활성화될 수
있다.

### rollbar.com/project-slug

```yaml
# 예시:
metadata:
  annotations:
    rollbar.com/project-slug: backstage/pump-station
```

이 어노테이션의 값은 조직 안의 [Rollbar](https://rollbar.com) 프로젝트 슬러그(또는
ID)다. 값은 `[organization]/[project-slug]` 형식이나 `[project-slug]`만 쓰는 형식일 수
있다. 조직 슬러그를 생략하면 `app-config.yaml`의 값(`rollbar.organization`, 그다음
`organization.name`)을 대신 쓴다.

이 어노테이션을 지정하면 해당 엔티티에 대해 Backstage의 Rollbar 관련 기능이 활성화될 수
있다.

### circleci.com/project-slug

```yaml
# 예시:
metadata:
  annotations:
    circleci.com/project-slug: github/spotify/pump-station
```

이 어노테이션의 값은 조직 안의 [CircleCI](https://circleci.com/) 프로젝트 슬러그(또는
ID)다. 값은 `[source-control-manager]/[organization]/[project-slug]` 형식이나
`[organization]/[project-slug]`만 쓰는 형식일 수 있다. `[source-control-manager]`
슬러그를 생략하면 `bitbucket`을 대신 쓴다.

이 어노테이션을 지정하면 Backstage의 CI/CD 기능이 해당 엔티티에 대해 CircleCI 데이터를
표시한다.

`github.com/project-slug`와 `circleci.com/project-slug` 어노테이션을 함께 지정하면 둘
다 CI/CD 기능에 쓰일 수 있어 문제가 생길 수 있다.

### backstage.io/ldap-rdn, backstage.io/ldap-uuid, backstage.io/ldap-dn

```yaml
# 예시:
metadata:
  annotations:
    backstage.io/ldap-rdn: my-team
    backstage.io/ldap-uuid: c57e8ba2-6cc4-1039-9ebc-d5f241a7ca21
    backstage.io/ldap-dn: cn=my-team,ou=access,ou=groups,ou=spotify,dc=spotify,dc=net
```

이 어노테이션의 값은 LDAP에서 엔티티를 수집할 때 찾은 해당 속성이다. 수집 시점에
서버가 제공한 속성에 따라 일부는 없을 수 있다.

### graph.microsoft.com/tenant-id, graph.microsoft.com/group-id, graph.microsoft.com/user-id

```yaml
# 예시:
metadata:
  annotations:
    graph.microsoft.com/tenant-id: 6902611b-ffc1-463f-8af3-4d5285dc057b
    graph.microsoft.com/group-id: c57e8ba2-6cc4-1039-9ebc-d5f241a7ca21
    graph.microsoft.com/user-id: 2de244b5-104b-4e8f-a3b8-dce3c31e54b6
```

이 어노테이션의 값은 Microsoft Graph API에서 엔티티를 수집할 때 찾은 해당 속성이다.
수집 시점에 서버가 제공한 속성에 따라 일부는 없을 수 있다.

### sonarqube.org/project-key

```yaml
# 예시:
metadata:
  annotations:
    sonarqube.org/project-key: pump-station
```

이 어노테이션의 값은 조직 안의 [SonarQube](https://sonarqube.org) 또는
[SonarCloud](https://sonarcloud.io) 프로젝트 키다.

이 어노테이션을 지정하면 해당 엔티티에 대해 Backstage의 SonarQube 관련 기능이 활성화될
수 있다.

### backstage.io/code-coverage

```yaml
# 예시:
metadata:
  annotations:
    backstage.io/code-coverage: scm-only
```

이 어노테이션의 값은 code-coverage Backstage 플러그인의 동작을 제어한다. `scm-only`로
설정하면 플러그인은 소스 관리 시스템에 저장된 파일만 고려한다(예: 생성된 코드는
무시한다). `enabled`로 설정하면 커버리지 리포트에 포함된 모든 파일을 고려한다.

### vault.io/secrets-path

```yaml
# 예시:
metadata:
  annotations:
    vault.io/secrets-path: test/backstage
```

이 어노테이션의 값은 Vault에서 엔티티의 시크릿이 있는 경로다. Vault 플러그인을 쓰는데
이 어노테이션이 없으면, 대신 `catalog-info.yaml`에 무엇이 빠졌는지 알려 주는 메시지가
표시된다.

<a id="deprecated-annotations"></a>

## 사용 중단된 어노테이션

다음 어노테이션은 사용 중단(deprecated)되었으며, 마이그레이션을 돕기 위해서만 여기에
나열한다.

### backstage.io/github-actions-id

이 어노테이션은 한동안 GitHub Actions 기능을 활성화하는 데 쓰였다. 지금은 같은 값
형식의 [github.com/project-slug](#githubcomproject-slug) 어노테이션을 대신 쓴다.

### backstage.io/definition-at-location

이 어노테이션으로 다른 로케이션에서 API 정의를 불러올 수 있었다. 대신
[치환](./descriptor-format.md#substitutions-in-the-descriptor-format)을 쓴다.

### jenkins.io/github-folder

대신 `jenkins.io/job-full-name`을 쓴다.

<a id="links"></a>

## 링크

- [디스크립터 형식: 어노테이션](descriptor-format.md#annotations-optional)
