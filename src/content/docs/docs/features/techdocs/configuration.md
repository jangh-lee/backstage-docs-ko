---
title: TechDocs 설정 옵션
description: app-config.yaml로 TechDocs를 설정하는 방법을 다루는 참조 문서
---

Backstage 앱의 `app-config.yaml`에서 여러 옵션으로 TechDocs를 설정할 수 있다. 이 페이지는 TechDocs에서 쓸 수 있는 모든 설정 옵션의 참조다.

## 제너레이터 설정

`techdocs.generator`는 문서 사이트를 생성하는 방식을 설정한다. 따로 언급하지 않는 한 이 설정은 모든 [문서 엔진](./engines.md)에 적용된다.

### 기본 엔진

`techdocs.generator.defaultEngine`

(선택) `backstage.io/techdocs-engine` 어노테이션이 없는 엔티티에 쓰는 [문서 엔진](./engines.md)이다. `mkdocs`(내장)나 `zensical`([Zensical 모듈](./engines-zensical.md) 제공)처럼 제너레이터가 등록된 엔진이어야 한다. 기본값은 `mkdocs`다.

**예:**

```yaml
techdocs:
  generator:
    defaultEngine: 'zensical'
```

### 실행 위치

`techdocs.generator.runIn`

**옵션:** `'docker'` 또는 `'local'`

제너레이터를 실행하는 방식을 정한다. techdocs-container Docker 이미지를 띄울지, mkdocs를 로컬에서 실행할지(모든 의존성이 갖춰져 있다고 가정) 결정한다.

