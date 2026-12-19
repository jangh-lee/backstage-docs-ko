---
title: TechDocs 자주 묻는 질문
slug: docs/features/techdocs/faqs
description: TechDocs와 관련해 자주 묻는 질문에 답한다
sidebar:
  label: 자주 묻는 질문
---

이 페이지는 [TechDocs](README.md)와 관련해 자주 묻는 질문에 답한다.

## 기술

- [TechDocs는 어떤 정적 사이트 생성기를 사용하나?](#what-static-site-generator-is-techdocs-using)
- [mkdocs-techdocs-core 플러그인은 무엇인가?](#what-is-the-mkdocs-techdocs-core-plugin)
- [TechDocs는 Markdown 외의 파일 형식(예: RST, AsciiDoc)을 지원하나?](#does-techdocs-support-file-formats-other-than-markdown-eg-rst-asciidoc)
- [외부 빌드와 스토리지를 사용할 때 `backstage.io/techdocs-ref` 값은 무엇이어야 하나?](#what-should-be-the-value-of-backstageiotechdocs-ref-when-using-external-build-and-storage)
- [사용자가 TechDocs 페이지에 변경을 제안하거나 피드백을 남길 수 있나?](#is-it-possible-for-users-to-suggest-changes-or-provide-feedback-on-a-techdocs-page)

<a id="what-static-site-generator-is-techdocs-using"></a>

#### TechDocs는 어떤 정적 사이트 생성기를 사용하나?

TechDocs는 내부적으로 [MkDocs](https://www.mkdocs.org/)를 사용해 프로젝트
문서를 빌드한다. [techdocs-container](https://github.com/backstage/techdocs-container)로
빌드한 문서는 MkDocs [Material Theme](https://github.com/squidfunk/mkdocs-material)를
사용한다.

<a id="what-is-the-mkdocs-techdocs-core-plugin"></a>

#### mkdocs-techdocs-core 플러그인은 무엇인가?

[mkdocs-techdocs-core](https://github.com/backstage/mkdocs-techdocs-core)
패키지는 여러 MkDocs 플러그인(예:
[MkDocs Monorepo Plugin](https://github.com/spotify/mkdocs-monorepo-plugin))과
TechDocs가 지원하는 Python Markdown 확장 모음을 감싸는 래퍼처럼 동작하는
MkDocs 플러그인이다.

<a id="does-techdocs-support-file-formats-other-than-markdown-eg-rst-asciidoc"></a>

#### TechDocs는 Markdown 외의 파일 형식(예: RST, AsciiDoc)을 지원하나?

지금은 지원하지 않는다. 현재 MkDocs로 소스에서 문서를 생성하므로 파일은
Markdown 형식이어야 한다. 다만 앞으로 다른 정적 사이트 생성기를 지원해
다른 파일 형식도 쓸 수 있게 하려고 한다.

<a id="what-should-be-the-value-of-backstageiotechdocs-ref-when-using-external-build-and-storage"></a>

#### 외부 빌드와 스토리지를 사용할 때 `backstage.io/techdocs-ref` 값은 무엇이어야 하나?

[`backstage.io/techdocs-ref`](../software-catalog/well-known-annotations.md#backstageiotechdocs-ref)
메타데이터 어노테이션 값은 TechDocs 빌드 과정에서 사용된다. 하지만
`app-config.yaml`에서 [`techdocs.builder`](./configuration.md)를 `'external'`로
설정하면 이 어노테이션 값은 쓰이지 않는다. 그래도 Backstage가 해당 엔티티에
TechDocs가 활성화되어 있음을 알 수 있도록 엔티티 디스크립터 파일(예:
`catalog-info.yaml`)에는 어노테이션이 있어야 한다.

#### `backstage.io/techdocs-entity` 어노테이션을 사용하는 엔티티의 TechDocs URL로 이동하면 어떻게 되나?

(`backstage.io/techdocs-ref` 어노테이션 대신) `backstage.io/techdocs-entity` 어노테이션이 있는 엔티티의 TechDocs URL(`docs/{namespace}/{kind}/{name}` 형식)로 이동하면, Backstage는 그 어노테이션 값이 참조하는 엔티티의 TechDocs 페이지로 리디렉션한다.

<a id="is-it-possible-for-users-to-suggest-changes-or-provide-feedback-on-a-techdocs-page"></a>

#### 사용자가 TechDocs 페이지에 변경을 제안하거나 피드백을 남길 수 있나?

소스 코드를 GitHub이나 GitLab에 호스팅하는 TechDocs 사이트에서 지원한다.
TechDocs 페이지에 "edit this page"와 "leave feedback" 버튼을 추가하려면
[MkDocs 안내](https://www.mkdocs.org/user-guide/configuration)에 따라
`mkdocs.yml` 파일에 `repo_url`과 `edit_uri` 값이 있어야 한다.

소스 코드 호스팅 URL의 호스트 이름에 `github`나 `gitlab`이 들어 있지 않다면,
`app-config.yaml`에 소스 코드 프로바이더를 가리키는 `integrations` 항목도
필요하다(`host` 키만 있으면 된다).
