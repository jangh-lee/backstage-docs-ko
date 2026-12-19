---
title: TechDocs 사용 방법 가이드 (기존 프론트엔드 시스템)
slug: docs/features/techdocs/techdocs-how-to-guides--old
description: TechDocs 관련 사용 방법 가이드
sidebar:
  label: 사용 방법 가이드
---

::::note
이 문서는 아직 기존 프론트엔드 시스템을 쓰는 Backstage 앱을 위한 것이다. 앱이 새
프론트엔드 시스템을 쓴다면 [현재 가이드](./how-to-guides.md)를 대신 읽는다.
::::

<a id="how-to-migrate-from-techdocs-basic-to-recommended-deployment-approach"></a>

## TechDocs 기본 배포 방식에서 권장 배포 방식으로 마이그레이션하는 방법

TechDocs 기본 배포 방식과 권장 배포 방식의 주된 차이는 문서를 생성하고 저장하는
위치다. 기본 설정, 즉 기본 제공(out-of-the-box) 설정에서는 Backstage 인스턴스를
실행하는 서버에서 문서를 생성하고 저장한다. 반면 권장 설정에서는 CI/CD에서 문서를
생성하고, 생성된 사이트를 외부 스토리지(예: AWS S3 또는 GCS)에 저장한다.
Backstage 인스턴스의 TechDocs는 읽기 전용 모드가 되어야 한다. 자세한 내용과 이점은
[TechDocs 아키텍처](architecture.md)를 참고한다.

기본 설정에서 권장 설정으로 바꾸는 단계는 다음과 같다.

### 1. 클라우드 스토리지 준비하기

AWS, Google Cloud, Microsoft Azure 같은 클라우드 스토리지 프로바이더를 고른다.
TechDocs에서 [클라우드 스토리지 사용하기](using-cloud-storage.md)의 자세한 안내를
따른다.

### 2. CI/CD에서 스토리지로 퍼블리시하기

원본 마크다운 파일이 있는 각 리포지터리의 CI/CD 워크플로에서 TechDocs 사이트를
퍼블리시하기 시작한다. 자세한 안내는 [CI/CD 설정하기](configuring-ci-cd.md)를
참고한다.

### 3. TechDocs를 읽기 전용 모드로 바꾸기

Backstage 인스턴스의 `app-config.yaml`에서 `techdocs.builder`를 `'local'`에서
`'external'`로 바꾼다. 이렇게 하면 TechDocs가 문서를 생성하려고 하지 않는다.
[TechDocs 설정](configuration.md)을 참고한다.

<a id="how-to-understand-techdocs-ref-annotation-values"></a>

## techdocs-ref 어노테이션 값 이해하기