자체 Docker 설정으로 Backstage를 실행하면서 Docker in Docker 상황을 피하고 싶다면 이 값을 `'local'`로 바꾼다. [자세히 보기](https://backstage.io/docs/features/techdocs/getting-started/#disabling-docker-in-docker-situation-optional).

**예:**

```yaml
techdocs:
  generator:
    runIn: 'docker'
```

### Docker 이미지

`techdocs.generator.dockerImage`

(선택) 문서를 생성할 때 쓰는 Docker 이미지를 지정한다. 기본 techdocs-container(spotify/techdocs)에 포함되지 않은 MkDocs 플러그인이나 다른 패키지를 쓰고 싶을 때 유용하다.

**참고:** 이 설정은 `techdocs.generator.runIn`이 `'docker'`일 때만, 그리고 MkDocs 엔진에만 쓰인다. Zensical 빌드는 `techdocs.generator.zensical.dockerImage`를 쓴다. [Zensical 엔진](./engines-zensical.md#docker-image)을 참고한다.

**예:**

```yaml
techdocs:
  generator:
    runIn: 'docker'
    dockerImage: 'spotify/techdocs'
```

### 이미지 풀

`techdocs.generator.pullImage`

(선택) 기본으로 최신 Docker 이미지를 받아 오는 동작을 끈다. 사용자 정의 `techdocs.generator.dockerImage`를 쓰면서 별도의 Docker 로그인이 필요할 때 유용하다. 예를 들어 Docker 이미지를 받으려면 AWS ECR에 로그인해야 하는 경우다.

**참고:** 이 옵션을 끄면 TechDocs 제너레이터를 실행하기 전에 다른 방법으로 Docker 이미지를 받아 두어야 한다.

**예:**

```yaml
techdocs:
  generator:
    runIn: 'docker'
    dockerImage: 'custom-registry/techdocs'
    pullImage: false
```

### 풀 옵션

`techdocs.generator.pullOptions`

(선택) Docker 이미지를 받을 때 인증 옵션을 넘긴다. `techdocs.generator.dockerImage`가 설정되어 있고 `techdocs.generator.pullImage`가 `true`(또는 설정하지 않아 기본 풀 동작을 쓰는 경우)이며 이미지가 비공개 레지스트리에 있을 때 유용하다.

`authconfig`를 설정해 레지스트리 자격 증명을 제공할 수 있다. 지원하는 필드와 더 많은 예는 [비공개 리포지터리에서 받는 방법을 다룬 Dockerode 문서](https://github.com/apocas/dockerode?tab=readme-ov-file#pull-from-private-repos)를 참고한다.

**예:**

```yaml
techdocs:
  generator:
    runIn: 'docker'
    dockerImage: 'custom-registry/techdocs'
    pullImage: true
    pullOptions:
      authconfig:
        username: ${REGISTRY_USERNAME}
        password: ${REGISTRY_PASSWORD}
        serveraddress: 'https://index.docker.io/v1'
```

### MkDocs 설정

`techdocs.generator.mkdocs` 아래 설정은 MkDocs 엔진을 설정한다. `legacyCopyReadmeMdToIndexMd`와 `dangerouslyAllow*` 설정은 Zensical 빌드에도 적용된다. [Zensical 엔진](./engines-zensical.md#other-settings)을 참고한다.

#### TechDocs Core 플러그인 생략

`techdocs.generator.mkdocs.omitTechdocsCorePlugin`

(선택) mkdocs.yaml 파일에 techdocs-core 플러그인을 자동으로 추가하는 동작을 끈다. 기본값은 `false`이며, 이때 techdocs-core 플러그인은 항상 mkdocs 파일에 추가된다.

**예:**

```yaml
techdocs:
  generator:
    mkdocs:
      omitTechdocsCorePlugin: false
```

#### 레거시 README를 index로 복사

`techdocs.generator.mkdocs.legacyCopyReadmeMdToIndexMd`

(선택이며 권장하지 않음) 기본 `<docs-dir>/index.md`가 없을 때 `<docs-dir>/README.md`나 `README.md`로 대체해 index.md가 존재하도록 TechDocs 제너레이터를 설정한다.

**참고:** 이 경우 <https://www.mkdocs.org/user-guide/configuration/#edit_uri> 동작이 깨진다.

**예:**

```yaml
techdocs:
  generator:
    mkdocs:
      legacyCopyReadmeMdToIndexMd: false
```

#### 외부 폰트 끄기

`techdocs.generator.mkdocs.disableExternalFonts`

(선택) 제너레이터가 인터넷에 접근할 수 없을 때(예: 에어갭 또는 제한된 네트워크) 사용한다. 그렇지 않으면 MkDocs Material이 생성 중에 Google에서 Roboto 폰트를 내려받으려고 한다.

`true`이면 TechDocs가 생성 중에 각 `mkdocs.yml`을 패치한다. `theme` 섹션이 없으면 `name: material`과 `font: false`를 추가하고, `theme`은 있지만 `font`가 없으면 `font: false`를 설정한다. 파일에 이미 `font`가 설정되어 있으면 그 값을 그대로 둔다.

**예:**

```yaml
techdocs:
  generator:
    mkdocs:
      disableExternalFonts: true
```

또는 `mkdocs.yml`을 직접 설정한다.

```yaml
theme:
  name: material
  font: false
```

**참고:** `mkdocs.yml`에서 `theme.font`를 쓰려면 `theme.name: material`이 필요하다. 파일에 이미 `font`가 설정되어 있으면 app-config 패치가 이를 덮어쓰지 않는다. `font`가 설정되지 않았을 때만 `font: false`를 추가한다.

#### 기본 플러그인

`techdocs.generator.mkdocs.defaultPlugins`

(선택) 모든 mkdocs.yaml 파일에 자동으로 추가할 기본 플러그인을 설정한다. 예를 들어 스타일링 플러그인을 한 번에 모두 추가할 수 있어 사용이 간단해진다.

지정한 플러그인이 로컬이나 Docker 이미지에 설치되어 있는지 확인한다. 기본적으로는 techdocs-core 플러그인만 추가된다(`omitTechdocsCorePlugin: true`인 경우 제외).

**예:**

```yaml
techdocs:
  generator:
    mkdocs:
      defaultPlugins: ['techdocs-core']
```

#### 추가 키 허용(위험)

`techdocs.generator.mkdocs.dangerouslyAllowAdditionalKeys`

(선택) 기본적으로 TechDocs는 지원하는 최상위 키의 내장 허용 목록으로 `mkdocs.yml`을 검증한다. 이 옵션은 일부 MkDocs 플러그인에 필요한 `hooks` 키처럼 나열한 추가 키를 실패시키거나 제거하지 않고 명시적으로 허용한다. 허용한 키는 검증 없이 그대로 전달되므로 신중하게 사용한다.

**예:**

```yaml
techdocs:
  generator:
    mkdocs:
      dangerouslyAllowAdditionalKeys: ['hooks']
```

CLI는 현재 이 옵션을 설정 파일에서 읽지 않으므로, `techdocs-cli generate`를 직접 실행할 때는 `--dangerouslyAllowAdditionalKeys` CLI 플래그로 같은 동작을 쓸 수 있다.

#### 초안 페이지

TechDocs는 `mkdocs.yml`의 MkDocs `draft_docs` 설정을 유지하므로 별도 설정 없이 페이지를 초안으로 표시할 수 있다. 이 설정은 `docs/` 폴더 기준의 `.gitignore` 형식 패턴을 받는다. 일치하는 페이지는 게시된 사이트에서 빠지지만, `techdocs-cli serve`나 `mkdocs serve` 등으로 문서를 로컬에서 미리 볼 때는 여전히 보인다. MkDocs 1.6 이상이 필요하다.

**예:**

```yaml
draft_docs: |
  drafts/
  _unpublished.md
  *.draft.md
```

<a id="permitted-mkdocs-plugins"></a>

#### 허용되는 MkDocs 플러그인

TechDocs는 문서를 생성할 때 `mkdocs.yml`의 MkDocs 플러그인 선언을 검증한다. 기본적으로 `techdocs-core`, `search`, `material/search`, `redirects`, `group`, `material/group`을 허용한다. 다른 플러그인은 빌드 전에 제거되고 경고가 기록된다.

문서에 다른 플러그인이 필요하면 `dangerouslyAllowAdditionalPlugins`로 허용 목록을 넓힐 수 있다. 문서 작성자가 넣을 수 있는 모든 설정 옵션까지 포함해 사용 환경에 맞게 검토를 마친 플러그인만 허용한다. MkDocs 플러그인은 문서 생성 과정에서 실행되며, 예를 들어 외부로 요청을 보내거나 코드를 실행할 수 있다.

**예:**

```yaml
techdocs:
  generator:
    mkdocs:
      dangerouslyAllowAdditionalPlugins:
        - my-custom-plugin
        - another-plugin
```

`defaultPlugins`에 나열한 플러그인도 자동으로 허용되며 신뢰 측면에서 같은 점을 고려해야 한다. TechDocs CLI를 쓸 때는 `--defaultPlugin`으로 플러그인을 추가하는 동시에 허용한다.

#### 허용되는 마크다운 확장

TechDocs는 문서를 생성할 때 `mkdocs.yml`의 `markdown_extensions` 항목도 검증한다. 기본적으로 `markdown` 패키지에 내장된 확장(`admonition` 같은 짧은 이름이나 `markdown.extensions.admonition` 같은 전체 모듈 경로로 쓸 수 있다), `pymdownx.*` 계열 확장, 공식 TechDocs 빌드 이미지에 포함된 렌더링 확장을 허용한다. 다른 확장은 빌드 전에 제거되고 경고가 기록된다.

문서에 사용자 정의 빌드 이미지의 확장처럼 다른 확장이 필요하면 `dangerouslyAllowAdditionalExtensions`로 허용 목록을 넓힐 수 있다. 문서 작성자가 넣을 수 있는 모든 설정 옵션까지 포함해 사용 환경에 맞게 검토를 마친 확장만 허용한다. 일부 마크다운 확장은 문서 생성 과정에서 파일을 불러오거나 코드를 실행한다.

**예:**

```yaml
techdocs:
  generator:
    mkdocs:
      dangerouslyAllowAdditionalExtensions:
        - markdown_inline_mermaid
```

CLI는 현재 이 옵션을 설정 파일에서 읽지 않으므로, `techdocs-cli generate`를 직접 실행할 때는 `--dangerouslyAllowAdditionalExtensions` CLI 플래그로 같은 동작을 쓸 수 있다.

## 빌더 설정

`techdocs.builder`

**옵션:** `'local'` 또는 `'external'`

기본 빌드 전략을 쓸 때는 다음과 같다.

- 빌더가 `'local'`이면 TechDocs 페이지를 열 때 techdocs-backend가 문서를 생성하고 스토리지에 게시한 뒤 생성된 문서를 보여 준다. TechDocs 아키텍처의 **"기본(Basic)"** 구성이다.
- 빌더가 `'external'`(또는 `'local'`이 아닌 값)이면 techdocs-backend는 문서를 가져오기만 하고 생성과 게시는 하지 않는다. 이때는 외부 프로세스(예: 리포지터리의 CI/CD 파이프라인)가 문서를 빌드한다고 가정한다. 아키텍처의 **"권장(Recommended)"** 구성이다.

**참고:** 사용자 정의 빌드 전략은 이 동작을 바꿀 수 있다.

["기본" 구성과 "권장" 구성 자세히 보기](https://backstage.io/docs/features/techdocs/architecture)  
[빌드 전략 자세히 보기](https://backstage.io/docs/features/techdocs/concepts#techdocs-build-strategy)

**예:**

```yaml
techdocs:
  builder: 'local'
```

## 퍼블리셔 설정

`techdocs.publisher`

생성된 문서를 로컬 파일 시스템에 저장할지, Google Cloud Storage나 AWS S3 같은 외부 스토리지 프로바이더를 쓸지 스토리지 옵션을 설정한다.

### 퍼블리셔 유형

`techdocs.publisher.type`

생성된 문서 파일을 저장할 위치를 정한다.

**옵션:**

- `'local'` - techdocs-backend가 루트에 'static' 디렉터리를 만들어 생성된 문서 파일을 저장한다
- `'googleGcs'` - techdocs-backend가 Google Cloud Storage 버킷을 사용한다
- `'awsS3'` - techdocs-backend가 Amazon Web Service(AWS) S3 버킷을 사용한다
- `'azureBlobStorage'` - techdocs-backend가 Azure Blob Storage를 사용한다

**예:**

```yaml
techdocs:
  publisher:
    type: 'local'
```

### 로컬 스토리지

`techdocs.publisher.local`

로컬 스토리지 옵션을 설정한다.

`techdocs.publisher.type`이 `'local'`일 때 선택 사항이다.

#### 게시 디렉터리

`techdocs.publisher.local.publishDirectory`

(선택) 생성된 문서를 저장할 위치를 지정한다.

**예:**

```yaml
techdocs:
  publisher:
    type: 'local'
    local:
      publishDirectory: '/path/to/local/directory'
```

### Google Cloud Storage

`techdocs.publisher.googleGcs`

Google Cloud Storage 옵션을 설정한다.

`techdocs.publisher.type`이 `'googleGcs'`이면 필수다. 그 밖의 경우에는 생략한다.

#### 버킷 이름

`techdocs.publisher.googleGcs.bucketName`

(필수) Cloud Storage 버킷 이름

**예:**

```yaml
techdocs:
  publisher:
    type: 'googleGcs'
    googleGcs:
      bucketName: 'techdocs-storage'
```

#### 버킷 루트 경로

`techdocs.publisher.googleGcs.bucketRootPath`

(선택) 스토리지 버킷에서 파일을 저장할 위치다. 설정하지 않으면 스토리지 버킷의 루트가 기본 위치가 된다.

**예:**

```yaml
techdocs:
  publisher:
    type: 'googleGcs'
    googleGcs:
      bucketName: 'techdocs-storage'
      bucketRootPath: '/docs'
```

#### 자격 증명

`techdocs.publisher.googleGcs.credentials`

(선택) 스토리지 버킷에 쓰는 데 필요한 API 키다.
없으면 `GOOGLE_APPLICATION_CREDENTIALS` 환경 변수를 사용한다. <https://cloud.google.com/docs/authentication/production>

**예:**

```yaml
techdocs:
  publisher:
    type: 'googleGcs'
    googleGcs:
      bucketName: 'techdocs-storage'
      credentials:
        $file: '/path/to/google_application_credentials.json'
```

### AWS S3

`techdocs.publisher.awsS3`

AWS S3 옵션을 설정한다.

`techdocs.publisher.type`이 `'awsS3'`이면 필수다. 그 밖의 경우에는 생략한다.

#### 버킷 이름

`techdocs.publisher.awsS3.bucketName`

(필수) AWS S3 버킷 이름

**예:**

```yaml
techdocs:
  publisher:
    type: 'awsS3'
    awsS3:
      bucketName: 'techdocs-storage'
```

#### 버킷 루트 경로

`techdocs.publisher.awsS3.bucketRootPath`

(선택) 스토리지 버킷에서 파일을 저장할 위치다. 설정하지 않으면 스토리지 버킷의 루트가 기본 위치가 된다.

**예:**

```yaml
techdocs:
  publisher:
    type: 'awsS3'
    awsS3:
      bucketName: 'techdocs-storage'
      bucketRootPath: '/documentation'
```

#### 계정 ID

`techdocs.publisher.awsS3.accountId`

스토리지 버킷이 있는 AWS 계정 ID다. 이 계정 ID의 자격 증명은 앱 설정의 `aws` 섹션에 설정해야 한다. `aws` 섹션에 자격 증명을 설정하는 방법은 [integration-aws-node 패키지](https://www.npmjs.com/package/@backstage/integration-aws-node)를 참고한다.

계정 ID와 자격 증명이 모두 설정되지 않으면 환경 변수나 AWS 설정 파일로 인증한다.

<https://www.npmjs.com/package/@aws-sdk/credential-provider-node>
<https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/setting-credentials-node.html>

**예:**

```yaml
techdocs:
  publisher:
    type: 'awsS3'
    awsS3:
      bucketName: 'techdocs-storage'
      accountId: ${TECHDOCS_AWSS3_ACCOUNT_ID}
```

#### 자격 증명

`techdocs.publisher.awsS3.credentials`

(선택) 스토리지 버킷에 쓸 때 사용할 AWS 자격 증명이다. 이 설정 섹션은 이제 <strong>사용 중단(deprecated)</strong>되었다. 이제는 계정 ID를 설정하고 자격 증명을 앱 설정의 `aws` 섹션에 두는 방식을 권장한다.

자격 증명과 계정 ID가 모두 설정되지 않으면 환경 변수나 AWS 설정 파일로 인증한다.

<https://www.npmjs.com/package/@aws-sdk/credential-provider-node>
<https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/setting-credentials-node.html>

**예:**

```yaml
techdocs:
  publisher:
    type: 'awsS3'
    awsS3:
      bucketName: 'techdocs-storage'
      credentials:
        accessKeyId: ${TECHDOCS_AWSS3_ACCESS_KEY_ID_CREDENTIAL}
        secretAccessKey: ${TECHDOCS_AWSS3_SECRET_ACCESS_KEY_CREDENTIAL}
```

#### 리전

`techdocs.publisher.awsS3.region`

(선택) 버킷의 AWS 리전이다.
설정하지 않으면 `AWS_REGION` 환경 변수나 AWS 설정 파일을 사용한다.

<https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/setting-region.html>

**예:**

```yaml
techdocs:
  publisher:
    type: 'awsS3'
    awsS3:
      bucketName: 'techdocs-storage'
      region: ${AWS_REGION}
```

#### 엔드포인트

`techdocs.publisher.awsS3.endpoint`

(선택) 요청을 보낼 엔드포인트 URI다.
설정하지 않으면 설정된 리전으로 기본 엔드포인트를 만든다.

<https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/clients/client-s3/interfaces/s3clientconfig.html#endpoint>

**예:**

```yaml
techdocs:
  publisher:
    type: 'awsS3'
    awsS3:
      bucketName: 'techdocs-storage'
      endpoint: ${AWS_ENDPOINT}
```

#### HTTPS 프록시

`techdocs.publisher.awsS3.httpsProxy`

(선택) S3 요청에 쓸 HTTPS 프록시다. 기본값은 프록시를 쓰지 않는 것이다. 이 옵션을 쓰면 프록시 뒤에서 문서를 게시하고 읽을 수 있다.

**예:**

```yaml
techdocs:
  publisher:
    type: 'awsS3'
    awsS3:
      bucketName: 'techdocs-storage'
      httpsProxy: ${HTTPS_PROXY}
```

#### S3 경로 스타일 강제

`techdocs.publisher.awsS3.s3ForcePathStyle`

(선택) S3와 통신할 때 경로 스타일 URL을 쓸지 정한다. 기본값은 `false`다. 이 옵션을 쓰면 LocalStack, Minio, Wasabi 같은 프로바이더(그 밖의 프로바이더도 가능)로 기술 문서를 호스팅할 수 있다.

**예:**

```yaml
techdocs:
  publisher:
    type: 'awsS3'
    awsS3:
      bucketName: 'techdocs-storage'
      s3ForcePathStyle: true
```

#### 서버 측 암호화

`techdocs.publisher.awsS3.sse`

(선택) AWS 서버 측 암호화다. 기본값은 undefined다. 설정하지 않으면 암호화된 버킷에 게시할 수 없다.

<https://docs.aws.amazon.com/AmazonS3/latest/userguide/specifying-s3-encryption.html>

**옵션:** `'aws:kms'` 또는 `'AES256'`

**예:**

```yaml
techdocs:
  publisher:
    type: 'awsS3'
    awsS3:
      bucketName: 'techdocs-storage'
      sse: 'aws:kms'
```

### Azure Blob Storage

`techdocs.publisher.azureBlobStorage`

`techdocs.publisher.type`이 `'azureBlobStorage'`이면 필수다. 그 밖의 경우에는 생략한다.

#### 컨테이너 이름

`techdocs.publisher.azureBlobStorage.containerName`

(필수) Azure Blob Storage 컨테이너 이름

**예:**

```yaml
techdocs:
  publisher:
    type: 'azureBlobStorage'
    azureBlobStorage:
      containerName: 'techdocs-storage'
```

#### 커넥션 문자열

`techdocs.publisher.azureBlobStorage.connectionString`

(선택) Azure Blob Storage 커넥션 문자열이다. azurite로 로컬 테스트를 할 때 유용하다. 기본값은 undefined다. 값을 주면 우선순위가 더 높아져 `techdocs.publisher.azureBlobStorage.credentials`는 쓰이지 않는다.

**예:**

```yaml
techdocs:
  publisher:
    type: 'azureBlobStorage'
    azureBlobStorage:
      containerName: 'techdocs-storage'
      connectionString: 'DefaultEndpointsProtocol=https;AccountName=...'
```

#### 자격 증명

`techdocs.publisher.azureBlobStorage.credentials`

(필수) 스토리지 Blob 컨테이너에 쓸 계정 이름이다.

<https://docs.microsoft.com/en-us/rest/api/storageservices/authorize-with-shared-key>

(선택) 스토리지 컨테이너에 쓰려면 계정 키가 필요하다. 없으면 `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET` 환경 변수를 사용한다.

<https://docs.microsoft.com/en-us/azure/storage/common/storage-auth?toc=/azure/storage/blobs/toc.json>

**예:**

```yaml
techdocs:
  publisher:
    type: 'azureBlobStorage'
    azureBlobStorage:
      containerName: 'techdocs-storage'
      credentials:
        accountName: ${TECHDOCS_AZURE_BLOB_STORAGE_ACCOUNT_NAME}
        accountKey: ${TECHDOCS_AZURE_BLOB_STORAGE_ACCOUNT_KEY}
```

## 레거시 대소문자 구분 트리플릿 경로

`techdocs.legacyUseCaseSensitiveTripletPaths`

(선택이며 권장하지 않음) TechDocs [0.x.y] 버전 이전에는 대소문자를 구분하는 엔티티 트리플릿 경로(예: namespace/Kind/name)로만 문서 사이트에 접근할 수 있었다. 이전 버전의 TechDocs에서 업그레이드하는데 외부 스토리지의 파일을 필요한 만큼 마이그레이션할 수 없다면, 이 값을 `true`로 설정해 대소문자를 구분하는 기존 엔티티 트리플릿 동작으로 잠시 되돌릴 수 있다.

**예:**

```yaml
techdocs:
  legacyUseCaseSensitiveTripletPaths: false
```

## 캐시 설정

`techdocs.cache`

(선택) `techdocs.cache`는 위에서 외부 `techdocs.publisher.type`을 설정했을 때만 권장한다. 또한 `backend.cache`가 유효한 캐시 저장소로 설정되어 있어야 한다. TechDocs 에셋 캐싱을 켜려면 `techdocs.cache.ttl`을 설정한다.

### TTL

`techdocs.cache.ttl`

정적으로 빌드된 에셋을 캐시에 유지할 시간(밀리초)이다. 캐시 무효화는 프론트엔드가 캐시된 메타데이터와 원본 스토리지의 빌드 시간을 비교해 자동으로 처리하므로 TTL을 길게(예: 1개월/1년) 잡을 수 있다.

**예:**

```yaml
techdocs:
  cache:
    ttl: 3600000
```

### 읽기 타임아웃

`techdocs.cache.readTimeout`

(선택) TechDocs 백엔드가 캐시 서비스의 응답을 기다리는 시간(밀리초)이다. 이 시간이 지나면 캐시된 오브젝트를 찾지 못한 것처럼 처리하고 계속 진행한다(예: 캐시 서비스를 사용할 수 없을 때). 기본값은 1000이다.

**예:**

```yaml
techdocs:
  cache:
    ttl: 3600000
    readTimeout: 500
```
