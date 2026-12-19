---
title: Azure DevOps 디스커버리
description: Azure DevOps 조직의 리포지터리에서 카탈로그 엔티티 자동 탐색
sidebar:
  label: 디스커버리
---

Azure DevOps 통합에는 Azure DevOps 안에 있는 카탈로그 엔티티를 찾아내는 전용 엔티티 프로바이더가 있다. 프로바이더는 Azure DevOps 조직을 크롤링해 설정한 경로와 일치하는 엔티티를 등록한다. 정적 로케이션이나 카탈로그에 직접 추가하는 방식의 대안으로 쓸 만하다.

이 가이드는 Azure DevOps 엔티티 프로바이더(권장) 또는 Azure DevOps 프로세서를 설치하고 설정하는 방법을 설명한다.

## 의존성

### 코드 검색 기능

Azure 디스커버리는 Azure DevOps의 코드 검색(Code Search) 기능으로 동작하며, 이 기능은 기본으로 켜져 있지 않을 수 있다. Azure DevOps Services에서는 조직 설정(Organization Settings)의 설치된 확장 목록에서 확인할 수 있다. Azure DevOps Server에서는 컬렉션 설정(Collection Settings)에서 확인할 수 있다.

코드 검색 확장이 목록에 없으면 [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=ms.vss-code-search&targetId=f9352dac-ba6e-434e-9241-a848a510ce3f&utm_source=vstsproduct&utm_medium=SearchExtStatus)에서 설치할 수 있다.

### Azure 통합

`host`와 `token`으로 [Azure 통합](locations.md)을 설정한다. 클라우드 사용자는 host가 `dev.azure.com`이어야 하고, 그 밖의 경우에는 온프레미스 호스트 이름을 지정한다.

## 설치

설정에 프로바이더 설정을 하나 이상 추가한다.

```yaml title="app-config.yaml"
catalog:
  providers:
    azureDevOps:
      yourProviderId: # 설정이 바뀌어도 데이터셋·프로바이더를 식별한다
        organization: myorg
        project: myproject
        repository: service-* # service-*로 시작하는 모든 리포지터리와 일치한다
        path: /catalog-info.yaml
        schedule: # 선택 사항, SchedulerServiceTaskScheduleDefinition과 같은 옵션
          # cron, ISO duration, 코드에서 쓰는 "human duration"을 지원한다
          frequency: { minutes: 30 }
          # ISO duration, 코드에서 쓰는 "human duration"을 지원한다
          timeout: { minutes: 3 }
      yourSecondProviderId: # 설정이 바뀌어도 데이터셋·프로바이더를 식별한다
        organization: myorg
        project: '*' # 모든 프로젝트와 일치한다
        repository: '*' # 모든 리포지터리와 일치한다
        path: /catalog-info.yaml
      anotherProviderId: # another identifier
        organization: myorg
        project: myproject
        repository: '*' # 모든 리포지터리와 일치한다
        path: /src/*/catalog-info.yaml # /src 폴더 깊숙한 곳까지 파일을 찾는다
      yetAnotherProviderId: # 또 하나 있다 :)
        host: selfhostedazure.yourcompany.com
        organization: myorg
        project: myproject
        branch: development
```

사용할 수 있는 파라미터는 다음과 같다.

- **`host:`** _(선택 사항)_ 기본값은 `dev.azure.com`이다. 레거시 `{org}.visualstudio.com` 도메인이나 온프레미스 설치에서는 필수다.
- **`organization:`** 조직 슬러그(온프레미스 사용자는 컬렉션). 필수.
- **`project:`** _(필수)_ 프로젝트 슬러그. 위 예시처럼 와일드카드를 지원한다. '\*'를 쓰면 모든 프로젝트를 검색한다. 프로젝트 이름에 공백이 있으면 `project: '"My Project Name"'`처럼 작은따옴표와 큰따옴표를 함께 쓴다.
- **`repository:`** _(선택 사항)_ 리포지터리 이름. 위 예시처럼 와일드카드를 지원한다. 지정하지 않으면 모든 리포지터리를 검색한다.
- **`path:`** _(선택 사항)_ catalog-info.yaml 파일을 찾을 위치. 기본값은 /catalog-info.yaml이다.
- **`branch:`** _(선택 사항)_ 사용할 브랜치 이름.
- **`schedule`**:
  - **`frequency`**:
    태스크를 얼마나 자주 실행할지 정한다. 시스템은 호출이 겹치지 않도록 최대한 노력한다.
  - **`timeout`**:
    태스크를 한 번 호출할 때 걸릴 수 있는 최대 시간.
  - **`initialDelay`** _(선택 사항)_:
    첫 번째 호출이 일어나기 전에 지나야 하는 시간.
  - **`scope`** _(선택 사항)_:
    `'global'` 또는 `'local'`. 동시성 제어의 범위를 정한다.

:::note

- path 파라미터는 Azure DevOps 웹 인터페이스의 검색과 같은 규칙을 따른다. 자세한 내용은 [공식 검색 문서](https://docs.microsoft.com/en-us/azure/devops/project/search/get-started-search?view=azure-devops)를 참고한다.
- branch 파라미터를 쓰려면 원하는 브랜치가 Azure DevOps Repositories의 "Searchable branches" 목록에 추가되어 있어야 한다. 다음 순서로 추가한다.

1. Azure DevOps에 접속해 브랜치를 추가할 리포지터리를 연다.
2. 화면 왼쪽 아래의 "Settings"를 클릭한다.
3. 왼쪽 탐색 모음에서 "Options"를 선택한다.
4. "Searchable branches" 섹션에서 "Add" 버튼을 눌러 새 브랜치를 추가한다.
5. 나타나는 창에 추가할 브랜치 이름을 입력하고 "Add"를 클릭한다.
6. 추가한 브랜치가 "Searchable branches" 목록에 나타난다.

:::

브랜치가 인덱싱되어 검색할 수 있게 되기까지 시간이 걸릴 수 있다.

이 프로바이더는 기본 프로바이더가 아니므로 먼저 Azure 카탈로그 플러그인을 설치해야 한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-azure
```

그런 다음 백엔드에 다음 줄을 추가한다.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-catalog-backend-module-azure'));
/* highlight-add-end */
```
