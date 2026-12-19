---
title: TechDocs 사이트를 생성하고 게시하도록 CI/CD 설정하기
description: TechDocs 사이트를 생성해 클라우드 스토리지에 게시하도록 CI/CD 설정하기
---

[권장 배포 구성](./architecture.md#recommended-deployment)에서 TechDocs는 클라우드
스토리지 버킷(GCS, AWS S3 등)에서 정적으로 생성된 문서 파일을 읽는다. 문서
사이트는 문서 파일이 들어 있는 리포지터리와 연결된 CI/CD 워크플로에서 생성된다.
이 문서는 [`techdocs-cli`](./cli.md)로 CI에서 문서를 생성하고 클라우드 스토리지에
게시하는 단계를 설명한다.

여기서 설명하는 단계는 모든 종류의 CI 프로바이더(GitHub Actions, CircleCI, Jenkins
등)를 대상으로 한다. 편의를 위해 프로바이더별 전용 도구(예: GitHub Actions 러너,
CircleCI orb 등)도 이곳에서 제공할 예정이다.

아래 안내를 요약하면 다음과 같다.

```sh
# 예제 스크립트

# 준비
REPOSITORY_URL='https://github.com/org/repo'
git clone $REPOSITORY_URL
cd repo

# @techdocs/cli, mkdocs, mkdocs 플러그인 설치
npm install -g @techdocs/cli
pip install "mkdocs-techdocs-core==1.*"

# 생성(변경 감지를 위한 콘텐츠 해시를 자동으로 계산한다)
techdocs-cli generate --no-docker

# 게시(문서가 바뀌지 않았으면 --skip-if-unchanged로 업로드를 건너뛴다)
techdocs-cli publish --publisher-type awsS3 --storage-name <bucket/container> --entity <Namespace/Kind/Name> --skip-if-unchanged
```

이게 전부다!

> **팁:** `generate` 단계는 생성된 사이트 출력의 콘텐츠 해시(etag)를 자동으로
> 계산한다. `publish`에 `--skip-if-unchanged`를 넘기면 이 etag를 이전에 게시한
> 버전과 비교해 같으면 업로드를 건너뛴다. 그만큼 CI 파이프라인의 시간과 대역폭을
> 아낄 수 있다.

전체 명령 참조와 세부 사항, 옵션은 [`techdocs-cli`](./cli.md)를 참고한다.

## 단계

### 1. 워크플로 구성

TechDocs 워크플로는 문서 파일이 있는 리포지터리에 변경이 생기면 CI에서 실행되어야
한다. 범위를 좁혀 `docs/` 디렉터리 안의 파일이나 `mkdocs.yml`이 바뀔 때만
워크플로가 실행되도록 설정할 수도 있다.

### 2. 준비 단계

CI의 첫 단계는 문서 소스 리포지터리를 작업 디렉터리에 클론하는 것이다. 대부분의
CI 워크플로에서 거의 항상 첫 단계다.

GitHub Actions에서는 다음 단계를 추가할 수 있다.

[`- uses: actions@checkout@v3`](https://github.com/actions/checkout).

CircleCI에서는 특별한
[`checkout`](https://circleci.com/docs/2.0/configuration-reference/#checkout)
단계를 추가할 수 있다.

결국 하려는 일은 `git clone <https://path/to/docs-repository/>`이다.

### 3. 생성 단계

`techdocs-cli`를 실행하는 데 쓸 [`npx`](https://www.npmjs.com/package/npx)를
설치한다. 또는 `npm install -g @techdocs/cli`로 설치할 수 있다.

이 단계에서는
[`techdocs-cli generate`](./cli.md#generate-techdocs-site-from-a-documentation-project)
명령을 사용한다.

```sh
npx @techdocs/cli generate --no-docker --source-dir PATH_TO_REPO --output-dir ./site
```

`PATH_TO_REPO`는 위 준비 단계에서 리포지터리를 클론한 파일 경로여야 한다.

### 4. 게시 단계

클라우드 스토리지 프로바이더(AWS, Google Cloud, Azure)에 따라 필요한 인증 환경
변수를 설정한다.

- [Google Cloud 인증](https://cloud.google.com/storage/docs/authentication#libauth)
- [AWS 인증](https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/loading-node-credentials-environment.html)

그런 다음
[`techdocs-cli publish`](./cli.md#publish-generated-techdocs-sites) 명령을 실행한다.

```sh
npx @techdocs/cli publish --publisher-type <awsS3|googleGcs> --storage-name <bucket/container> --entity <namespace/kind/name> --directory ./site
```

이제 이 워크플로에서 빌드한 최신 TechDocs 사이트를 Backstage 앱의 TechDocs
플러그인이 제공할 수 있다.

## 예: GitHub Actions CI와 AWS S3

다음은 GitHub Actions CI와 AWS S3 스토리지를 쓰는 워크플로 예다. 다른 CI나
[TechDocs가 지원하는 다른 클라우드 스토리지 프로바이더](README.md#supported)를 써도
된다.

[소프트웨어 템플릿](../software-templates/index.md)에 다음과 같이
`.github/workflows/techdocs.yml` 파일을 추가한다.

```yaml
name: Publish TechDocs Site

on:
  push:
    branches: [main]
    # TechDocs 관련 파일이 바뀔 때만 실행되도록 설정할 수도 있다.
    # paths:
    #   - "docs/**"
    #   - "mkdocs.yml"

jobs:
  publish-techdocs-site:
    runs-on: ubuntu-latest

    # AWS S3에 파일을 게시하려면 CI 환경에 다음 시크릿이 필요하다.
    # 예: GitHub Organization 시크릿을 쓰면 기존 리포지터리와 새 리포지터리 모두에 설정할 수 있다.
    env:
      TECHDOCS_S3_BUCKET_NAME: ${{ secrets.TECHDOCS_S3_BUCKET_NAME }}
      AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}
      AWS_SECRET_ACCESS_KEY: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
      AWS_REGION: ${{ secrets.AWS_REGION }}
      ENTITY_NAMESPACE: 'default'
      ENTITY_KIND: 'Component'
      ENTITY_NAME: 'my-doc-entity'
      # 소프트웨어 템플릿에서는 스캐폴더가 {{cookiecutter.component_id | jsonify}}를
      # 올바른 엔티티 이름으로 바꾼다. 엔티티 catalog-info.yaml의 metadata.name과 같다.
      # ENTITY_NAME: '{{ cookiecutter.component_id | jsonify }}'

    steps:
      - name: Checkout code
        uses: actions/checkout@v3

      - uses: actions/setup-node@v3
      - uses: actions/setup-python@v4
        with:
          python-version: '3.9'

      # 문서에서 plantuml을 쓰지 않으면 아래 두 단계를 지워도 된다
      - name: setup java
        uses: actions/setup-java@v3
        with:
          distribution: 'zulu'
          java-version: '11'
      - name: download, validate, install plantuml and its dependencies
        run: |
          curl -o plantuml.jar -L http://sourceforge.net/projects/plantuml/files/plantuml.1.2021.4.jar/download
          echo "be498123d20eaea95a94b174d770ef94adfdca18  plantuml.jar" | sha1sum -c -
          mv plantuml.jar /opt/plantuml.jar
          mkdir -p "$HOME/.local/bin"
          echo $'#!/bin/sh\n\njava -jar '/opt/plantuml.jar' ${@}' >> "$HOME/.local/bin/plantuml"
          chmod +x "$HOME/.local/bin/plantuml"
          echo "$HOME/.local/bin" >> $GITHUB_PATH
          sudo apt-get install -y graphviz

      - name: Install techdocs-cli
        run: sudo npm install -g @techdocs/cli

      - name: Install mkdocs and mkdocs plugins
        run: python -m pip install mkdocs-techdocs-core==1.*

      - name: Generate docs site
        run: techdocs-cli generate --no-docker --verbose

      - name: Publish docs site
        run: techdocs-cli publish --publisher-type awsS3 --storage-name $TECHDOCS_S3_BUCKET_NAME --entity $ENTITY_NAMESPACE/$ENTITY_KIND/$ENTITY_NAME
```

새 리포지터리를 스캐폴딩하거나 문서 업데이트를 커밋하면 GitHub Action 워크플로가
TechDocs 사이트를 게시하고, Backstage 앱에서 이를 볼 수 있다.
