---
title: Backstage 소프트웨어 카탈로그
description: Backstage 소프트웨어 카탈로그
sidebar:
  label: 개요
---

## 소프트웨어 카탈로그란?

Backstage 소프트웨어 카탈로그는 생태계 안의 모든 소프트웨어(서비스, 웹사이트,
라이브러리, 데이터 파이프라인 등)의 소유권과 메타데이터를 추적하는 중앙 집중식
시스템이다. 카탈로그는 코드와 함께 저장한
[메타데이터 YAML 파일](descriptor-format.md)이라는 개념을 중심으로 만들어졌으며,
이 파일을 수집해 Backstage에서 시각화한다.

![소프트웨어 카탈로그](../../assets/header.png)

## 동작 방식

Backstage와 Backstage 소프트웨어 카탈로그를 쓰면 한 팀이 서비스 10개를 쉽게
관리할 수 있고, 회사 전체가 서비스 수천 개를 관리할 수 있게 된다.

구체적으로 소프트웨어 카탈로그는 두 가지 주요 유스케이스를 지원한다.

1. 팀이 소유한 소프트웨어를 관리하고 유지하도록 돕는다. 팀은 서비스,
   라이브러리, 웹사이트, ML 모델 등 자기 소프트웨어 전체를 한결같은 화면으로
   본다. 무엇이든 Backstage가 모두 알고 있다.
2. 회사의 모든 소프트웨어와 그 소유자를 찾을 수 있게 한다. 소프트웨어
   생태계의 어두운 구석에 숨어 있는 주인 없는 소프트웨어가 더는 없다.

## 시작하기

소프트웨어 카탈로그는 `/catalog`에서 둘러볼 수 있다.
[Backstage 시작하기](../../getting-started/index.md)를 따라 했다면
`http://localhost:3000`에서 카탈로그를 둘러볼 수 있다.

![소프트웨어 카탈로그 화면](../../assets/software-catalog/software-catalog-home.png)

<a id="adding-components-to-the-catalog"></a>

## 카탈로그에 컴포넌트 추가하기

소프트웨어 카탈로그에 있는 컴포넌트의 원천 정보는 소스 관리 시스템(GitHub,
GitHub Enterprise, GitLab 등)에 저장된 [메타데이터 YAML 파일](descriptor-format.md)이다.
리포지터리에는 메타데이터 파일이 하나 또는 여러 개 있을 수 있다. 보통
메타데이터 파일은 리포지터리 루트에 둔다. 하지만 정해진 요구 사항은 아니므로
메타데이터 파일은 리포지터리 어디에나 둘 수 있다.

카탈로그에 컴포넌트를 추가하는 방법은 세 가지다.

1. 컴포넌트를 직접 등록한다
2. Backstage로 새 컴포넌트를 만든다
3. [외부 소스](external-integrations/index.md)와 통합한다

### 컴포넌트 직접 등록하기

사용자는 `/create`로 가서 **REGISTER EXISTING COMPONENT** 버튼을 눌러 새
컴포넌트를 등록할 수 있다.

![기존 컴포넌트 직접 등록 화면](../../assets/software-catalog/bsc-register-1.png)

Backstage는 소스 관리 시스템에 있는 YAML의 전체 URL을 받는다. 예:

```bash
https://github.com/backstage/backstage/blob/master/packages/catalog-model/examples/components/artist-lookup-component.yaml
```

_더 많은 예시는
[여기](https://github.com/backstage/backstage/tree/master/packages/catalog-model/examples)에서 볼 수 있다._

![새 컴포넌트 만들기 화면](../../assets/software-catalog/bsc-register-2.png)

Backstage에는 어떤 종류의 소프트웨어든 등록할 수 있다는 점을 알아 두자.
회사가 유지 관리하지 않는 소프트웨어(예: SaaS 서비스)라도 소유권을 추적하려고
컴포넌트를 만들어 두면 유용하다.

### Backstage로 새 컴포넌트 만들기

[Backstage 소프트웨어 템플릿](../software-templates/index.md)으로 만든 모든
소프트웨어는 카탈로그에 자동으로 등록된다.

### 정적 카탈로그 설정

컴포넌트를 직접 등록하는 방법 말고도 [정적 설정](../../conf/index.md)으로
컴포넌트를 등록할 수도 있다. 예를 들어 위의 예시는 다음 설정으로 추가할 수
있다.

```yaml
catalog:
  locations:
    - type: url
      target: https://github.com/backstage/backstage/blob/master/packages/catalog-model/examples/components/artist-lookup-component.yaml
```

카탈로그 설정에 관한 자세한 내용은 [여기](configuration.md)에서 볼 수 있다.

### 컴포넌트 메타데이터 갱신하기

컴포넌트를 소유한 팀은 그 컴포넌트의 메타데이터를 유지할 책임이 있으며, 평소
쓰는 Git 워크플로로 이를 관리한다.

![컴포넌트 메타데이터 갱신 화면](../../assets/software-catalog/bsc-edit.png)

변경이 병합되면 잠시 뒤 Backstage가 소프트웨어 카탈로그에 갱신된 메타데이터를
자동으로 보여 준다.

## 카탈로그에서 소프트웨어 찾기

기본적으로 소프트웨어 카탈로그는 로그인한 사용자의 팀이 소유한 컴포넌트를
보여 준다. 하지만 _All_ 로 바꾸면 회사 소프트웨어 생태계 전체의 컴포넌트를 볼
수 있다. 기본 인라인 _검색_ 과 _열 필터링_ 으로 많은 컴포넌트를 쉽게 둘러볼 수
있다.

![카탈로그에서 소프트웨어 찾기 화면](../../assets/software-catalog/bsc-search.png)

## 컴포넌트에 별표 표시하기

자주 방문하는 컴포넌트에 쉽고 빠르게 접근할 수 있도록 Backstage는 컴포넌트
_별표 표시_ 를 지원한다.

![별표 표시한 컴포넌트 화면](../../assets/software-catalog/bsc-starred.png)

## 플러그인으로 통합한 도구

소프트웨어 카탈로그는 소프트웨어를 관리하는 데 쓰는 인프라 도구를 정리하기에
좋은 수단이다. Backstage는 이렇게 모든 도구를 위한 개발자 포털 하나를 만든다.
팀에게 여러 인프라 사용자 인터페이스 사이를 오가라고 하는 대신(그러면 맥락을
바꿀 때마다 인지 부담이 더해진다), 이런 도구 대부분을 카탈로그의 엔티티를
중심으로 정리할 수 있다.

![도구 화면](https://backstage.io/assets/images/tabs-abfdf72185d3ceb1d92c4237f7f78809.png)

Backstage 개발자 포털은
[기존 오픈 소스 플러그인](https://github.com/backstage/backstage/tree/master/plugins)을
넣거나 [직접 만들어](../../plugins/index.md) 사용자 정의할 수 있다.

## 처리되지 않은 엔티티

엔티티가 제대로 처리되지 않을 때가 있다. **Unprocessed Entities** 기능은
Backstage 관리자가 이런 엔티티를 찾아 진단하고 카탈로그 상태를 파악하도록 돕는다.

이 기능을 쓰려면 [Unprocessed Entities 문서](./unprocessed-entities.md)를
참고한다.

## 링크

- [[블로그 글] Backstage Service Catalog 알파 릴리스](https://backstage.io/blog/2020/06/22/backstage-service-catalog-alpha)
