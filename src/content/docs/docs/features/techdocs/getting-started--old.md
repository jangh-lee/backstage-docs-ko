---
title: 시작하기(기존 프론트엔드 시스템)
slug: docs/features/techdocs/techdocs-getting-started--old
description: 시작하기 문서
---

::::note
이 문서는 아직 기존 프론트엔드 시스템을 쓰는 Backstage 앱을 위한 것이다. 앱이
새 프론트엔드 시스템을 쓴다면 대신 [최신 가이드](./getting-started.md)를 읽는다.
::::

TechDocs는 Backstage에서 플러그인으로 동작하며 처음부터 설치된 채로 제공되므로, TechDocs를 쓰려면 Backstage를 사용해야 한다.

아직 Backstage를 설정하지 않았다면 [여기](../../getting-started/index.md)에서 시작한다.

<a id="adding-techdocs-frontend-plugin"></a>

## TechDocs 프론트엔드 플러그인 추가하기

첫 단계는 Backstage 애플리케이션에 TechDocs 플러그인을 추가하는 것이다.
새 Backstage 애플리케이션 디렉터리로 이동한 다음 `packages/app` 디렉터리로 가서
`@backstage/plugin-techdocs` 패키지를 설치한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/app add @backstage/plugin-techdocs
```

패키지를 설치했으면 앱에서 플러그인을 가져와야 한다.

`packages/app/src/App.tsx`에서 `TechDocsPage`를 가져오고 `FlatRoutes`에 다음을
추가한다.

```tsx title="packages/app/src/App.tsx"
import {
  DefaultTechDocsHome,
  TechDocsIndexPage,
  TechDocsReaderPage,
} from '@backstage/plugin-techdocs';

const AppRoutes = () => {
  <FlatRoutes>
    {/* ... 다른 플러그인 라우트 */}
    <Route path="/docs" element={<TechDocsIndexPage />}>
      <DefaultTechDocsHome />
    </Route>
    <Route
      path="/docs/:namespace/:kind/:name/*"
      element={<TechDocsReaderPage />}
    />
  </FlatRoutes>;
};
```

페이지를 다른 무언가로 꾸미면 좋을 것이다. 문서에서 텍스트를 선택했을 때 새 이슈 페이지로 이동하는 링크가 나온다면 정말 멋지지 않을까? TechDocs 애드온 프레임워크로 이렇게 하는 방법을 알아보자!

[TechDocs 애드온 프레임워크](https://backstage.io/docs/features/techdocs/addons#installing-and-using-addons)를 쓰면 문서 페이지에 React 컴포넌트를 렌더링할 수 있고, 이 애드온은 어떤 Backstage 플러그인이든 제공할 수 있다. 프레임워크는 [@backstage/plugin-techdocs-react](https://www.npmjs.com/package/@backstage/plugin-techdocs-react) 패키지에서 내보내며, [@backstage/plugin-techdocs-module-addons-contrib](https://www.npmjs.com/package/@backstage/plugin-techdocs-module-addons-contrib) 패키지에는 `<ReportIssue />` 애드온이 있다. 이 두 의존성을 설치하면 다음과 같이 쓸 수 있다.

```tsx
import {
  DefaultTechDocsHome,
  TechDocsIndexPage,
  TechDocsReaderPage,
} from '@backstage/plugin-techdocs';
/* highlight-add-start */
import { TechDocsAddons } from '@backstage/plugin-techdocs-react';
import { ReportIssue } from '@backstage/plugin-techdocs-module-addons-contrib';
/* highlight-add-end */

const AppRoutes = () => {
  <FlatRoutes>
    {/* ... 다른 플러그인 라우트 */}
    <Route path="/docs" element={<TechDocsIndexPage />}>
      <DefaultTechDocsHome />
    </Route>
    <Route
      path="/docs/:namespace/:kind/:name/*"
      element={<TechDocsReaderPage />}
    >
      {/* highlight-add-start */}
      <TechDocsAddons>
        <ReportIssue />
      </TechDocsAddons>
      {/* highlight-add-end */}
    </Route>
  </FlatRoutes>;
};
```

어떻게 보이는지 궁금할 것이다. 아래 이미지를 보자.

<!-- todo: Needs zoomable plugin -->

![TechDocs 이슈 보고 애드온](../../assets/techdocs/report-issue-addon.png)

새 이슈 열기 버튼을 누르면 사용하는 소스 코드 프로바이더에 맞는 새 이슈 페이지로 이동한다.

<!-- todo: Needs zoomable plugin -->

![TechDocs 이슈 보고 템플릿](../../assets/techdocs/report-issue-template.png)

이게 전부다! 이제 프론트엔드가 동작하려면 TechDocs 백엔드 플러그인이 필요하다.

## TechDocs 백엔드 플러그인 추가하기

먼저 `@backstage/plugin-techdocs-backend` 패키지를 설치해야 한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-techdocs-backend
```

그런 다음 백엔드 `index.ts`에 다음 줄을 추가한다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

// 다른 플러그인...

/* highlight-add-start */
backend.add(import('@backstage/plugin-techdocs-backend'));
/* highlight-add-end */

