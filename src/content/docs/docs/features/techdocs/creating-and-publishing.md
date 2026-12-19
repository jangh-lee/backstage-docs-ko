---
title: 문서 만들고 게시하기
description: 문서를 만들고 게시하는 방법 안내
sidebar:
  label: 문서 만들고 게시하기
---

이 절에서는 다음 방법을 안내한다.

- [기본 문서 구성 만들기](#create-a-basic-documentation-setup)
  - [소프트웨어 템플릿 사용하기](#use-any-software-template)
  - [기존 엔티티에 문서 활성화하기](#enable-documentation-for-an-already-existing-entity)
  - [독립형 문서 만들기](#create-a-standalone-documentation)
- [문서 작성하고 미리 보기](#writing-and-previewing-your-documentation)

## 사전 요구 사항

- TechDocs가 설치되어 동작하는 Backstage 인스턴스
  ([TechDocs 시작하기](getting-started.md) 참고)

<a id="create-a-basic-documentation-setup"></a>

## 기본 문서 구성 만들기

TechDocs는 다음 파일로 컴포넌트 문서를 생성한다.

- `mkdocs.yml` - 컴포넌트 리포지터리 루트에 만드는 파일로, 문서 사이트 이름과 문서 내비게이션을 정한다.
- `docs` - 컴포넌트 리포지터리 루트에 있는 폴더로, 문서 마크다운 파일을 담는다. 이름은 마음대로 정해도 되지만 이어지는 예에서는 `docs`를 쓴다. 적어도 `index.md` 파일은 있어야 한다.
- `docs/index.md` - 문서의 진입점이다.

예:

```text
   your-great-component/
     docs/
       index.md
     catalog-info.yaml
     mkdocs.yml
```

소스 트리 어디에 있든 심볼릭 링크는 그 트리 안을 가리켜야 한다. 그렇지 않으면
TechDocs가 빌드를 거부한다. MkDocs 확장은 리포지터리 어디에서든 파일을 포함할 수
있으므로 이 규칙은 `docs_dir` 밖에도 적용된다.

문서를 추가하려는 기존 리포지터리가 있다면 아래의
[기존 엔티티에 문서 활성화하기](#enable-documentation-for-an-already-existing-entity)
절로 건너뛴다. 그렇지 않다면 계속 읽으면서 문서를 포함한 새 소프트웨어 엔티티를
처음부터 만든다.

<a id="use-any-software-template"></a>

### 소프트웨어 템플릿 사용하기

TechDocs는
[docs like code 방식](https://www.docslikecode.com/about/)을 바탕으로 만들어졌다.
간단히 말해 문서를 코드 가까이에 두어야 한다는 뜻이다.

Backstage 앱에는 기본으로 추가된 소프트웨어 템플릿이 있다. 이 템플릿에는 모두
TechDocs 사이트를 띄우고 문서를 쓰기 시작하는 데 필요한 것이 들어 있다.

기본으로 문서가 포함되지 않은 소프트웨어 템플릿을 만들었다면 문서 구성을 추가하기를
강력히 권장한다. 시작하려면 방법 가이드
[소프트웨어 템플릿에 문서 구성을 추가하는 방법](./how-to-guides.md#how-to-add-the-documentation-setup-to-your-software-templates)을
따른다.

<a id="enable-documentation-for-an-already-existing-entity"></a>

### 기존 엔티티에 문서 활성화하기

사전 요구 사항:

- (예: `catalog-info.yaml` 파일로)
  [Backstage에 등록된](../software-catalog/index.md#adding-components-to-the-catalog)
  기존 엔티티.

기존 엔티티에 문서를 추가하려면 다음과 같이 한다.

1.  리포지터리 루트에 다음 내용으로 `mkdocs.yml` 파일을 만든다.

    ```yaml
    site_name: 'example-docs'

    nav:
      - Home: index.md

    plugins:
      - techdocs-core
    ```

    :::note
    위의 plugins 섹션은 선택 사항이다. mkdocs 파일에 `techdocs-core` 플러그인이 없으면
    Backstage가 자동으로 추가한다. 이 기능은 Backstage의 [설정 옵션](./configuration.md)으로 끌 수 있다.
    :::

2.  리포지터리 루트에 있는 컴포넌트의 `catalog-info.yaml` 파일에 다음 줄을 추가해
    엔티티 설명을 업데이트한다.

    ```yaml
    metadata:
      annotations:
        backstage.io/techdocs-ref: dir:.
    ```

    TechDocs는
    [`backstage.io/techdocs-ref` 어노테이션](../software-catalog/well-known-annotations.md#backstageiotechdocs-ref)을
    사용해 엔티티의 TechDocs 사이트를 생성할 문서 소스 파일을 내려받는다.

3.  리포지터리 루트에 `/docs` 폴더를 만들고 그 안에 적어도 `index.md` 파일을 둔다.
    _(마크다운 파일을 더 추가하면 문서 내비게이션이 제대로 나오도록 mkdocs.yml 파일의
    nav를 업데이트한다.)_

    :::note
    `docs`는 문서를 저장할 때 흔히 쓰는 디렉터리 이름이지만 다른 이름으로 바꿀 수
    있으며 `mkdocs.yml`에서 설정할 수 있다.
    <https://www.mkdocs.org/user-guide/configuration/#docs_dir>를 참고한다.
    :::

4.  최소한 `docs/index.md` 파일을 만든다. 예:

    ```md
    # example docs

    This is a basic example of documentation.
    ```

5.  변경 사항을 커밋하고 풀 리퀘스트를 연 뒤 머지한다. 다음에 Backstage를 실행하면
    업데이트된 문서를 볼 수 있다!

<a id="create-a-standalone-documentation"></a>

### 독립형 문서 만들기

문서를 코드 가까이에 두고 싶지 않지만 문서는 게시하고 싶은 _일부_ 상황이 있을 수
있다. 예를 들어 온보딩 튜토리얼이 그렇다. 이럴 때는 문서 컴포넌트를 만들면
TechDocs의 독립된 부분으로 게시된다.

1. 문서용 엔티티를 만든다. 최소 예는 다음과 같다.

   ```yaml title="catalog-info.yaml"
   apiVersion: backstage.io/v1alpha1
   kind: Component
   metadata:
     name: a-unique-name-for-your-docs
     annotations:
       # 문서가 같은 위치에 없으면 `url:<url>`을 쓸 수도 있다
       backstage.io/techdocs-ref: dir:.
   spec:
     type: documentation
     lifecycle: experimental
     owner: user-or-team-name
   ```

2. 문서를 파싱하는 데 쓸 [mkdocs](https://www.mkdocs.org/) 설정 파일을 만든다.

   ```yaml title="mkdocs.yml"
   site_name: a-unique-name-for-your-docs
   site_description: An informative description
   plugins:
     - techdocs-core
   nav:
     - Getting Started: index.md
   ```

3. `docs/` 폴더에 원하는 문서를 마크다운으로 쓴 `index.md` 파일을 추가한다. 이제
   파일 구조는 다음과 같다.

   ```text
   your-great-documentation/
     docs/
       index.md
     catalog-info.yaml
     mkdocs.yml
   ```

4. [여러 방법 중 하나](../software-catalog/index.md#adding-components-to-the-catalog)로
   소프트웨어 카탈로그에 컴포넌트를 등록한다.

<a id="writing-and-previewing-your-documentation"></a>

## 문서 작성하고 미리 보기

[techdocs-cli](https://github.com/backstage/backstage/tree/master/packages/techdocs-cli)를 쓰면
로컬 Backstage 인스턴스 안에서 문서를 미리 보고 변경 사항을 실시간으로 다시 불러올
수 있다. 문서를 쓰면서 미리 보고 싶을 때 유용하다.

다음을 실행한다.

```bash
cd /path/to/docs-repository/
npx @techdocs/cli serve
```
