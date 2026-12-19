---
title: 직접 만든 템플릿 추가하기
description: 직접 만든 템플릿을 추가하는 방법
---

템플릿은 **소프트웨어 카탈로그**에 `kind`가 `Template`인 엔티티로 저장된다. 템플릿을
정의하는 데 최소한 필요한 것은 `template.yaml` 파일 하나지만, 템플릿으로 채워 넣을
파일도 함께 두는 것이 좋다.

간단한 `template.yaml` 정의는 다음과 같다.

```yaml
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
# 템플릿 자체에 관한 메타데이터
metadata:
  name: v1beta3-demo
  title: Test Action template
  description: scaffolder v1beta3 template demo
spec:
  owner: backstage/techdocs-core
  type: service

  # 프론트엔드에서 폼 입력과 함께 렌더링되는 단계
  parameters:
    - title: Fill in some steps
      required:
        - name
      properties:
        name:
          title: Name
          type: string
          description: Unique name of the component
          ui:autofocus: true
          ui:options:
            rows: 5
    - title: Choose a location
      required:
        - repoUrl
      properties:
        repoUrl:
          title: Repository Location
          type: string
          ui:field: RepoUrlPicker
          ui:options:
            allowedHosts:
              - github.com

  # 스캐폴더 백엔드에서 차례로 실행되는 단계
  steps:
    - id: fetchBase
      name: Fetch Base
      action: fetch:template
      input:
        url: ./template
        values:
          name: ${{ parameters.name }}

    - id: fetchDocs
      name: Fetch Docs
      action: fetch:plain
      input:
        targetPath: ./community
        url: https://github.com/backstage/community/tree/main/backstage-community-sessions

    - id: publish
      name: Publish
      action: publish:github
      input:
        description: This is ${{ parameters.name }}
        repoUrl: ${{ parameters.repoUrl }}
        defaultBranch: 'main'

    - id: register
      name: Register
      action: catalog:register
      input:
        repoContentsUrl: ${{ steps['publish'].output.repoContentsUrl }}
        catalogInfoPath: '/catalog-info.yaml'
```

[Template 엔티티](../software-catalog/descriptor-format.md#kind-template) 문서에서
필수 필드를 더 자세히 볼 수 있다.

`template.yaml`이 준비되면 스캐폴더(Scaffolder)가 쓸 수 있도록 소프트웨어 카탈로그에
추가한다.

:::note

템플릿을 추가하거나 수정하면 로케이션 엔티티를 갱신해야 한다. 그러지 않으면
Backstage가 사용 가능한 템플릿 목록에 템플릿을 표시하지 않거나, 이전 템플릿을 계속
보여 준다. 로케이션 인스턴스를 갱신하려면 `Catalog` 웹 페이지로 가서 `Components` 대신
`Locations`를 고르고, 해당 로케이션 엔티티를 선택한다.
그곳에서 "Scheduled entity refresh" 액션을 나타내는 갱신 아이콘을 누른다.
그러면 템플릿이 업데이트된 것을 볼 수 있다.

:::

[정적 로케이션 설정](../software-catalog/configuration.md#static-location-configuration)으로
템플릿 파일을 카탈로그에 추가할 수 있다. 예를 들면 다음과 같다.

```yaml
catalog:
  locations:
    - type: url
      target: https://github.com/backstage/software-templates/blob/main/scaffolder-templates/react-ssr-template/template.yaml
      rules:
        - allow: [Template]
    - type: file
      target: template.yaml # Backstage는 이 파일이 packages/backend/template.yaml에 있다고 본다
```

또는 `catalog-import` 플러그인으로 템플릿을 추가할 수 있다. 이 플러그인은 따로 설정하지
않았다면 `/catalog-import`에서 실행된다.

직접 템플릿을 작성하는 방법은 [여기](./writing-templates.md) 문서를 참고한다.

직접 수집하지 않고 템플릿을 찾는 방법을 원한다면 몇 가지 선택지가 있다. 그중 하나는 [GitHub 디스커버리](https://backstage.io/docs/integrations/github/discovery) 같은 디스커버리 프로바이더를 쓰는 것이다.

또는 외부 통합을 설정할 수도 있다. [외부 통합](https://backstage.io/docs/features/software-catalog/external-integrations/)에서 설명하듯이, 필요한 템플릿을 호스팅하는 외부 원천이나 플랫폼에 시스템을 연결하는 방식이다.
