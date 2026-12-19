---
title: TechDocs 문제 해결
description: TechDocs 문제 해결
sidebar:
  label: 문제 해결
---

<a id="documentation-not-found-when-generating"></a>

## 생성할 때 문서를 찾지 못하는 경우

TechDocs를 "기본 제공(out-of-the-box)" 설정으로 구성했을 때 이 문제가 생길 수
있다. 이 설정에서는 TechDocs 백엔드가 문서를 동적으로 빌드하고, TechDocs 파일을
git 기반 소스 관리 시스템(예: GitHub, BitBucket 등)에서 가져온다.

이 문제가 생기면 해당 리포지터리의 `.gitattributes` 파일에서 TechDocs 관련
파일(예: 마크다운, 에셋, `mkdocs.yml` 파일)이 `export-ignore` 속성에 걸리지
않는지 확인한다.

TechDocs 백엔드는 이런 파일을 볼 수 없으므로, 결과적으로 TechDocs를 일부만
생성하거나 전혀 생성하지 못할 수 있다.

소스 코드로 tar 아카이브를 배포하는 방식(그리고 내부 문서가 그 아카이브에 들어가지
않게 막는 방식)을 다시 검토해야 한다. 아니면 "권장" TechDocs 아키텍처(CI/CD에서
문서를 생성하고 퍼블리시하는 방식)로 바꾸는 것도 고려할 수 있다.

<a id="mkdocs-build-errors"></a>

## MkDocs 빌드 오류

[TechDocs CLI](https://backstage.io/docs/features/techdocs/cli)를 사용하면 MkDocs
빌드 문제를 로컬에서 해결할 수 있다. 이미지를 실행하려면 Docker가 있어야 한다.
먼저 대상 리포지터리를 로컬에 `git clone`하고, 리포지터리 루트에서 다음을
실행한다.

```shell
npx @techdocs/cli serve
```

예를 들어 리포지터리에 MkDocs 설정 파일을 넣는 것을 잊었다면 다음과 같은 오류가
나온다.

```log
npx: installed 278 in 9.089s
[techdocs-preview-bundle] Running local version of Backstage at http://localhost:3000
INFO    -  Building documentation...

Config file '/content/mkdocs.yml' does not exist.
```

제대로 동작하면 Backstage와 사이트의 로컬 사본이 모두 로컬에서 실행된다.

```log
npx: installed 278 in 9.682s
[techdocs-preview-bundle] Running local version of Backstage at http://localhost:3000
INFO    -  Building documentation...
WARNING -  Config value: 'dev_addr'. Warning: The use of the IP address '0.0.0.0'
  suggests a production environment or the use of a proxy to connect to the MkDocs
  server. However, the MkDocs' server is intended for local development purposes only.
  Please use a third party production-ready server instead.
INFO    -  Cleaning site directory
DEBUG   -  Successfully imported extension module "plantuml_markdown".
DEBUG   -  Successfully loaded extension "plantuml_markdown.PlantUMLMarkdownExtension".
INFO    -  Documentation built in 0.23 seconds
[I 210115 19:00:45 server:335] Serving on http://0.0.0.0:8000
INFO    -  Serving on http://0.0.0.0:8000
[I 210115 19:00:45 handlers:62] Start watching changes
INFO    -  Start watching changes
[I 210115 19:00:45 handlers:64] Start detecting changes
INFO    -  Start detecting changes
```

<a id="plantuml-with-svg_object-doesnt-render"></a>

## `svg_object`를 쓴 PlantUML이 렌더링되지 않는 경우

[`mkdocs-techdocs-core`](https://github.com/backstage/mkdocs-techdocs-core)에
포함된 [plantuml-markdown](https://pypi.org/project/plantuml-markdown/) MkDocs
플러그인은 다이어그램을 여러 형식으로 렌더링할 수 있다. 하지만 TechDocs가 그 형식을
모두 지원하지는 않는다.

`svg_object` 형식은 다이어그램을 HTML `<object>` 태그로 렌더링한다. 이 방식은
악의적인 사용자가 문서 페이지에 악성 콘텐츠를 주입할 수 있게 하므로 허용하지
않는다. 자세한 내용은
[CVE-2021-32661](https://github.com/advisories/GHSA-gg96-f8wr-p89f)을 참고한다.

대신 `svg_inline`을 사용한다. 이 형식은 `<svg>` 태그로 렌더링되며 `svg_object`와
같은 이점을 제공한다.