TechDocs가 문서를 생성하도록 설정되어 있으면, 먼저 엔티티의 `catalog-info.yaml`
파일에 정의된 `backstage.io/techdocs-ref` 어노테이션 값을 바탕으로 원본 파일을
다운로드한다. 이 단계를 [준비(Prepare)](./concepts.md#techdocs-preparer) 단계라고도
한다.

문서가 있는 각 카탈로그 엔티티의 `catalog-info.yaml`에서 `backstage.io/techdocs-ref`
어노테이션은 거의 모든 경우에 `dir:.`로 설정하기를 강력히 권장한다. TechDocs는 문서를
해당 소프트웨어의 소스 코드와 함께 작성하고 관리해야 한다는 "docs like code" 철학을
따르기 때문이다.

`dir:.`는 다음과 같은 뜻으로 해석할 수 있다.

- 문서 소스 코드가 `catalog-info.yaml` 파일과 같은 위치에 있다.
- 특히 `mkdocs.yml` 파일이 `catalog-info.yaml`과 형제 관계다(즉 같은 디렉터리에
  있다).
- 두 파일이 있는 디렉터리(와 모든 하위 디렉터리)를 다운로드하면 문서의 원본 콘텐츠를
  모두 얻을 수 있다.

엔티티의 디렉터리 트리는 다음과 같은 모습이다.

```text
├── catalog-info.yaml
├── mkdocs.yml
└── docs
    └── index.md
```

예를 들어 루트 디렉터리를 간결하게 유지하고 싶다면 `mkdocs.yml` 파일을 하위
디렉터리에 두고 `backstage.io/techdocs-ref` 어노테이션 값을 그에 맞게 바꾸면 된다.
예: `dir:./sub-folder`

```text
├── catalog-info.yaml
└── sub-folder
    ├── mkdocs.yml
    └── docs
        └── index.md
```

드물지만 TechDocs 원본 콘텐츠를 `catalog-info.yaml`과 완전히 다른 위치에서 관리하고
저장한다면, 대신 URL 로케이션 참조를 지정할 수 있다. 정확한 값은 소스 코드 호스팅
프로바이더에 따라 다르다. `dir:` 접두사 대신 `url:` 접두사를 쓴다는 점에 유의한다.
예시는 다음과 같다.

- **GitHub**: `url:https://githubhost.com/org/repo/tree/<branch_name>`
- **GitLab**: `url:https://gitlabhost.com/org/repo`
- **Bitbucket**: `url:https://bitbuckethost.com/project/repo/src/<branch_name>`
- **Azure**: `url:https://azurehost.com/organization/project/_git/repository`

`dir:` 접두사로 하위 디렉터리를 지정할 수 있는 것처럼, 리포지터리 안에서
`mkdocs.yml` 파일과 `docs/` 디렉터리가 있는 루트가 아닌 디렉터리의 경로도 지정할 수
있다. 상대 경로 해석이 일관되게 동작하려면 끝에 '/'를 붙여야 한다.

예:
`url:https://github.com/backstage/backstage/tree/master/plugins/techdocs-backend/examples/documented-component/`

<a id="why-is-url-reader-faster-than-a-git-clone"></a>

### URL 리더가 git clone보다 빠른 이유

URL 리더는 소스 코드 호스팅 프로바이더를 이용해 리포지터리의 zip이나 tarball을
다운로드한다. 이 아카이브에는 git 히스토리가 없다. 또한 압축 파일이다. 따라서 git
clone이 전송해야 하는 데이터보다 파일 크기가 훨씬 작다.

<a id="how-to-customize-the-techdocs-home-page"></a>

## TechDocs 홈 페이지를 사용자 정의하는 방법

TechDocs는 Backstage의 검색 플러그인, 카탈로그 플러그인과 비슷한 조합(composability)
패턴을 사용한다. 쓰기 편하도록 카탈로그 플러그인과 비슷한 기본 표 형태의 화면을
제공하지만, 조직의 필요에 맞춘 완전히 사용자 정의된 화면을 제공할 수도 있다. 예를
들어 TechDocs에는 그리드 기반 레이아웃(`<EntityListDocsGrid>`)과 패널
레이아웃(`TechDocsCustomHome`)이 대안으로 들어 있다.

이 작업은 `app` 패키지에서 한다. 기본적으로 `App.tsx`에서 다음과 같은 코드를 볼 수
있다.

```tsx
const AppRoutes = () => {
  <FlatRoutes>
    <Route path="/docs" element={<TechDocsIndexPage />}>
      <DefaultTechDocsHome />
    </Route>
  </FlatRoutes>;
};
```

<a id="using-techdocscustomhome"></a>

### TechDocsCustomHome 사용하기

TechDocs 패널 레이아웃(`<TechDocsCustomHome />`)을 쓰면 TechDocs 홈 페이지를 쉽게
사용자 정의할 수 있다.

`App.tsx`를 다음과 같이 수정한다.

```tsx
import { Fragment, PropsWithChildren } from 'react';
import { TechDocsCustomHome } from '@backstage/plugin-techdocs';
//...

const options = { emptyRowsWhenPaging: false };
const linkDestination = (entity: Entity): string | undefined => {
  return entity.metadata.annotations?.['external-docs'];
};
const techDocsTabsConfig = [
  {
    label: 'Recommended Documentation',
    panels: [
      {
        title: 'Golden Path',
        description: 'Documentation about standards to follow',
        panelType: 'DocsCardGrid',
        panelProps: { CustomHeader: () => <ContentHeader title='Golden Path'/> },
        filterPredicate: entity =>
          entity?.metadata?.tags?.includes('golden-path') ?? false,
      },
      {
        title: 'Recommended',
        description: 'Useful documentation',
        panelType: 'InfoCardGrid',
        panelProps: {
          CustomHeader: () => <ContentHeader title='Recommended' />
          linkDestination: linkDestination,
        },
        filterPredicate: entity =>
          entity?.metadata?.tags?.includes('recommended') ?? false,
      },
    ],
  },
  {
    label: 'Browse All',
    panels: [
      {
        description: 'Browse all docs',
        filterPredicate: filterEntity,
        panelType: 'TechDocsIndexPage',
        title: 'All',
        panelProps: { PageWrapper: Fragment, CustomHeader: Fragment, options: options },
      },
    ],
  },
];
const docsFilter = {
  kind: ['Location', 'Resource', 'Component'],
  'metadata.annotations.featured-docs': CATALOG_FILTER_EXISTS,
}
const customPageWrapper = ({ children }: PropsWithChildren<{}>) =>
  (<PageWithHeader title="Docs" themeId="documentation">{children}</PageWithHeader>)
const AppRoutes = () => {
  <FlatRoutes>
    <Route
      path="/docs"
      element={
        <TechDocsCustomHome
          tabsConfig={techDocsTabsConfig}
          filter={docsFilter}
          CustomPageWrapper={customPageWrapper}
        />
      }
    />
  </FlatRoutes>;
};
```

<a id="building-a-custom-home-page"></a>

### 사용자 정의 홈 페이지 만들기

`<DefaultTechDocsHome />`을 아무 React 컴포넌트로 바꿀 수도 있다. 그러면 그 자리에
해당 컴포넌트가 렌더링된다. 이런 컴포넌트는 보통 `packages/app/src/components/techdocs`
아래 새 디렉터리에 만들어 관리하고, `App.tsx`에서 가져와 사용하게 된다.

예를 들어 다음과 같은 사용자 정의 홈 페이지 컴포넌트를 정의할 수 있다.

```tsx
import { ReactNode } from 'react';

import { Content } from '@backstage/core-components';
import {
  CatalogFilterLayout,
  EntityOwnerPicker,
  EntityTagPicker,
  UserListPicker,
  EntityListProvider,
} from '@backstage/plugin-catalog-react';
import {
  TechDocsPageWrapper,
  TechDocsPicker,
} from '@backstage/plugin-techdocs';
import { Entity } from '@backstage/catalog-model';

import { EntityListDocsGrid } from '@backstage/plugin-techdocs';

export type CustomTechDocsHomeProps = {
  groups?: Array<{
    title: ReactNode;
    filterPredicate: ((entity: Entity) => boolean) | string;
  }>;
};

export const CustomTechDocsHome = ({ groups }: CustomTechDocsHomeProps) => {
  return (
    <TechDocsPageWrapper>
      <Content>
        <EntityListProvider>
          <CatalogFilterLayout>
            <CatalogFilterLayout.Filters>
              <TechDocsPicker />
              <UserListPicker initialFilter="all" />
              <EntityOwnerPicker />
              <EntityTagPicker />
            </CatalogFilterLayout.Filters>
            <CatalogFilterLayout.Content>
              <EntityListDocsGrid groups={groups} />
            </CatalogFilterLayout.Content>
          </CatalogFilterLayout>
        </EntityListProvider>
      </Content>
    </TechDocsPageWrapper>
  );
};
```

그런 다음 `App.tsx`에 다음을 추가한다.

```tsx
import { CustomTechDocsHome } from './components/techdocs/CustomTechDocsHome';
// ...
const AppRoutes = () => {
  <FlatRoutes>
    <Route path="/docs" element={<TechDocsIndexPage />}>
      <CustomTechDocsHome
        groups={[
          {
            title: 'Recommended Documentation',
            filterPredicate: entity =>
              entity?.metadata?.tags?.includes('recommended') ?? false,
          },
          {
            title: 'My Docs',
            filterPredicate: 'ownedByUser',
          },
        ]}
      />
    </Route>
  </FlatRoutes>;
};
```

<a id="how-to-customize-the-techdocs-reader-page"></a>

## TechDocs 리더 페이지를 사용자 정의하는 방법

TechDocs 홈을 사용자 정의할 수 있는 것처럼 TechDocs 리더 페이지도 사용자 정의할 수
있다. 이 작업은 `app` 패키지에서 한다. 기본적으로 `App.tsx`에서 다음과 같은 코드를
볼 수 있다.

```tsx
const AppRoutes = () => {
  <Route path="/docs/:namespace/:kind/:name/*" element={<TechDocsReaderPage />}>
    {techDocsPage}
  </Route>;
};
```

`techDocsPage`는 `packages/app/src/components/techdocs`에 있는 기본 techdocs 리더
페이지다. 따로 설정하지 않아도 다음 요소가 들어 있다.

```tsx
<Page themeId="documentation">
  <TechDocsReaderPageHeader />
  <TechDocsReaderPageSubheader />
  <TechDocsReaderPageContent />
</Page>
```

`techDocsPage`를 직접 꾸미고 싶다면 TechDocsPage의 자식 요소를 다른 것으로 바꾸면
된다. _헤더만_ 바꾸고 싶을 수도 있다.

```tsx
<Page themeId="documentation">
  <Header type="documentation" title="Custom Header" />
  <TechDocsReaderPageContent />
</Page>
```

문서 내 검색을 끄고 싶을 수도 있다.

```tsx
<Page themeId="documentation">
  <Header type="documentation" title="Custom Header" />
  <TechDocsReaderPageContent withSearch={false} />
</Page>
```

TechDocs 페이지 전체를 바꾸고 싶을 수도 있다.

```tsx
<Page themeId="documentation">
  <Header type="documentation" title="Custom Header" />
  <Content data-testid="techdocs-content">
    <p>my own content</p>
  </Content>
</Page>
```

<a id="how-to-migrate-from-techdocs-alpha-to-beta"></a>

## TechDocs 알파에서 베타로 마이그레이션하는 방법

> 이 가이드는 외부 스토리지 프로바이더와 외부 CI/CD를 사용하는 "권장" TechDocs 배포
> 방식에만 해당한다. "기본" 또는 "기본 제공(out-of-the-box)" 설정을 쓴다면 여기서
> 멈춰도 된다! 따로 할 일이 없다.

이 가이드에서 TechDocs 베타 버전은 다음과 같이 정의한다.

- **TechDocs 플러그인**: `v0.11.0` 이상
- **TechDocs 백엔드 플러그인**: `v0.10.0` 이상
- **TechDocs CLI**: `v0.7.0` 이상

TechDocs 베타 버전은 TechDocs 콘텐츠에 접근하고 저장하는 방식에 호환성을 깨는 변경을
도입했다. 이 변경으로 대소문자를 구분하지 않는 엔티티 트리플릿 경로로 페이지에 접근할
수 있게 되었다(예: `/docs/namespace/kind/name`. 이전 버전에서는
`/docs/namespace/Kind/name`으로만 접근할 수 있었다). 이 변경을 적용하려면 엔티티
트리플릿을 소문자로 바꾼 오브젝트 키로 외부 스토리지 프로바이더에 문서를 저장해야 한다.

베타 버전 이후 새로 설치한 TechDocs는 아무 조치 없이도 잘 동작한다. 하지만 이 버전
이전부터 TechDocs를 운영했다면 스토리지 버킷의 기존 콘텐츠가 모두 이 소문자 엔티티
트리플릿 규칙에 맞도록 마이그레이션해야 한다.

1. **스토리지 프로바이더에 올바른 권한이 있는지 확인한다**: 스토리지 프로바이더의 파일을
   마이그레이션하려면 `techdocs-cli`가 파일을 읽고, 복사하고, 이름을 바꾸고, 옮기고,
   삭제할 수 있어야 한다. 정확한 방법은 스토리지 프로바이더마다 다르므로 자세한 내용은
   [클라우드 스토리지 사용하기][using-cloud-storage] 페이지를 참고한다.

2. **파일을 파괴하지 않는 방식으로 마이그레이션한다**: 최신 버전의 `techdocs-cli`가
   설치되어 있는지 확인한다. 그런 다음 사용하는 프로바이더와 설정에 맞는 값으로 다음
   명령을 실행한다. 이 명령은 원본 파일을 지우지 않고 모든 파일을 예를 들어
   `namespace/Kind/name/index.html`에서 `namespace/kind/name/index.html`로 복사한다.

```sh
techdocs-cli migrate --publisher-type <awsS3|googleGcs|azureBlobStorage> --storage-name <bucket/container name> --verbose
```

3. **TechDocs 플러그인의 갱신된 버전을 배포한다**: 위 마이그레이션을 실행했다면
   Backstage 인스턴스에 TechDocs 백엔드 플러그인과 프론트엔드 플러그인의 베타 버전을
   배포할 수 있다.

4. **TechDocs 사이트가 여전히 로드되고 접근 가능한지 확인한다**: 엔티티 트리플릿의
   대소문자를 바꿔 가며 TechDocs 사이트에 접근해 본다. 예:
   `/docs/namespace/KIND/name` 또는 `/docs/namespace/kind/name`. URL 경로의 대소문자와
   관계없이 TechDocs 사이트가 로드되어야 한다.

5. **스토리지에서 예전 오브젝트를 정리한다**: TechDocs 사이트에 접근할 수 있는 것을
   확인했다면 TechDocs CLI의 `migrate` 명령에 `removeOriginal` 플래그를 추가해 다시
   실행해서 스토리지 버킷을 정리할 수 있다.

```sh
techdocs-cli migrate --publisher-type <awsS3|googleGcs|azureBlobStorage> --storage-name <bucket/container name> --removeOriginal --verbose
```

6. **CI/CD 파이프라인이 TechDocs CLI 베타 버전을 쓰도록 갱신한다**: 마지막으로
   모든 CI/CD 파이프라인이 TechDocs CLI v0.x.y 이상을 쓰도록 갱신한다. 그러면 앞으로
   모든 사이트가 소문자로 바뀐 새 엔티티 트리플릿 경로로 퍼블리시된다.

이 마이그레이션을 실행하다 문제가 생기면 [이슈를
보고한다][beta-migrate-bug]. 설정을 바꿔 일시적으로 베타 이전의 스토리지 규칙으로
되돌릴 수 있다.

```yaml
techdocs:
  legacyUseCaseSensitiveTripletPaths: true
```

[beta-migrate-bug]:
https://github.com/backstage/backstage/issues/new?assignees=&labels=bug&template=bug_template.md&title=[TechDocs]%20Unable%20to%20run%20beta%20migration
[using-cloud-storage]: ./using-cloud-storage.md

<a id="how-to-implement-your-own-techdocs-apis"></a>

## TechDocs API를 직접 구현하는 방법

TechDocs 플러그인은 기본적으로 두 가지 주요 API의 구현을 제공한다. 하나는 렌더링할
파일을 가져오기 위해 TechDocs 스토리지와 통신하는
[TechDocsStorageApi](https://github.com/backstage/backstage/blob/55114cfeb7045e3e5eeeaf67546b58964f4adcc7/plugins/techdocs/src/api.ts#L33)이고,
다른 하나는 techdocs-backend와 통신하는
[TechDocsApi](https://github.com/backstage/backstage/blob/55114cfeb7045e3e5eeeaf67546b58964f4adcc7/plugins/techdocs/src/api.ts#L49)다.

필요에 맞게 이 두 API를 직접 구현해야 할 때가 있다. 이 가이드에서는 두 단계로
그 방법을 안내한다.

1. 필요에 맞게 `TechDocsStorageApi`와 `TechDocsApi` 인터페이스를 구현한다.

```typescript
export class TechDocsCustomStorageApi implements TechDocsStorageApi {
  // 직접 구현한다
}

export class TechDocsCustomApiClient implements TechDocsApi {
  // 직접 구현한다
}
```

2. `App.tsx`에서 `ApiFactories`를 사용해 API 참조 `techdocsStorageApiRef`와
   `techdocsApiRef`를 새로 구현한 API로 오버라이드한다.
   [앱 API 자세히 알아보기](https://backstage.io/docs/api/utility-apis#app-apis).

```typescript
const app = createApp({
  apis: [
    // TechDocsStorageApi
    createApiFactory({
      api: techdocsStorageApiRef,
      deps: { discoveryApi: discoveryApiRef, configApi: configApiRef },
      factory({ discoveryApi, configApi }) {
        return new TechDocsCustomStorageApi({ discoveryApi, configApi });
      },
    }),
    // TechDocsApi
    createApiFactory({
      api: techdocsApiRef,
      deps: { discoveryApi: discoveryApiRef },
      factory({ discoveryApi }) {
        return new TechDocsCustomApiClient({ discoveryApi });
      },
    }),
  ],
});
```

<a id="how-to-add-the-documentation-setup-to-your-software-templates"></a>

## 소프트웨어 템플릿에 문서 설정을 추가하는 방법

Backstage의 [소프트웨어 템플릿](https://backstage.io/docs/features/software-templates/)은
사용자가 미리 설정된 템플릿으로 새 컴포넌트를 만들 수 있게 돕는 도구다. 기본
템플릿 세트가 함께 제공되며,
[직접 만든 템플릿을 추가](https://backstage.io/docs/features/software-templates/adding-templates)할
수도 있다.

직접 만든 템플릿이 있다면 그 템플릿에 TechDocs에 필요한 설정을 넣기를 강력히
권장한다. 그러면 사용자가 새 컴포넌트를 만들 때 TechDocs 사이트가 자동으로 준비되어
바로 기술 문서를 쓰기 시작할 수 있다.

이 가이드에서는 새 템플릿에 필요한 설정과 기본 마크다운 파일 몇 개를 추가하는 방법을
안내한다. 단계를 따라갈 때
[react-ssr-template](https://github.com/backstage/software-templates/tree/main/scaffolder-templates/react-ssr-template)을
참고 자료로 쓸 수 있다.

사전 요구 사항:

- `template.yaml`과, 최소한 `catalog-info.yaml`이 들어 있는 skeleton 폴더를 갖춘
  기존 소프트웨어 템플릿

1. skeleton 폴더의 `catalog-info.yaml`에 다음 줄을 추가해 컴포넌트의 엔티티 설명을
   갱신한다.

```yaml
annotations:
  backstage.io/techdocs-ref: dir:.
```

TechDocs는
[`backstage.io/techdocs-ref` 어노테이션](../software-catalog/well-known-annotations.md#backstageiotechdocs-ref)을
사용해 엔티티의 TechDocs 사이트를 생성할 문서 원본 파일을 다운로드한다.

2. skeleton 폴더의 루트에 다음 내용으로 `mkdocs.yml` 파일을 만든다.

```yaml
site_name: ${{values.component_id}}
site_description: ${{values.description}}

nav:
  - Introduction: index.md

plugins:
  - techdocs-core
```

3. skeleton 폴더에 `/docs` 폴더를 만들고 그 안에 최소한 `index.md` 파일을 둔다.

예를 들어 `docs/index.md`에 다음 내용을 넣을 수 있다.

```markdown
# ${{ values.component_id }}

${{ values.description }}

## Getting started

Start writing your documentation by adding more markdown (.md) files to this
folder (/docs) or replace the content in this file.
```

:::note

`site_name`, `component_id`, `site_description` 값은 `template.yaml`을 어떻게
설정했는지에 따라 달라진다.

:::

끝! 이제 직접 만든 소프트웨어 템플릿에서 TechDocs를 지원한다.

<a id="prevent-download-of-google-fonts"></a>

### Google 글꼴 다운로드 막기

Backstage 인스턴스가 인터넷에 접속할 수 없으면 생성이 실패한다. TechDocs가 Google에서 Roboto 글꼴을 다운로드하려고 하기 때문이다. mkdocs.yaml에 다음 줄을 추가하면 이 동작을 끌 수 있다.

```yaml
theme:
  name: material
  font: false
```

:::note

`name: material`을 꼭 추가해야 한다. 그렇지 않으면 동작하지 않는다.

:::

<a id="how-to-enable-iframes-in-techdocs"></a>

## TechDocs에서 iframe을 활성화하는 방법

TechDocs는 [DOMPurify](https://github.com/cure53/DOMPurify) 라이브러리로 HTML을
정제(sanitize)해 XSS 공격을 막는다.

허용 호스트 목록을 바탕으로 일부 iframe을 허용할 수 있다. 그러려면
`app-config.yaml`의 `techdocs.sanitizer.allowedIframeHosts` 설정에 허용할 호스트를
추가한다.

예시는 다음과 같다.

```yaml
techdocs:
  sanitizer:
    allowedIframeHosts:
      - drive.google.com
```

이렇게 하면 src 속성의 호스트가 `sanitizer.allowedIframeHosts` 목록에 있는 iframe이
모두 표시된다.

<a id="how-to-enable-custom-elements-in-techdocs"></a>

## TechDocs에서 사용자 정의 요소를 활성화하는 방법

TechDocs는 [DOMPurify](https://github.com/cure53/DOMPurify) 라이브러리로 HTML을
정제해 XSS 공격을 막는다.

허용 패턴 목록을 바탕으로 사용자 정의 요소(custom element)를 허용할 수 있다. 그러려면
`app-config.yaml`의 `techdocs.sanitizer.allowedCustomElementTagNameRegExp`와
`allowedCustomElementAttributeNameRegExp` 설정에 허용할 요소와 속성을 추가한다.

예시는 다음과 같다.

```yaml
techdocs:
  sanitizer:
    allowedCustomElementTagNameRegExp: '^backstage-',
    allowedCustomElementAttributeNameRegExp: 'attribute1|attribute2',
```

이렇게 하면 `<backstage-element attribute1="value"></backstage-element>` 같은 사용자 정의 요소가 결과 HTML에서 허용된다.

<a id="how-to-allow-additional-uri-protocols-in-techdocs"></a>

## TechDocs에서 추가 URI 프로토콜을 허용하는 방법

TechDocs는 [DOMPurify](https://github.com/cure53/DOMPurify) 라이브러리로 HTML을
정제해 XSS 공격을 막는다.

프로토콜 목록을 바탕으로 추가 URI 프로토콜을 허용할 수 있다. 그러려면
`app-config.yaml`의 `techdocs.sanitizer.additionalAllowedURIProtocols`와
`additionalAllowedURIProtocols` 설정에 허용할 프로토콜을 추가한다.

예시는 다음과 같다.

```yaml
techdocs:
  sanitizer:
    additionalAllowedURIProtocols: ["vscode"],
```

이렇게 하면 `<a href="vscode://settings/">VSCode Settings<a>` 같은 링크가 결과 HTML에서 허용된다.

<a id="how-to-render-plantuml-diagram-in-techdocs"></a>

## TechDocs에서 PlantUML 다이어그램을 렌더링하는 방법

PlantUML을 쓰면 일반 텍스트 언어로 다이어그램을 만들 수 있다. 각 다이어그램 설명은 키워드(다이어그램 종류에 따라 @startXYZ와 @endXYZ)로 시작한다. UML 다이어그램에는 @startuml과 @enduml 키워드를 사용해야 한다. 모든 다이어그램 종류에 관한 자세한 내용은 [PlantUML 언어 참조 가이드](https://plantuml.com/guide)에서 볼 수 있다.

<a id="uml-diagram-details-"></a>

### UML 다이어그램 상세

<a id="embedded-plantuml-diagram-example"></a>

#### 내장 PlantUML 다이어그램 예시

이 경우 마크다운 파일 자체에 다이어그램 설명이 들어 있다.

````md
```plantuml
@startuml
title Login Sequence
    ComponentA->ComponentB: Login Request
    note right of ComponentB: ComponentB logs message
    ComponentB->ComponentA: Login Response
@enduml
```
````

<a id="referenced-plantuml-diagram-example"></a>

#### 참조 PlantUML 다이어그램 예시

이 경우 마크다운 파일이 다이어그램 설명이 들어 있는 다른 파일(`*.puml` 또는 `*.pu`)을 참조한다.

````md
```plantuml
!include umldiagram.puml
```
````

참고: 외부 다이어그램 파일을 참조하려면 다이어그램 디렉터리를 경로에 포함해야 한다. 자세한 내용은 [`Dockerfile`](https://github.com/backstage/techdocs-container/blob/main/Dockerfile)을 참고한다.

<a id="how-to-add-mermaid-support-in-techdocs"></a>

## TechDocs에 Mermaid 지원을 추가하는 방법

TechDocs에 Mermaid 지원을 추가하는 방법은 몇 가지가 있다. [Kroki](https://kroki.io)나 [markdown-inline-mermaid](https://github.com/johanneswuerbach/markdown-inline-mermaid)로 빌드할 때 다이어그램을 생성하거나, [`backstage-plugin-techdocs-addon-mermaid`](https://github.com/johanneswuerbach/backstage-plugin-techdocs-addon-mermaid) 플러그인으로 브라우저에서 다이어그램을 생성할 수 있다. 현재 [데모 사이트의 Mermaid 예시](https://demo.backstage.io/docs/default/component/backstage-demo/examples/mermaid/)에는 `backstage-plugin-techdocs-addon-mermaid` 플러그인을 사용한다.

<a id="using-kroki"></a>

### Kroki 사용하기

TechDocs에 `Mermaid` 지원을 추가하려면 텍스트 설명으로 다이어그램을 만드는
[`kroki`](https://kroki.io)를 쓸 수 있다. Kroki는 널리 쓰이는 모든
diagrams-as-a-code 도구를 위한 단일 렌더링 게이트웨이다. 매우 많은 다이어그램 종류를
지원한다.

1. **Docker 이미지 만들고 퍼블리시하기:** 다음 `Dockerfile`로 Docker 이미지를 만들고
   DockerHub에 퍼블리시한다.

```docker
FROM python:3.10-alpine

RUN apk update && apk --no-cache add gcc musl-dev openjdk11-jdk curl graphviz ttf-dejavu fontconfig

RUN pip install --upgrade pip && pip install mkdocs-techdocs-core==1.2.0

RUN pip install mkdocs-kroki-plugin

ENTRYPOINT [ "mkdocs" ]
```

DockerHub에 리포지터리를 만들고, `Dockerfile`이 있는 폴더에서 다음 명령을
실행한다.

```shell
docker build . -t dockerHub_Username/repositoryName:tagName
```

Docker 이미지가 준비되면 DockerHub에 푸시한다.

2. **app-config.yaml 갱신하기:** 앱이 TechDocs를 생성할 때 DockerHub에서 이 Docker
   이미지를 가져오게 한다.

```python
techdocs:
  builder: 'local' # Alternatives - 'external'
  generator:
    runIn: 'docker' # Alternatives - 'local'
    dockerImage: dockerHub_Username/repositoryName:tagName
    pullImage: true
  publisher:
    type: 'local' # 대안은 'googleGcs', 'awsS3'이다. 사용법은 문서를 본다.
```

3. **`mkdocs.yml`에 `kroki` 플러그인 추가하기:**

```yml
plugins:
  - techdocs-core
  - kroki
```

:::note

`mkdocs.yml`에 `kroki` `ServerURL` 설정도 지정하는 편이 좋을 가능성이 크다.
기본값은 공개 호스팅되는 `kroki.io`다. 조직의 다이어그램에 민감한 정보가 있다면
[자체 서버](https://docs.kroki.io/kroki/setup/install/)를 구축해 대신 사용해야 한다.
플러그인 설정에 관한 자세한 내용은
[mkdocs-kroki-plugin 설정](https://github.com/AVATEAM-IT-SYSTEMHAUS/mkdocs-kroki-plugin#config)을
참고한다.

:::

4. **TechDocs에 mermaid 코드 추가하기:**

````md
```kroki-mermaid
sequenceDiagram
GitLab->>Kroki: Request rendering
Kroki->>Mermaid: Request rendering
Mermaid-->>Kroki: Image
Kroki-->>GitLab: Image
```
````

끝! 이제 mermaid와 함께 다음 다이어그램을 지원한다.

- `PlantUML`
- `BlockDiag`
- `BPMN`
- `ByteField`
- `SeqDiag`
- `ActDiag`
- `NwDiag`
- `PacketDiag`
- `RackDiag`
- `C4 with PlantUML`
- `Ditaa`
- `Erd`
- `Excalidraw`
- `GraphViz`
- `Nomnoml`
- `Pikchr`
- `Svgbob`
- `UMlet`
- `Vega`
- `Vega-Lite`
- `WaveDrom`

<a id="using-markdown-inline-mermaid"></a>

### `markdown-inline-mermaid` 사용하기

TechDocs에서 `markdown-inline-mermaid`로 Mermaid 다이어그램을 생성하려면 다음을 해야 한다.

1. Dockerfile에서 `markdown-inline-mermaid`와 그 의존성을 설치해야 하고, `@mermaid-js/mermaid-cli`도 설치해야 한다.

   ```dockerfile title="Dockerfile"
   RUN apt-get install -y chromium
   RUN pip3 install mkdocs-techdocs-core markdown-inline-mermaid
   RUN npm install -g @mermaid-js/mermaid-cli
   ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium
   ```

2. 이제 `mkdocs.yml` 파일에 다음 섹션을 추가해야 한다(이미 있을 `plugins`처럼 루트 수준에 둔다).

   ```yaml title="mkdocs.yml"
   markdown_extensions:
     - markdown_inline_mermaid
   ```

3. 이렇게 하면 마크다운 파일에 다음과 같이 Mermaid 다이어그램을 추가할 수 있다.

   ````md
   ```mermaid
   sequenceDiagram
   Alice->>John: Hello John, how are you?
   John-->>Alice: Great!
   Alice-)John: See you later!
   ```
   ````

<a id="using-the-backstage-plugin-techdocs-addon-mermaid-plugin"></a>

### `backstage-plugin-techdocs-addon-mermaid` 플러그인 사용하기

플러그인 README의 [시작하기](https://github.com/johanneswuerbach/backstage-plugin-techdocs-addon-mermaid?tab=readme-ov-file#getting-started) 안내를 따른다.

<a id="how-to-implement-a-hybrid-build-strategy"></a>

## 하이브리드 빌드 전략을 구현하는 방법

[권장 배포](./architecture.md#recommended-deployment)의 한계 하나는 사용자가
TechDocs를 퍼블리시하려면 CI/CD 프로세스를 수정해야 한다는 점이다. 어떤 사용자에게는
이 작업이 불필요하고, Backstage에 사용자를 온보딩하는 데 진입 장벽이 된다. 반면
순수하게 로컬에서만 TechDocs를 빌드하면 TechDocs 작성자는 Backstage가 제공하는 도구와,
Backstage에 포함된 `mkdocs` 설치본이 제공하는 플러그인과 기능만 쓸 수 있다.

두 유스케이스를 모두 수용하려면 어떤 TechDocs를 로컬에서 빌드하고 어떤 TechDocs를
외부에서 빌드할지 정하는 로직을 담은 사용자 정의
[빌드 전략](./concepts.md#techdocs-build-strategy)을 구현할 수 있다.

이 하이브리드 빌드 모델을 구현하려면 다음을 따른다.

1. Backstage 인스턴스의 `app-config.yaml`에서 `techdocs.builder`를 `'local'`로
   설정한다. 그러면 '기본 제공(out-of-the-box)' 경험을 원하는 사용자를 위해 Backstage가
   문서를 빌드한다.
2. 프로덕션 배포에서 하듯이 TechDocs 외부 스토리지를 설정한다.
   그러면 Backstage가 스토리지에 문서를 퍼블리시할 수 있고, 다른 사용자도 자신의
   CI/CD 파이프라인에서 문서를 퍼블리시할 수 있다.
3. `DocsBuildStrategy` 인터페이스를 구현하는 사용자 정의 빌드 전략을 만들고, 주어진
   엔티티의 문서를 빌드할지 판단하는 사용자 정의 로직을 구현한다.
   예를 들어 엔티티의 `company.com/techdocs-builder` 어노테이션이 `'local'`로
   설정되었을 때만 문서를 빌드하려면 다음과 같이 한다.

   ```typescript
   export class AnnotationBasedBuildStrategy {
     private readonly config: Config;

     constructor(config: Config) {
       this.config = config;
     }

     async shouldBuild(_: Entity): Promise<boolean> {
       return (
         this.entity.metadata?.annotations?.['company.com/techdocs-builder'] ===
         'local'
       );
     }
   }
   ```

4. 이 빌드 전략의 인스턴스를 TechDocs 백엔드 `createRouter` 메서드의
   `docsBuildStrategy` 파라미터로 넘긴다.

이제 사용자는 엔티티에 `company.com/techdocs-builder` 어노테이션을 추가해 TechDocs
백엔드가 문서를 빌드하고 퍼블리시하게 할지 고를 수 있다. 이 어노테이션 값이
`'local'`이면 TechDocs 백엔드가 문서를 빌드하고 퍼블리시한다.
`company.com/techdocs-builder` 어노테이션 값이 `'local'`이 아니면 사용자가 TechDocs
외부 스토리지의 적절한 위치에 문서를 직접 퍼블리시해야 한다.

<a id="hybrid-build-strategy-using-the-backend-system"></a>

### 백엔드 시스템으로 하이브리드 빌드 전략 구현하기

백엔드 시스템으로 하이브리드 빌드 전략을 설정하려면 위와 같은 단계를 따르되, 4단계에서는 다음을 해야 한다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

import { createBackendModule } from '@backstage/backend-plugin-api';
import {
  DocsBuildStrategy,
  techdocsBuildsExtensionPoint,
} from '@backstage/plugin-techdocs-node';

const techdocsCustomBuildStrategy = createBackendModule({
  pluginId: 'techdocs',
  moduleId: 'customBuildStrategy',
  register(env) {
    env.registerInit({
      deps: {
        techdocs: techdocsBuildsExtensionPoint,
      },
      async init({ techdocs }) {
        const docsBuildStrategy: DocsBuildStrategy = {
          shouldBuild: async params =>
            params.entity.metadata?.annotations?.[
              'demo.backstage.io/techdocs-builder'
            ] === 'local',
        };

        techdocs.setBuildStrategy(docsBuildStrategy);
      },
    });
  },
});

// 다른 플러그인...

/* highlight-add-start */
backend.add(import('@backstage/plugin-techdocs-backend'));
backend.add(techdocsCustomBuildStrategy);
/* highlight-add-end */

backend.start();
```

:::note

아직 가져오지 않았다면 백엔드 `package.json`에 `@backstage/plugin-techdocs-node` 패키지를 추가해야 할 수 있다.

:::

<a id="how-to-use-other-mkdocs-plugins"></a>

## 다른 mkdocs 플러그인을 사용하는 방법

기본 플러그인인 [mkdocs-techdocs-core](https://github.com/backstage/mkdocs-techdocs-core)는 TechDocs를 활성화하는 데 필요한 최소한의 플러그인 세트를 제공한다. 하지만 조직에는 코어 세트 이상이 필요할 수 있다. 다른 플러그인을 활성화하는 권장 방법은 다음과 같다.

<a id="install-the-plugin"></a>

### 플러그인 설치하기

<a id="with-ci-generation"></a>

#### CI에서 생성하는 경우

CI에서 `@techdocs/cli`로 HTML 파일을 생성한다면, cli를 실행하는 런타임에 원하는 mkdocs 플러그인을 설치해야 한다. 이 런타임은 예를 들어 Docker 이미지나 Jenkins 노드일 수 있다. 방금 설치한 플러그인을 cli가 인식하도록 `--no-docker` 플래그를 사용한다.

<a id="with-local-generation"></a>

#### 로컬에서 생성하는 경우

[spotify/techdocs](https://github.com/backstage/techdocs-container)를 확장하는 새 Docker 이미지를 만든다. 대략 다음과 같다.

```dockerfile
FROM spotify/techdocs:<version>

pip install <the_plugin_you_want>
...
```

그런 다음 이미지를 퍼블리시하고, 설정의 `techdocs.generator.dockerImage` [키](https://github.com/backstage/techdocs-container)에 지정해 사용한다.

<a id="specify-the-plugin-in-the-mkdocs-config"></a>

### mkdocs 설정에 플러그인 지정하기

플러그인을 사용하려면 `mkdocs.yaml` 파일에 나열해야 한다. 해당 파일마다 플러그인을 추가하거나 기본값을 지정할 수 있다.

모든 TechDocs 컴포넌트에서 mkdocs 플러그인을 쓸 수 있게 하려면 설정에 따라 `techdocs.generator.mkdocs.defaultPlugins` [설정](https://github.com/backstage/backstage/blob/master/plugins/techdocs-backend/config.d.ts#L64C14-L64C14)에 나열하거나 `--defaultPlugin` [cli 옵션](https://backstage.io/docs/features/techdocs/cli#generate-techdocs-site-from-a-documentation-project)을 사용한다.

<a id="reference-another-components-techdocs"></a>

## 다른 컴포넌트의 TechDocs 참조하기

예를 들어 웹사이트와 API를 포함한 시스템처럼 엔티티가 여러 개인 시스템을 모노레포에서 제공한다면, TechDocs를 리포지터리의 한 위치에 두고 싶을 수 있다.

이 경우 `backstage.io/techdocs-entity` 어노테이션을 추가해 소유자의 `entityRef`를 가리키고 그 TechDocs를 사용할 수 있다. 이렇게 하면 하위 컴포넌트가 상위 엔티티의 문서를 읽어 `AboutCard` 요소의 TechDocs 링크와 Techdocs 탭을 채운다.

```yaml
apiVersion: backstage.io/v1alpha1
kind: System
metadata:
  name: example
  namespace: default
  title: Example
  description: This is the parent entity
  annotations:
    backstage.io/techdocs-ref: dir:.

---
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: example-platform
  title: Example Application Platform
  namespace: default
  description: This is the child entity
  annotations:
    backstage.io/techdocs-entity: system:default/example
```

<a id="deep-linking-into-techdocs"></a>

### TechDocs 딥 링크

`backstage.io/techdocs-entity-path` 어노테이션을 사용하면 컴포넌트 TechDocs 안의 특정 페이지로 딥 링크할 수 있다.
`backstage.io/techdocs-entity`와 함께 쓰거나 단독으로 쓸 수 있다.

```yaml
apiVersion: backstage.io/v1alpha1
kind: System
metadata:
  name: example
  namespace: default
  title: Example
  description: This is the parent entity
  annotations:
    backstage.io/techdocs-ref: dir:.

---
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: example-platform
  title: Example Application Platform
  namespace: default
  description: This is the child entity
  annotations:
    backstage.io/techdocs-entity: system:default/example
    backstage.io/techdocs-entity-path: /path/to/component/docs
```

<a id="how-to-resolve-broken-links-from-moved-or-renamed-pages-in-your-documentation-site"></a>

## 문서 사이트에서 옮기거나 이름을 바꾼 페이지의 깨진 링크를 해결하는 방법

TechDocs는 [mkdocs-redirects](https://github.com/mkdocs/mkdocs-redirects/tree/master) 플러그인으로 TechDocs 사이트의 리디렉션 맵을 만들 수 있다. 이렇게 하면 사이트에서 이름을 바꾸거나 옮긴 페이지로 향하는 깨진 링크를 지정한 대체 페이지로 리디렉션할 수 있다.
TechDocs는 사용자가 접근하려는 페이지가 더 이상 관리되지 않는다고 알린 뒤 리디렉션한다. 외부 사이트로의 리디렉션은 지원하지 않는다. 외부 리디렉션을 지정하면 대신 문서 사이트의 인덱스 페이지로 리디렉션된다.

<a id="create-download-links-for-static-assets"></a>

## 정적 에셋의 다운로드 링크 만들기

PDF 문서, 이미지, 코드 템플릿처럼 사용자가 다운로드할 수 있는 파일을 제공하고 싶을
수 있다. docs 디렉터리에 들어 있는 파일의 다운로드 링크는 마크다운 링크 뒤에
`{: download }`를 붙여 만들 수 있다.

```markdown
[Link text](https://example.com/foo.jpg){: download }
```

링크를 클릭하면 사용자의 브라우저가 파일을 `download.jpg`라는 이름으로 다운로드한다.

다운로드할 때 붙을 파일 이름을 정하려면 파일 이름을 지정한다.

```markdown
[Link text](https://example.com/foo.jpg){: download="foo.jpg" }
```
