---
title: TechDocs CLI
description: TechDocs CLI - Backstage에서 TechDocs 사이트를 관리하는 유틸리티 명령줄 인터페이스.
---

[Backstage](https://github.com/backstage/backstage)에서 TechDocs 사이트를 관리하는
유틸리티 명령줄 인터페이스다.

<https://backstage.io/docs/features/techdocs/>

## 기능

- Backstage 앱에서 TechDocs 사이트를 로컬로 개발하고 미리 볼 수 있다.
- CI/CD 워크플로에서 문서 사이트를 생성하고 게시할 수 있다.
- TechDocs에 포함된 모든 [문서 엔진](./engines.md)을 지원한다.
  MkDocs(기본값)와 Zensical이다.

```bash
techdocs-cli --help
Usage: techdocs-cli [options] [command]

Options:
  -V, --version             output the version number
  -h, --help                display help for command

Commands:
  generate|build [options]  Generate a TechDocs documentation site with the
                            selected engine (MkDocs by default).
  migrate [options]         Migrate objects with case-sensitive entity triplets
                            to lower-case versions.
  publish [options]         Publish generated TechDocs site to an external
                            storage AWS S3, Google GCS, etc.
  serve:raw [options]       Serve a documentation project locally using the
                            configured engine.
  serve:mkdocs [options]    [Deprecated: use serve:raw] Serve a documentation
                            project locally.
  serve [options]           Serve a documentation project locally in a Backstage
                            app-like environment
  help [command]            display help for command
```

## 설치

[`npx`](https://github.com/npm/npx)를 쓰면 언제든 최신 버전의 `techdocs-cli`를
실행할 수 있다.

```bash
npx @techdocs/cli [command]
```

또는 [npm](https://www.npmjs.com/package/@techdocs/cli)으로 설치할 수 있다.

```bash
npm install -g @techdocs/cli
techdocs-cli [command]
```

## 사용법

### Backstage와 비슷한 환경에서 TechDocs 사이트를 로컬로 미리 보기

```bash
techdocs-cli serve
```

![techdocs-cli serve 명령의 미리 보기 화면](../../assets/features/techdocs/techdocs-cli-serve-preview.png)

기본적으로 모든 의존성이 설치되도록 Docker와
[techdocs-container](https://github.com/backstage/techdocs-container)를 사용한다.
`--no-docker` 플래그로 Docker를 끌 수 있다.

`serve` 명령은 Docker 이미지를 받아 오지 않고 로컬에 있는 이미지를 계속 사용한다.
문서 파일 변경이 더 이상 감지되지 않는 등 serve가 제대로 동작하지 않으면
`docker pull spotify/techdocs`로 이미지를 업데이트한다.

이 명령은 로컬 서버 두 개를 띄운다. 하나는 포트 8000의 문서 엔진 미리 보기
서버(`--engine-port`로 바꿀 수 있다)이고, 다른 하나는 포트 3000의 Backstage 앱
서버다. Backstage 앱에는 사용자 정의 TechDocs API 구현이 들어 있다. 이 구현은 엔진의
미리 보기 서버를 프록시로 삼아 생성된 문서 파일과 에셋을 가져온다.

엔진은 `--engine`을 넘기면 그 값을 쓰고, 그렇지 않으면 현재 디렉터리에 있는
`catalog-info.yaml`의 `backstage.io/techdocs-engine` 어노테이션을, 그것도 없으면
`mkdocs`를 쓴다. 기본 Docker 이미지는 엔진에 따라 다르다. MkDocs는
`spotify/techdocs`, Zensical은 `ghcr.io/backstage/techdocs-zensical`이다. Docker
없이 Zensical을 실행하는 방법은 [Zensical 엔진](./engines-zensical.md)을 참고한다.

Backstage 인스턴스는 제공되는 미리 보기 앱과 모양이나 동작이 다를 수 있다. 다른
앱으로 문서를 미리 보려면 `--preview-app-bundle-path`에 대신 쓸 앱 번들 경로를
지정한다. 보통 `dist`나 `build` 디렉터리다.

참고: 사용자 정의 Docker 이미지를 쓸 때는 진입점이 엔진 명령
(`ENTRYPOINT ["mkdocs"]` 또는 `ENTRYPOINT ["zensical"]`)인지 확인하거나
`--docker-entrypoint`로 덮어쓴다.

명령 참조:

```bash
Usage: techdocs-cli serve [options]

Serve a documentation project locally in a Backstage app-like environment

Options:
  -i, --docker-image <DOCKER_IMAGE>           Docker image to use. Defaults to the selected engine's image.
  --docker-entrypoint <DOCKER_ENTRYPOINT>     Override the image entrypoint
  --docker-option <DOCKER_OPTION...>          Extra options to pass to the docker run command, e.g. "--add-host=internal.host:192.168.11.12" (can be added multiple times).
  --no-docker                                 Do not use Docker, run the engine in the current user environment.
  --site-name                                 Name for site when using the default config
  --engine-port <PORT>                        Port for the documentation engine server (MkDocs, Zensical, etc.) to listen on. Defaults to 8000. The Backstage preview app is served on --preview-app-port.
  --mkdocs-port <PORT>                        [Deprecated: use --engine-port] Port for MkDocs server to use
  -v, --verbose                               Enable verbose output. (default: false)
  --preview-app-bundle-path <PATH_TO_BUNDLE>  Preview documentation using another web app
  --preview-app-port <PORT>                   Port for the preview app to be served on (default: "3000")
  -c, --config-file-name <FILENAME>           Config file name for the documentation engine (e.g. mkdocs.yml). Overrides automatic detection.
  --mkdocs-config-file-name <FILENAME>        [Deprecated: use --config-file-name] Mkdocs config file name
  --parameter-clean                           Pass "--clean" to the documentation engine server. Clears the build cache before serving. (default: false)
  --mkdocs-parameter-clean                    [Deprecated: use --parameter-clean] Pass "--clean" parameter to mkdocs server (default: false)
  --parameter-dirtyreload                     Pass "--dirtyreload" to the documentation engine server. Only rebuilds changed files on reload (MkDocs only; ignored by other engines). (default: false)
  --mkdocs-parameter-dirtyreload              [Deprecated: use --parameter-dirtyreload] Pass "--dirtyreload" parameter to mkdocs server (default: false)
  --parameter-strict                          Pass "--strict" to the documentation engine server. Treats warnings as errors during build. (default: false)
  --mkdocs-parameter-strict                   [Deprecated: use --parameter-strict] Pass "--strict" parameter to mkdocs server (default: false)
  --engine <ENGINE>                           Documentation engine to use. Overrides the backstage.io/techdocs-engine annotation in catalog-info.yaml; defaults to mkdocs.
  -h, --help                                  display help for command
```

`--mkdocs-*` 옵션은 사용 중단(deprecated)되었다. [사용 중단된 옵션](#deprecated-options)을 참고한다.

### 엔진 자체 미리 보기 서버로 serve하기

```bash
techdocs-cli serve:raw
```

Backstage 미리 보기 앱 없이 엔진 자체의 `serve` 명령(예: `mkdocs serve`)을
실행한다. 엔진은 `serve`와 같은 방식으로 고른다. `serve:mkdocs`는 이 명령의
사용 중단된 별칭이다.

명령 참조:

```bash
Usage: techdocs-cli serve:raw [options]

Serve a documentation project locally using the configured engine.

Options:
  -i, --docker-image <DOCKER_IMAGE>        Docker image to use. Defaults to the selected engine's image.
  --docker-entrypoint <DOCKER_ENTRYPOINT>  Override the image entrypoint
  --docker-option <DOCKER_OPTION...>       Extra options to pass to the docker run command, e.g. "--add-host=internal.host:192.168.11.12" (can be added multiple times).
  --no-docker                              Do not use Docker, run the engine serve command in the current user environment.
  --site-name                              Name for site when using the default config
  -p, --port <PORT>                        Port to serve documentation locally (default: "8000")
  -v, --verbose                            Enable verbose output. (default: false)
  --engine <ENGINE>                        Documentation engine to use. Overrides the backstage.io/techdocs-engine annotation in catalog-info.yaml; defaults to mkdocs.
  -h, --help                               display help for command
```

<a id="generate-techdocs-site-from-a-documentation-project"></a>

### 문서 프로젝트에서 TechDocs 사이트 생성하기

```bash
techdocs-cli generate
```

별칭: `techdocs-cli build`

generate 명령은 일관성을 위해 Backstage의
[`@backstage/plugin-techdocs-node`](https://github.com/backstage/backstage/tree/master/plugins/techdocs-node)
패키지를 사용한다. `app-config.yaml`에서 `techdocs.builder`를 `'local'`로
설정하면 Backstage 앱도 TechDocs 사이트를 생성하고 게시할 수 있다.
[설정 참조](https://backstage.io/docs/features/techdocs/configuration)를
참고한다.

이 명령은 기본적으로 모든 의존성이 설치되도록 Docker와
[techdocs-container](https://github.com/backstage/techdocs-container)를 사용한다.
`--no-docker` 플래그로 끌 수 있다.

엔진은 `serve`와 같은 방식으로 고른다. `--engine`, 그다음
`catalog-info.yaml`의 `backstage.io/techdocs-engine` 어노테이션, 그다음
`mkdocs` 순이다. 고른 엔진은 `techdocs_metadata.json`에 기록되며, `--engine`이
어노테이션보다 우선한다.

명령 참조:

```bash
techdocs-cli generate --help
Usage: techdocs-cli generate|build [options]

Generate a TechDocs documentation site with the selected engine (MkDocs by
default).

Options:
  --source-dir <PATH>                                               Source directory containing mkdocs.yml and docs/ directory. (default: ".")
  --output-dir <PATH>                                               Output directory containing generated TechDocs site. (default: "./site/")
  --docker-image <DOCKER_IMAGE>                                     Docker image to use. Defaults to the selected engine's image.
  --no-pull                                                         Do not pull the latest docker image
  --no-docker                                                       Do not use Docker, run the engine and its plugins in the current user environment.
  --techdocs-ref <HOST_TYPE:URL>                                    The repository hosting documentation source files e.g. url:https://ghe.mycompany.net.com/org/repo.
  This value is same as the backstage.io/techdocs-ref annotation of the corresponding Backstage entity.
  It is completely fine to skip this as it is only being used to set repo_url in mkdocs.yml if not found.

  --etag <ETAG>                                                     A unique identifier for the prepared tree e.g. commit SHA. If provided it will be stored in techdocs_metadata.json. If omitted, a sha256 content hash of the generated site output is computed automatically.
  --site-name                                                       Name for site when using the default config
  -v, --verbose                                                     Enable verbose output. (default: false)
  --omitTechdocsCoreMkdocsPlugin                                    Don't patch MkDocs file automatically with techdocs-core plugin. (default: false)
  --legacyCopyReadmeMdToIndexMd                                     Attempt to ensure an index.md exists falling back to using <docs-dir>/README.md or README.md in case a default <docs-dir>/index.md is not provided. (default: false)
  --disableExternalFonts                                            Disable external font downloads by default by setting theme.font: false in mkdocs.yml when not already configured. Useful for air-gapped environments where Google fonts cannot be accessed. (default: false)
  --defaultPlugin [defaultPlugins...]                               Plugins which should be added automatically to the mkdocs.yaml file (default: [])
  --dangerouslyAllowAdditionalKeys [additionalKeys...]              Top-level mkdocs.yml keys to allow beyond the built-in supported set, without failing or stripping them. Same as the techdocs.generator.mkdocs.dangerouslyAllowAdditionalKeys backend config option, which techdocs-cli generate does not currently read from a config file. (default: [])
  --dangerouslyAllowAdditionalExtensions [additionalExtensions...]  Markdown extensions to allow in mkdocs.yml beyond the built-in permitted set, without stripping them. Same as the techdocs.generator.mkdocs.dangerouslyAllowAdditionalExtensions backend config option, which techdocs-cli generate does not currently read from a config file. (default: [])
  --runAsDefaultUser                                                Bypass setting the container user as the same user and group id as host for Linux and MacOS (default: false)
  --engine <ENGINE>                                                 Documentation engine to use. Overrides the backstage.io/techdocs-engine annotation in catalog-info.yaml; defaults to mkdocs.
  -h, --help                                                        display help for command
```

<a id="deprecated-options"></a>

### 사용 중단된 옵션

아래 옵션은 지금도 동작하지만 경고를 출력한다. 기존 옵션과 새 옵션을 함께
주면 새 옵션이 쓰이고, 경고에 기존 옵션이 무시되었다고 나온다.

| 사용 중단                              | 대신 사용                 |
| -------------------------------------- | ------------------------- |
| `serve:mkdocs`                         | `serve:raw`               |
| `serve --mkdocs-port`                  | `--engine-port`           |
| `serve --mkdocs-config-file-name`      | `--config-file-name`      |
| `serve --mkdocs-parameter-clean`       | `--parameter-clean`       |
| `serve --mkdocs-parameter-dirtyreload` | `--parameter-dirtyreload` |
| `serve --mkdocs-parameter-strict`      | `--parameter-strict`      |

<a id="publish-generated-techdocs-sites"></a>

### 생성한 TechDocs 사이트 게시하기

```bash
techdocs-cli publish --publisher-type <awsS3|googleGcs|azureBlobStorage> --storage-name <bucket/container name> --entity <namespace/kind/name>
```

`techdocs-cli generate`로 TechDocs 사이트를 생성한 뒤 publish 명령으로 생성된
정적 파일을 Backstage 앱이 읽을 수 있는 클라우드 스토리지(AWS/GCS) 버킷이나
(Azure) 컨테이너에 업로드한다.

`--entity` 값은 생성된 TechDocs 사이트가 속한 Backstage 엔티티여야 한다. 값은
엔티티의 `catalog-info.yaml` 파일에서 찾을 수 있다. `catalog-info.yaml`에
네임스페이스가 없으면 `default`를 쓴다. 스토리지 버킷에서 쓰는 디렉터리 구조는
`namespace/kind/name/<files>`이다.

값은 대소문자를 구분한다. `--entity`의 예는 `default/Component/<entityName>`이다.

명령 참조:

```bash
Usage: techdocs-cli publish [options]

Publish generated TechDocs site to an external storage AWS S3, Google GCS, etc.

Options:
  --publisher-type <TYPE>                                       (Required always) awsS3 | googleGcs | azureBlobStorage | openStackSwift - same as techdocs.publisher.type in Backstage app-config.yaml
  --storage-name <BUCKET/CONTAINER NAME>                        (Required always) In case of AWS/GCS, use the bucket name. In case of Azure, use container name. Same as
                                                                techdocs.publisher.[TYPE].bucketName
  --entity <NAMESPACE/KIND/NAME>                                (Required always) Entity uid separated by / in namespace/kind/name order (case-sensitive). Example: default/Component/myEntity
  --legacyUseCaseSensitiveTripletPaths                          Publishes objects with cased entity triplet prefix when set (e.g. namespace/Kind/name). Only use if your TechDocs backend is configured
                                                                the same way. (default: false)
  --azureAccountName <AZURE ACCOUNT NAME>                       (Required for Azure) specify when --publisher-type azureBlobStorage
  --azureAccountKey <AZURE ACCOUNT KEY>                         Azure Storage Account key to use for authentication. If not specified, you must set AZURE_TENANT_ID, AZURE_CLIENT_ID &
                                                                AZURE_CLIENT_SECRET as environment variables.
  --awsRoleArn <AWS ROLE ARN>                                   Optional AWS ARN of role to be assumed.
  --awsEndpoint <AWS ENDPOINT>                                  Optional AWS endpoint to send requests to.
  --awsProxy <HTTPS Proxy>                                      Optional Proxy to use for AWS requests.
  --awsS3sse <AWS SSE>                                          Optional AWS S3 Server Side Encryption.
  --awsS3ForcePathStyle                                         Optional AWS S3 option to force path style.
  --awsBucketRootPath <AWS BUCKET ROOT PATH>                    Optional sub-directory to store files in Amazon S3
  --awsMaxAttempts <AWS MAX ATTEMPTS>                           Optional maximum number of retries for AWS S3 operations. If not specified, default value of 3 is used.
  --osCredentialId <OPENSTACK SWIFT APPLICATION CREDENTIAL ID>  (Required for OpenStack) specify when --publisher-type openStackSwift
  --osSecret <OPENSTACK SWIFT APPLICATION CREDENTIAL SECRET>    (Required for OpenStack) specify when --publisher-type openStackSwift
  --osAuthUrl <OPENSTACK SWIFT AUTHURL>                         (Required for OpenStack) specify when --publisher-type openStackSwift
  --osSwiftUrl <OPENSTACK SWIFT SWIFTURL>                       (Required for OpenStack) specify when --publisher-type openStackSwift
  --gcsBucketRootPath <GCS BUCKET ROOT PATH>                    Optional sub-directory to store files in Google cloud storage
  --directory <PATH>                                            Path of the directory containing generated files to publish (default: "./site/")
  --skip-if-unchanged                                           Skip publishing if the local etag in techdocs_metadata.json matches the remote etag.
                                                                The generate step computes a generated site content hash automatically unless --etag is overridden. (default: false)
  -h, --help                                                    display help for command
```

#### 프록시 뒤에서 게시하기

TechDocs 게시를 프록시로 보내려면 `HTTP_PROXY`/`HTTPS_PROXY`/`NO_PROXY`와 함께 `NODE_USE_ENV_PROXY=1`을 설정한다. 자세한 내용은 [기업 프록시 가이드](../../tutorials/corporate-proxy.md)를 참고한다.

### 대소문자 구분 없는 접근을 위한 콘텐츠 마이그레이션

TechDocs 베타 버전(`v[0.11.0]`) 이전에는 TechDocs가 대소문자를 구분하는 엔티티
트리플릿(예: `default/API/name/index.html`)으로 오브젝트 스토리지에 저장되었다.
그래서 TechDocs 콘텐츠를 읽고 렌더링하려면 Backstage URL에 정확히 같은 대소문자를
써야 하는 제약이 있었다. TechDocs 플러그인 `v[0.11.0]`부터는 카탈로그 플러그인과
마찬가지로 URL에 어떤 대소문자든 쓸 수 있다(예: `default/api/name`).

TechDocs `v[0.11.0]` 이상으로 만든 Backstage 인스턴스에는 이 명령이 필요 없다.
그러나 이전 버전의 TechDocs에서 이 버전으로 업그레이드할 때는 배포 전에 `migrate`
명령을 실행하면 모든 문서를 다시 빌드하지 않고도 문서에 계속 접근할 수 있다.

`v[0.11.0]` 이상으로 업그레이드하기 전에 다음과 같이 이 명령을 실행해 모든
에셋을 소문자 트리플릿 경로로 복사한다.

```bash
techdocs-cli migrate --publisher-type <awsS3|googleGcs|azureBlobStorage> --storage-name <bucket/container name> --verbose
```

마이그레이션을 마치고 업그레이드한 Backstage 플러그인을 배포한 뒤에는
`--removeOriginal` 플래그를 붙여 명령을 다시 실행하면 대소문자를 구분하는 레거시
트리플릿 파일을 정리할 수 있다. 이 플래그를 쓰면 파일을 복사하지 않고 <em>이동</em>한다.
참고: 이 작업은 파일을 삭제하므로 신중하게 수행해야 하는 파괴적인 작업이다.

```bash
techdocs-cli migrate --publisher-type <awsS3|googleGcs|azureBlobStorage> --storage-name <bucket/container name> --removeOriginal --verbose
```

그다음 이후 게시가 소문자 엔티티 트리플릿으로 이루어지도록 TechDocs CLI를
`v[0.7.0]`으로 업데이트한다.

참고: 이 명령의 인자는 선택한 스토리지 프로바이더에 따라 대부분 `publish` 명령의
인자와 같다. 자세한 내용은 `techdocs-cli migrate --help`를 실행해 확인한다.

#### 인증

환경이 대상 클라우드 프로바이더에 인증할 수 있는지 확인해야 한다. `techdocs-cli`는
AWS(v3), Google Cloud, Azure가 제공하는 공식 Node.js 클라이언트를 사용한다. 환경
변수나 다른 수단(`~/.aws/credentials`, `~/.config/gcloud` 등)으로 인증할 수 있다.

사용하는 클라우드 스토리지 프로바이더에 따라 다음 문서의 인증 절을 참고한다.

- [Google Cloud Storage](https://backstage.io/docs/features/techdocs/using-cloud-storage#configuring-google-gcs-bucket-with-techdocs)
- [AWS S3](https://backstage.io/docs/features/techdocs/using-cloud-storage#configuring-aws-s3-bucket-with-techdocs)
- [Azure Blob Storage](https://backstage.io/docs/features/techdocs/using-cloud-storage#configuring-azure-blob-storage-container-with-techdocs)

## 개발

TechDocs CLI를 개선하고 새 기능을 지원하는 기여를 환영한다! 자세한 내용은
프로젝트
[README](https://github.com/backstage/backstage/blob/master/packages/techdocs-cli/README.md)를
참고한다.
