---
title: 아키텍처 개요
description: 아키텍처 개요 문서
---

## 용어

Backstage는 세 가지 주요 구성 요소로 이루어져 있으며, 각 구성 요소는 서로 다른 방식으로 Backstage와 상호작용하는 기여자 그룹을 위한 것이다.

- 코어 - 오픈 소스 프로젝트의 코어 개발자가 개발하는 기본 기능을 포함한다.
- 앱 - 배포된 Backstage 애플리케이션 인스턴스를 가리키며, 보통 조직 내 생산성 팀인 앱 개발자가 사용자 정의하고 유지한다. 코어 기능과 추가 플러그인을 통합한다.
- 플러그인 - Backstage 앱의 쓸모를 높이는 추가 기능을 제공한다. 플러그인은 회사 전용일 수도 있고, 오픈 소스로 공개해 재사용할 수도 있다.

## 개요

다음 다이어그램은 Backstage 전체 아키텍처를 높은 수준에서 보여 준다. 이 아키텍처를 실제 환경에서 실행하려면 보통 구성 요소를 컨테이너화해야 한다. 이를 위한 여러 명령이 제공된다.

이 아키텍처에는 주요 구성 요소가 세 가지 있다.

- [프론트엔드](#frontend-building-blocks)에는 Backstage 코어 [UI](#user-interface)가 포함된다. 이 UI는 [익스텐션](#extensions)으로, 사용자와 직접 상호작용하며 통합된 코어 기능 플러그인과 사용자가 추가한 다른 플러그인의 정보를 보여 준다.
- [백엔드](#backend-building-blocks)에는 백엔드 플러그인, [코어 서비스](https://backstage.io/docs/backend-system/core-services/index), 그 밖의 서비스가 포함된다. 이는 각 요소를 서로 연결하는 일을 맡은 Backstage의 서버 사이드 부분이다. 스케일 확장이나 개별 기능 격리가 필요한 정도에 따라 백엔드와 백엔드 컨테이너를 둘 이상 배포할 수 있다.
- 데이터베이스는 Backstage 데이터를 호스팅한다.

![기본 Backstage 애플리케이션의 아키텍처](../assets/architecture-overview/backstage-front-back-arch.jpeg)

<a id="frontend-building-blocks"></a>

## 프론트엔드 구성 요소

아키텍처 다이어그램은 여러 구성 요소와 각 구성 요소가 상호작용하는 다른 구성 요소를 한눈에 보여 준다.

### 앱

직접 만들어 Backstage 프론트엔드 애플리케이션의 루트로 사용하는 앱 인스턴스 자체다. 그 자체로는 직접적인 기능이 없고, 각 요소를 서로 연결하는 일만 맡는다.

<a id="extensions"></a>

### 익스텐션

[익스텐션](../frontend-system/architecture/20-extensions.md)은 애플리케이션의 시각적 구조와 비시각적 구조를 모두 이루는 구성 요소다. 앱 자체가 제공하는 내장 익스텐션도 있고 플러그인이 제공하는 익스텐션도 있다. 각 익스텐션은 부모에 연결되어 부모와 데이터를 공유하며, 자신의 자식을 원하는 만큼 둘 수 있다. 모든 익스텐션을 앱 익스텐션 트리라는 하나의 트리로 연결하는 일은 앱이 맡는다. 앱 전체는 이 구조로부터 인스턴스화되고 렌더링된다.

<a id="user-interface"></a>

#### 사용자 인터페이스

UI는 프론트엔드의 익스텐션 중 하나다. 플러그인 집합을 감싸는 얇은 클라이언트 사이드 래퍼로, 설정 관리 같은 공통 작업을 위한 핵심 UI 컴포넌트와 라이브러리를 제공한다. [[라이브 데모](https://demo.backstage.io/catalog)]

![여러 컴포넌트를 강조한 UI](../assets/architecture-overview/core-vs-plugin-components-highlighted.png)

각 플러그인은 보통 전용 URL로 UI에 자신을 노출한다. 예를 들어 Service Catalog 플러그인은 `/catalog`로 UI에 등록된다.

### 프론트엔드 플러그인

플러그인은 앱 안에서 실제 기능을 제공한다. 플러그인의 규모는 아주 작은 컴포넌트부터 다른 플러그인을 조합하고 통합할 수 있는 완전히 새로운 시스템까지 다양하다. 플러그인은 완전히 독립적일 수도 있고, 서로 위에 쌓아 올려 기존 플러그인을 확장하고 기능을 보강할 수도 있다. 플러그인은 익스텐션을 조합하거나 유틸리티 API와 라우트를 공유해 서로 통신할 수 있다.

Backstage에는 다음과 같은 코어 플러그인이 있다.

- [소프트웨어 카탈로그](../features/software-catalog/index.md) - 서비스, 웹사이트, 라이브러리, ML 모델, 데이터 파이프라인 등 모든 소프트웨어의 메타데이터를 담은 중앙화된 시스템. 소프트웨어를 운영하는 데 필요한 물리적·가상 인프라의 메타데이터도 담을 수 있다. 소프트웨어 카탈로그는 UI에서 보고 검색할 수 있다.
- [소프트웨어 템플릿](../features/software-templates/index.md) - Backstage 안에서 컴포넌트를 만들도록 돕는 도구. 템플릿은 코드 뼈대를 불러오고 몇 가지 변수를 포함한 뒤, 결과를 GitHub 같은 위치에 게시할 수 있다.
- [TechDocs](https://backstage.io/docs/features/techdocs/) - Backstage에 내장된 docs-like-code 솔루션. 문서는 코드와 함께 있는 Markdown 파일로 작성한다.
- [쿠버네티스](../features/kubernetes/index.md) - 개발자가 로컬 호스트에 있든 프로덕션에 있든 서비스의 상태를 확인할 수 있게 해 주는 도구.
- [검색](https://backstage.io/docs/features/search/) - Backstage 생태계에서 정보를 검색한다. 각 검색 결과의 모양과 느낌을 사용자 정의할 수 있고 자체 검색 엔진을 사용할 수도 있다.

플러그인 자체의 아키텍처는 [플러그인 아키텍처](#plugin-architecture)에서 더 자세히 다룬다.

### 익스텐션 오버라이드

내장 익스텐션과 플러그인이 제공하는 익스텐션 외에 [익스텐션 오버라이드](../frontend-system/architecture/25-extension-overrides.md)도 설치할 수 있다. 이는 기존 익스텐션을 대체할 수 있는, 우선순위가 높은 익스텐션 모음이다. 예를 들어 플러그인이 제공하는 개별 익스텐션을 오버라이드하거나, 새 앱 테마 같은 완전히 새로운 익스텐션을 설치하는 데 쓸 수 있다.

### 유틸리티 API

[유틸리티 API](../api/utility-apis.md)는 플러그인을 더 쉽게 만들 수 있게 하고, 플러그인이 다른 플러그인과 기능을 공유할 수 있게 하며, 통합 담당자가 앱의 동작을 바꾸는 사용자 정의 지점 역할도 한다. 각 유틸리티 API는 TypeScript 인터페이스와, 구현에 접근하는 데 쓰는 참조로 정의된다. 유틸리티 API의 구현은 제공되는 익스텐션이 정의하며, 다른 익스텐션과 마찬가지로 오버라이드할 수 있다.

### 라우트

[Backstage 라우팅 시스템](../frontend-system/architecture/36-routes.md)은 간접 계층을 추가해, 플러그인이 서로의 익스텐션이 어떤 URL 경로에 렌더링되는지, 심지어 존재하는지조차 명시적으로 알지 못해도 서로의 익스텐션으로 라우팅할 수 있게 한다. 이로써 플러그인이 서로 라우트를 공유하고 런타임에 구체적인 링크를 동적으로 생성할 수 있다. 이런 링크를 실제 URL로 해석하는 일은 앱이 맡지만, 통합 담당자가 링크를 어떻게 해석할지 결정하는 자체 라우트 바인딩을 정의할 수도 있다. 라우팅 시스템은 플러그인이 내부 라우트를 정의하게 해, 같은 플러그인 안의 다른 콘텐츠로 연결하는 것도 돕는다.

<a id="backend-building-blocks"></a>

## 백엔드 구성 요소

아키텍처 다이어그램은 여러 구성 요소와 각 구성 요소가 상호작용하는 다른 구성 요소를 한눈에 보여 준다.

### 백엔드

[백엔드 인스턴스](../backend-system/architecture/02-backends.md) 자체이며, 배포 단위라고 생각하면 된다. 그 자체로는 기능이 없고, 각 요소를 서로 연결하는 일만 맡는다.

백엔드를 몇 개 배포할지는 직접 정한다. 모든 기능을 하나에 둘 수도 있고, 스케일 확장이나 개별 기능 격리가 필요한 정도에 따라 여러 개의 더 작은 배포로 나눌 수도 있다.

### 백엔드 플러그인

[플러그인](../backend-system/architecture/04-plugins.md)은 실제 기능을 제공한다. 플러그인은 서로 완전히 독립적으로 동작한다. 플러그인이 서로 통신하려면 네트워크를 통해야 한다. 코드로 플러그인 사이에 직접 통신할 수는 없다. 이 제약 때문에 각 플러그인은 그 자체로 하나의 마이크로서비스로 볼 수 있다.

플러그인 자체의 아키텍처는 [플러그인 아키텍처](#plugin-architecture)에서 더 자세히 다룬다.

### 서비스

[서비스](../backend-system/architecture/03-services.md)는 플러그인 구현을 더 간단하게 해 주는 유틸리티를 제공해, 각 플러그인이 모든 것을 처음부터 구현하지 않아도 되게 한다. 로깅, 데이터베이스 접근, 설정 읽기용처럼 내장 코어 서비스가 많지만, 서드파티 서비스를 가져오거나 직접 만들 수도 있다.

서비스는 개별 백엔드 설치를 위한 사용자 정의 지점이기도 하다. 서비스를 직접 만든 구현으로 오버라이드할 수 있고, 기존 서비스를 작게 사용자 정의할 수도 있다.

### 익스텐션 포인트

많은 플러그인에는 확장하는 방법이 있다. 예를 들어 카탈로그의 엔티티 프로바이더나 스캐폴더(Scaffolder)의 사용자 정의 액션이 그렇다. 이런 확장 패턴은 이제 익스텐션 포인트로 정립되어 있다.

[익스텐션 포인트](../backend-system/architecture/05-extension-points.md)는 서비스처럼 의존하므로 서비스와 조금 비슷해 보인다. 핵심 차이는 익스텐션 포인트를 플러그인이나 모듈이 노출하려는 사용자 정의 내용에 따라 직접 등록하고 제공한다는 점이다.

익스텐션 포인트는 플러그인이나 모듈 인스턴스와 별도로 내보내며, 서로 다른 익스텐션 포인트를 한꺼번에 여러 개 노출할 수 있다. 덕분에 하나의 큰 API 표면을 다루는 대신 개별 익스텐션 포인트를 시간이 지나며 발전시키고 사용 중단하기 쉽다.

### 모듈

[모듈](../backend-system/architecture/06-modules.md)은 익스텐션 포인트를 사용해 다른 플러그인이나 모듈에 새 기능을 추가한다. 예를 들어 카탈로그 엔티티 프로바이더 하나, 또는 스캐폴더 액션 하나 이상을 추가할 수 있다.

각 모듈은 단일 플러그인에 속한 익스텐션 포인트만 사용할 수 있고, 같은 백엔드 인스턴스에서 그 플러그인과 함께 배포해야 한다. 모듈은 등록된 익스텐션 포인트를 통해서만 자신의 플러그인이나 다른 모듈과 통신할 수 있다.

플러그인과 마찬가지로 모듈도 서비스에 접근할 수 있고 자체 서비스 구현에 의존할 수 있다. 다만 확장하는 플러그인과 서비스를 공유하며, 모듈 전용 서비스 구현은 없다.

## 데이터베이스

데이터베이스는 Backstage 데이터를 호스팅한다. Backstage 백엔드와 내장 플러그인은 [Knex](http://knexjs.org/) 라이브러리를 기반으로 하며, 플러그인마다 별도의 논리 데이터베이스를 설정한다. 덕분에 격리가 잘 되고, 플러그인이 서로 따로 마이그레이션하며 발전할 수 있다.

Knex 라이브러리는 여러 데이터베이스를 지원하지만, 이 글을 쓰는 시점에 Backstage는 주로 다음 두 가지로 테스트한다.

- SQLite - 주로 인메모리 목(mock)/테스트 데이터베이스로 쓴다.
- PostgreSQL - 프로덕션에 권장하는 데이터베이스다.

MySQL 계열 같은 다른 데이터베이스도 동작한다고 보고되었지만 아직 [충분히 테스트되지 않았다](https://github.com/backstage/backstage/issues/2460).

Backstage 인스턴스에 PostgreSQL을 설정하는 방법은 [데이터베이스](../getting-started/config/database.md)에서 확인할 수 있다. 플러그인에 데이터베이스를 설정하는 방법은 [플러그인 데이터베이스 설정](../tutorials/configuring-plugin-databases.md)에서 다룬다.

<a id="plugin-architecture"></a>

## 플러그인 아키텍처

아키텍처 관점에서 플러그인은 세 가지 형태를 취할 수 있다.

- [독립형](#standalone-plugins)
- [서비스 백엔드](#service-backend-plugins)
- [서드파티 백엔드](#third-party-backend-plugins)

<a id="standalone-plugins"></a>

### 독립형 플러그인

독립형 플러그인은 전적으로 브라우저에서 실행된다. 예를 들어 [Tech Radar 플러그인](https://demo.backstage.io/tech-radar)은 하드코딩된 정보를 렌더링할 뿐이다. 다른 서비스에 API 요청을 보내지 않는다.

Backstage 앱에 설치한 Tech Radar의 아키텍처는 매우 단순하다. 다음 다이어그램처럼 Tech Radar를 프론트엔드 플러그인으로 앱에 추가하기만 하면 된다.

> **참고:**  
> 다음 다이어그램은 지정한 플러그인을 추가하면서 달라지는 부분을 강조하려고 프론트엔드와 백엔드 컨테이너의 상세 내용은 보여 주지 않는다.

![서로 연결된 UI와 Tech Radar 플러그인](../assets/architecture-overview/simplified-standalone-plugin-architecture.jpeg)

플러그인을 추가하면 Backstage UI에서 Tech Radar 정보를 볼 수 있다.

![Tech Radar 플러그인 UI](../assets/architecture-overview/tech-radar-plugin.png)

<a id="service-backend-plugins"></a>

### 서비스 백엔드 플러그인

서비스 백엔드 플러그인은 Backstage를 운영하는 조직의 관할 안에 있는 서비스에 API 요청을 보낸다.

예를 들어 Lighthouse 플러그인은 [lighthouse-audit-service](https://github.com/spotify/lighthouse-audit-service)에 요청을 보낸다. `lighthouse-audit-service`는 Google의 [Lighthouse 라이브러리](https://github.com/GoogleChrome/lighthouse/) 사본을 실행하고 결과를 PostgreSQL 데이터베이스에 저장하는 마이크로서비스다.

Lighthouse 플러그인은 프론트엔드에 추가한다. lighthouse-audit-service 컨테이너는 이미 Docker Hub에 공개되어 있으며, 다음 명령으로 내려받아 실행할 수 있다.

```bash
docker run spotify/lighthouse-audit-service:latest
```

> **참고:**  
> 다음 다이어그램은 지정한 플러그인을 추가하면서 달라지는 부분을 강조하려고 프론트엔드와 백엔드의 상세 내용은 보여 주지 않는다.

![마이크로서비스와 데이터베이스에 연결된 Lighthouse 플러그인 백엔드](../assets/architecture-overview/simplified-service-based-plugin-architecture.jpeg)

Backstage의 소프트웨어 카탈로그도 서비스 백엔드 플러그인의 또 다른 예다. Backstage 백엔드 서비스에서 서비스 목록, 즉 "엔티티"를 가져와 사용자에게 표로 보여 준다.

<a id="third-party-backend-plugins"></a>

### 서드파티 백엔드 플러그인

서드파티 백엔드 플러그인은 서비스 백엔드 플러그인과 비슷하다. 주된 차이는 플러그인을 뒷받침하는 서비스가 Backstage를 호스팅하는 회사의 생태계 밖에서 호스팅된다는 점이다.

CircleCI 플러그인이 서드파티 백엔드 플러그인의 예다. CircleCI는 Backstage를 전혀 몰라도 쓸 수 있는 SaaS 서비스다. Backstage 플러그인은 CircleCI의 API를 사용해 콘텐츠를 표시한다.

사용자의 브라우저에서 CircleCI로 가는 요청은 Backstage가 제공하는 프록시 서비스를 거친다. 그렇지 않으면 <https://example.com>에서 제공되는 브라우저 페이지가 <https://circleci.com>에 호스팅된 리소스를 가져오지 못하게 막는 교차 출처 리소스 공유(CORS) 정책 때문에 요청이 차단된다.

> **참고:**
> 다음 다이어그램은 지정한 플러그인을 추가하면서 달라지는 부분을 강조하려고 프론트엔드와 백엔드의 상세 내용은 보여 주지 않는다.

![프록시를 거쳐 SaaS인 CircleCI와 통신하는 CircleCI 플러그인](../assets/architecture-overview/simplified-third-party-plugin-architecture.jpeg)

<a id="package-architecture"></a>

## 패키지 아키텍처

Backstage는 라이브러리 배포와 프로젝트 안의 코드 구조화 모두에서 NPM 패키지에 크게 의존한다. Backstage 프로젝트를 어떻게 구성할지는 직접 정하지만, 따르기를 권장하는 확립된 패턴이 있다. 이 패턴은 탄탄한 프로젝트 구조를 만드는 데 도움이 되고, 서로 다른 Backstage 프로젝트 사이에 익숙함도 준다.

다음 다이어그램은 Backstage의 패키지 아키텍처를 개괄한다. 개별 플러그인과 그 플러그인이 담을 수 있는 모든 패키지의 관점에서 그렸으며, 이는 더 굵은 테두리와 이탤릭체로 표시했다. 플러그인을 둘러싼 것은 플러그인이 가질 수 있는 여러 인터페이스 지점인 서로 다른 패키지 그룹이다. 간결함을 위해 패키지를 생략했으므로 모든 라이브러리 패키지 목록이 완전하지는 않다.

![패키지 아키텍처](../assets/architecture-overview/package-architecture.drawio.svg)

### 개요

위 다이어그램의 화살표는 대상 패키지의 코드에 대한 런타임 의존성을 나타낸다. 이 엄격한 의존성 그래프는 런타임 `dependencies`에만 적용되며, 테스트 목적의 `devDependencies`는 이 표의 규칙을 어길 수 있다. 프론트엔드, 백엔드, 아이소모픽 패키지 모음에 의존함을 보여 주는 화살표도 있지만, 이 의존성 역시 왼쪽 아래에 표시된 중요한 호환성 규칙을 따라야 한다.

`app`과 `backend` 패키지는 Backstage 프로젝트의 진입점이다. `app` 패키지는 프론트엔드 플러그인 모음을 한데 모아 조직에 맞게 사용자 정의하는 프론트엔드 애플리케이션이고, `backend` 패키지는 Backstage 애플리케이션을 구동하는 백엔드 서비스다. 프로젝트 안에 이 패키지들의 인스턴스가 둘 이상 있을 수 있다는 점도 알아 둘 만하다. 특히 `backend` 패키지는 더 적은 플러그인 모음으로 각자의 목적을 수행하는 더 작은 배포 단위로 나누면 이점이 있다.

### 플러그인 패키지

일반적인 플러그인은 최대 다섯 개의 패키지, 즉 프론트엔드 패키지 두 개, 백엔드 패키지 두 개, 아이소모픽 패키지 한 개로 이루어진다. 플러그인 안의 모든 패키지는 공통 접두사를 공유해야 한다. 보통 `@<scope>/plugin-<plugin-id>` 형태이지만 `backstage-plugin-<plugin-id>`나 `@<scope>/backstage-plugin-<plugin-id>` 같은 대안도 유효하다. 이 접두사와 함께 각 패키지는 역할을 나타내는 고유한 접미사를 가진다. 이 다섯 개의 플러그인 패키지 외에도 플러그인은 선택 기능을 활성화하려고 설치할 수 있는 프론트엔드·백엔드 모듈을 추가로 둘 수 있다. 접미사와 역할의 전체 목록은 [플러그인 패키지 구조 ADR](../architecture-decisions/adr011-plugin-package-structure.md)을 참고한다.

`-react`, `-common`, `-node` 플러그인 패키지는 함께 플러그인의 외부 라이브러리를 이룬다. 플러그인 라이브러리 덕분에 다른 플러그인이 해당 플러그인 위에 구축하고 확장할 수 있으며, 마찬가지로 해당 플러그인도 다른 플러그인에 의존하고 확장할 수 있다. 따라서 여러 플러그인의 의존성으로 여러 버전이 섞여 설치될 수 있으므로, 플러그인 라이브러리 패키지는 자신의 중복 설치를 허용하는 것이 좋다. 플러그인이 다른 플러그인의 비라이브러리 패키지를 직접 import하는 것도 금지된다. 플러그인 사이의 모든 통신은 라이브러리와 애플리케이션 자체를 통해 처리해야 한다.

### 프론트엔드 패키지

프론트엔드 패키지는 두 개의 주요 그룹으로 나뉜다. 첫 번째는 "Frontend App Core"로, `app` 패키지만 사용하는 패키지 집합이다. 이 패키지는 앱의 핵심 구조를 세우는 데 도움이 되고, 플러그인 라이브러리가 의존하는 기반도 제공한다.

두 번째 그룹은 나머지 공유 패키지이며, "Frontend Plugin Core"와 "Frontend Libraries"로 다시 나뉜다. 코어 패키지는 특히 안정적이라고 여겨지며 프론트엔드 프레임워크의 핵심을 이룬다. 가장 중요한 역할은 각 플러그인의 경계를 만들고, 플러그인 모음을 실행 중인 애플리케이션으로 결합하도록 돕는 도구 모음을 제공하는 것이다. 나머지 프론트엔드 패키지는 플러그인을 만드는 구성 요소 역할을 하는, 더 전통적인 라이브러리다.

### 백엔드 패키지

백엔드 라이브러리 패키지는 현재 프론트엔드 패키지와 비슷한 플러그인 아키텍처를 공유하지 않는다. 대신 백엔드 서비스를 만드는 데 도움이 되는 구성 요소와 패턴의 모음일 뿐이다. 다만 앞으로 바뀔 가능성이 높다.

### 공통 패키지

공통 패키지는 사실상 다른 모든 패키지가 의존하는 패키지다. 훨씬 적은 수의 패키지이지만 매우 널리 퍼져 있다. 공통 패키지는 아이소모픽이어서 프론트엔드와 백엔드 양쪽에서 실행되어야 하므로, 프론트엔드나 백엔드 패키지에 의존하는 것이 절대 허용되지 않는다.

Backstage CLI는 별도의 범주에 속하며 사실상 다른 모든 패키지가 이에 의존한다. 그러나 그 자체로는 라이브러리가 아니며 항상 개발 의존성으로만 사용해야 한다.

### 코드를 둘 위치 정하기

플러그인 코드를 어디에 둘지 정하기 어려울 때가 있다. 예를 들어 `-backend` 플러그인 패키지에 바로 두어야 할지, `-node` 패키지에 두어야 할지 고민할 수 있다. 일반적인 지침으로, 코드의 노출을 가능한 한 낮게 유지해야 한다. 공개 API일 필요가 없다면 공개하지 않는 것이 가장 좋다. 다른 플러그인이 쓸 필요가 없다면 플러그인 패키지에 그대로 둔다.

다음 차트는 코드를 둘 위치를 정하는 데 도움이 된다.

```mermaid
flowchart TD
  accTitle: Package placement decision
  accDescr: Decision flow for choosing which plugin package should contain new code.
  start["In what plugin package should I put my code?"] --> public{"Is the new addition public API?<br/>i.e. exported from the package"}
  public -- No --> local["Put it in the package<br/>that uses it"]
  public -- Yes --> audience{"Is the export supposed<br/>to be used by other plugins or just app/backend packages?"}
  audience -- "Only app/backend" --> plugin["Put it in the frontend or backend plugin package"]
  audience -- "Yes, used by other plugins" --> environments{"Should the export be<br/>usable by both Node.js and browser packages?"}
  environments -- No --> split["Put frontend exports in &lt;plugin&gt;-react, and backend exports in &lt;plugin&gt;-node"]
  environments -- Yes --> common["Add it to &lt;plugin&gt;-common, but be sure to support both Node.js and web environments"]
```

<a id="cache"></a>

## 캐시

Backstage 백엔드와 내장 플러그인은 성능이나 안정성을 높이는 수단으로 캐시 저장소도 활용할 수 있다. 데이터베이스를 지원하는 방식과 비슷하게, 플러그인은 논리적으로 분리된 캐시 커넥션을 받으며 이는 내부적으로 [Keyv](https://github.com/lukechilds/keyv)가 구동한다.

이 글을 쓰는 시점에 Backstage는 다음 다섯 가지 캐시 저장소 중 하나를 사용하도록 설정할 수 있다.

- `memory`
- `memcache`
- `redis`
- `valkey`
- `infinispan`

`memory`는 주로 로컬 개발에 쓰며, 프로덕션 배포에서는 다른 캐시 저장소 중 하나를 사용하기를 권장한다. Backstage 인스턴스에 맞는 캐시 저장소는 자체 런타임 제약과 실행 중인 플러그인이 요구하는 제약에 따라 달라진다.

### 캐시에 memory 사용

```yaml
backend:
  cache:
    store: memory
```

### 캐시에 memcache 사용

```yaml
backend:
  cache:
    store: memcache
    connection: user:pass@cache.example.com:11211
```

### 캐시에 Redis 사용

```yaml
backend:
  cache:
    store: redis
    connection: redis://user:pass@cache.example.com:6379
```

### 캐시에 Infinispan 사용

#### 최소 설정

- 기본값이며 `authentication`이 없고, 이름이 `cache`인 캐시와 호스트 `127.0.0.1:11222`를 기대한다.

```yaml
backend:
  cache:
    store: infinispan
```

#### 확장 설정

- Redis와 달리 Infinispan은 캐시를 대신 만들어 주지 **않는다**. 여기서 설정하기 전에 Infinispan 서버에 캐시를 설정해 두었다고 가정한다.
- 백업 클러스터 지원을 포함한 전체 설정 항목은 <https://docs.jboss.org/infinispan/hotrod-clients/javascript/1.0/apidocs/module-infinispan.html>에서 볼 수 있다.

```yaml
backend:
  cache:
    store: infinispan
    infinispan:
      servers:
        - host: 127.0.0.1
          port: 11222
      cacheName: backstage-cache
      mediaType: application/json
      authentication:
        enabled: true
        userName: yourusername
        password: yourpassword
        saslMechanism: PLAIN
```

다른 캐시 저장소를 지원하는 기여를 환영한다!