backend.start();
```

이게 전부다! 이제 Backstage 앱에 TechDocs 프론트엔드와 백엔드가 추가되었다. 이제
필요에 맞게 설정을 조정해 보자.

## 설정하기

**전체 설정 참조는 [TechDocs 설정 옵션](configuration.md)을 참고한다.**

### TechDocs 백엔드가 문서를 생성해야 할까?

```yaml
techdocs:
  builder: 'local'
```

문서는 CI/CD에서 생성하기를 권장한다. 자세한 내용은
[TechDocs 아키텍처](architecture.md)의 "기본(Basic)"과 "권장(Recommended)" 절을
읽는다. 하지만 빠르게 시작하고 싶다면 `techdocs.builder`를 `'local'`로 설정해
TechDocs 백엔드가 문서 사이트를 생성하게 한다. `'external'`로 설정하면 Backstage는
각 엔티티의 CI/CD 파이프라인에서 사이트를 생성해 어딘가의 스토리지에 저장한다고
가정한다.

`techdocs.builder`가 `'external'`이면 TechDocs는 생성된 모든 문서가 담긴
스토리지에서 정적 파일을 제공하는, 사실상 읽기 전용에 가까운 방식으로 동작한다.

### 스토리지(퍼블리셔) 선택하기

TechDocs는 생성된 문서 사이트를 어디에 저장하고 어디에서 가져올지 알아야 한다.
이는 [퍼블리셔](./concepts.md#techdocs-publisher)가 관리한다. 예: Google Cloud
Storage, Amazon S3, Backstage 서버의 로컬 파일 시스템.

Backstage를 처음 써 보는 "기본" 구성에서는 로컬 파일 시스템을 써도 괜찮다. 나중에
[클라우드 스토리지 사용하기](./using-cloud-storage.md)를 검토한다.

```yaml
techdocs:
  builder: 'local'
  publisher:
    type: 'local'
```

### Docker in Docker 상황 피하기(선택)

`techdocs.builder`가 `'external'`이면 이 단계를 건너뛰어도 된다.

TechDocs 백엔드 플러그인은 mkdocs가 설치된 Docker 컨테이너를 실행해 소스 파일
(마크다운)에서 문서 프론트엔드를 생성한다. Docker로 Backstage를 배포한다면
Backstage Docker 컨테이너가 TechDocs 백엔드를 위해 또 다른 Docker 컨테이너를
실행하려 한다는 뜻이다.

이 문제를 피할 수 있는 설정이 있다. `app-config.yaml`에 값을 설정해 TechDocs
제너레이터가 mkdocs를 `local`로 실행할지 `docker`로 실행할지 알려 줄 수 있다.
설정이 없으면 기본값은 `docker`로 실행하는 것이다.

```yaml
techdocs:
  builder: 'local'
  publisher:
    type: 'local'
  generator:
    runIn: local
```

`generator.runIn`을 `local`로 설정하면 환경이 TechDocs와 호환되는지 직접 확인해야
한다.

pip로 `mkdocs`와 `mkdocs-techdocs-core` 패키지를 설치해야 하며, 필요하면 OS 패키지
관리자(예: apt)로 `graphviz`와 `plantuml`도 설치한다.

`Dockerfile`의 `USER node` 바로 위에 다음 줄을 넣으면 된다.

```dockerfile
RUN apt-get update && \
    apt-get install -y python3 python3-pip python3-venv && \
    rm -rf /var/lib/apt/lists/*

ENV VIRTUAL_ENV=/opt/venv
RUN python3 -m venv $VIRTUAL_ENV
ENV PATH="$VIRTUAL_ENV/bin:$PATH"

RUN pip3 install mkdocs-techdocs-core
```

요구 버전은 바뀔 수 있으므로
[`Dockerfile`](https://github.com/backstage/techdocs-container/blob/main/Dockerfile)을
확인해 버전을 맞춰야 한다.

Debian 기반 Docker 컨테이너에서는 Python 패키지를 OS 패키지 관리자로 설치하거나
가상 환경 안에 설치해야 한다([관련 PEP](https://peps.python.org/pep-0668/) 참고).
대안으로 [pipx](https://pypa.github.io/pipx/) 같은 도구로 격리된 환경에 Python
패키지를 설치할 수 있다.

위 Dockerfile 스니펫은 최신 `mkdocs-techdoc-core` 패키지를 설치한다. 버전 번호는
해당 [변경 로그](https://github.com/backstage/mkdocs-techdocs-core#changelog)에서
찾을 수 있다. 버전을 고정하려면 아래 예를 참고한다.

```dockerfile
RUN pip3 install mkdocs-techdocs-core==1.2.3
```

참고: Python 3.11 이상을 권장한다.

> 주의: `mkdocs-techdocs-core` 패키지는 다른 모든 Python 패키지를 설치한 뒤에
> 설치한다. 일부 의존성의 올바른 버전을 받으려면 순서가 중요하다.

## 더 읽을거리

- [문서 만들고 게시하기](creating-and-publishing.md)
- [README로 돌아가기](README.md)
