---
title: 용어집
description: Backstage에서 쓰는 용어, 약어, 표현과 그 설명 목록.
---

<a id="access-token"></a>

## 액세스 토큰(Access Token)

최종 사용자의 실제 아이덴티티를 드러내지 않으면서 사용자를 대신해 리소스에 접근할 권한을 나타내는 [토큰](#token)이다. 보통 만료 시간이 짧고 [스코프](#scope) 집합으로 제한된다. [OAuth](#oauth) 프로토콜의 일부이며 자세한 내용은 [OAuth 문서](https://oauth.net/2/access-tokens/)를 참고한다.

<a id="administrator"></a>

## 관리자(Administrator)

조직의 Backstage [앱](#app)을 설치, 설정, 유지 관리하는 담당자다. [사용자 역할](#user-role)의 하나다.

<a id="api"></a>

## API

정의된 규칙, 프로토콜, 도구로 이루어진 소프트웨어 인터페이스로, 두 애플리케이션이나 [컴포넌트](#component-catalog-plugin)가 서로 데이터나 기능을 주고받을 수 있게 한다.

API는 대규모 소프트웨어 생태계를 효율적으로 확장하게 해 주는 핵심 추상화다. Backstage 모델에서 API는 일급 시민이며, 생태계 전반의 기존 기능을 찾는 주된 수단이다. [Backstage 시스템 모델](https://backstage.io/docs/features/software-catalog/system-model/#api)을 참고한다.

<a id="app"></a>

## 앱(App)

설치된 Backstage 인스턴스다. 앱은 한 명의 개발자나 개발 그룹을 위한 로컬 앱일 수도 있고, 기업 전체가 쓰는 조직 앱일 수도 있다.

<a id="authentication"></a>

## 인증(Authentication)

리소스, 시스템, 네트워크에 접근하려는 사용자, 시스템, 엔티티의 아이덴티티를 확인하는 과정이다. "당신은 주장하는 그 사람이 맞는가?"라는 질문에 답한다. 자세한 내용은 [위키백과 문서](https://en.wikipedia.org/wiki/Authentication)를 참고한다.

<a id="authorization"></a>

## 인가(Authorization)

인증된 사용자나 시스템이 시스템, 애플리케이션, 리소스 안에서 어떤 작업을 수행할 수 있는지 결정하는 과정이다. 인증 다음에 오며 "무엇에 접근하거나 무엇을 할 수 있는가?"라는 질문에 답한다. 사용자에게 특정 권한, 접근 권한, 역할을 부여하는 일이 여기에 포함된다. 자세한 내용은 [위키백과 문서](https://en.wikipedia.org/wiki/Authorization)를 참고한다.

<a id="authorization-code-grant"></a>

## 인가 코드 그랜트(Authorization Code Grant)

[코드 그랜트](#code-grant)를 참고한다.

<a id="backstage"></a>

## Backstage

1. [개발자 포털](#developer-portal)을 만들고 배포하기 위한 오픈 소스 프레임워크다. 원래 Spotify에서 만들었다. Backstage는 [Cloud Native Computing Foundation](#cloud-native-computing-foundation-aka-cncf)의 인큐베이션 단계 오픈 소스 프로젝트다.

2. [Backstage 프레임워크](#backstage-framework).

<a id="backstage-framework"></a>

## Backstage 프레임워크(Backstage Framework)

Backstage [플러그인](#plugin)이 올라가는 실제 프레임워크다. 이 프레임워크는 프론트엔드와 백엔드에 걸쳐 있으며 선언적 통합, 설정 읽기, 데이터베이스 관리 같은 코어 기능을 포함한다.

<a id="bundle"></a>

## 번들(Bundle)

1. [배포 아티팩트](#deployment-artifacts)의 모음.

2. 번들링 과정의 결과물로, [패키지](#package) 모음을 하나의 [배포 아티팩트](#deployment-artifacts) 모음으로 만든 것.

<a id="catalog"></a>

## 카탈로그(Catalog)

[소프트웨어 카탈로그](#software-catalog)를 참고한다.

<a id="cloud-native-computing"></a>

## 클라우드 네이티브 컴퓨팅(Cloud Native Computing)

"조직이 퍼블릭, 프라이빗, 하이브리드 클라우드 같은 현대적이고 동적인 환경에서 확장 가능한 애플리케이션을 만들고 실행할 수 있게 하는" 기술 모음이다. "컨테이너, 서비스 메시, 마이크로서비스, 불변 인프라, 선언적 API가 이 접근 방식의 대표 사례다." ([CNCF Cloud Native Definition v1.1](https://github.com/cncf/toc/blob/main/DEFINITION.md))

<a id="cloud-native-computing-foundation-aka-cncf"></a>

## Cloud Native Computing Foundation(CNCF)

[클라우드 네이티브 컴퓨팅](#cloud-native-computing)의 확산과 발전을 위해 활동하는 재단이다. Cloud Native Computing Foundation(CNCF)의 사명은 "클라우드 네이티브 컴퓨팅을 어디에서나 쓰게 만드는 것"이다([CNCF Charter](https://github.com/cncf/foundation/blob/main/charter.md)).

CNCF는 [Linux Foundation](https://www.linuxfoundation.org/)의 일부다.

<a id="code-grant"></a>

## 코드 그랜트(Code Grant)

[OAuth 2.0](https://oauth.net/2/)에서 사용자가 애플리케이션에 자신의 리소스 접근을 허용한 뒤 애플리케이션이 [인가 코드](#authorization-code-grant)를 받는 과정을 가리킨다. 이 코드는 [액세스 토큰](#access-token)과, 경우에 따라 [리프레시 토큰](#refresh-token)으로 교환되며, 애플리케이션은 이 토큰으로 사용자를 대신해 사용자의 데이터에 접근한다. 애플리케이션이 사용자의 자격 증명을 직접 다루지 않고도 보호된 리소스에 접근하는 안전한 방법이다. 자세한 내용은 [OAuth 문서](https://oauth.net/2/grant-types/authorization-code/)를 참고한다.

<a id="collator-search-plugin"></a>

## 콜레이터(collator) (검색 플러그인)

특정 규칙 집합에 따라 데이터를 정렬하거나 인덱싱하는 Backstage의 특화된 컴포넌트다. Backstage 검색에서 콜레이터는 검색 가능한 대상을 정의하는 데 쓴다. 구체적으로, 최소 필드 집합(문서 제목, 로케이션, 텍스트 포함)을 갖추되 콜레이터가 정의하는 다른 필드도 담을 수 있는 문서의 읽기 가능한 오브젝트 스트림이다. 콜레이터 하나는 특정 유형의 문서를 정의하고 수집하는 일을 맡는다.

Backstage에는 카탈로그와 TechDocs용 "기본" 콜레이터가 포함되어 있어, 바로 쓰면서 Backstage 전반을 빠르게 검색할 수 있다. 더 많은 콜레이터는 Backstage 커뮤니티에서 받을 수 있다. 자세한 내용은 [콜레이터](https://backstage.io/docs/features/search/collators)를 참고한다.

<a id="component-catalog-plugin"></a>

## 컴포넌트(Component) (카탈로그 플러그인)

1. 특정 기능을 캡슐화한, 모듈식이고 독립적이며 재사용할 수 있는 소프트웨어 기반 단위. 인터페이스가 명확하게 정의되어 있고 의존성이 명시적으로 지정되며, 다른 컴포넌트와 통합되어 더 큰 소프트웨어 시스템을 이루도록 설계된다.

2. Backstage가 [소프트웨어 카탈로그](#software-catalog)에서 관리하는 소프트웨어 제품. 컴포넌트는 서비스, 웹사이트, 라이브러리, 데이터 파이프라인 등 하나의 엔티티로 관리되는 모든 소프트웨어 아티팩트가 될 수 있다.

Backstage 컴포넌트는 다른 컴포넌트가 사용할 [API](#api)를 구현할 수 있다. 반대로 다른 컴포넌트가 구현한 API를 사용하거나, 런타임에 연결되는 컴포넌트나 리소스에 직접 의존할 수도 있다.

[Backstage 시스템 모델](https://backstage.io/docs/features/software-catalog/system-model#component)을 참고한다.

<a id="condition-permission-plugin"></a>

## 조건(Condition) (권한 플러그인)

권한 플러그인에서 사용자가 엔티티에 작업을 수행할 권한을 얻으려면 충족해야 하는, 엔티티를 대상으로 평가하는 기준이다. `isOwner`나 `hasRole` 같은 예가 있다.

<a id="conditional-decision-permission-plugin"></a>

## 조건부 결정(Conditional Decision) (권한 플러그인)

권한 플러그인에서 흔히 쓰는 [결정](#policy-decision-permission-plugin) 방식으로, 사용자별로 실시간 조건(프레디킷)을 평가해 [리소스](#resource-permission-plugin)에 대한 접근이나 작업을 결정한다. 이를 통해 매우 세밀하고 맥락을 인식하는 제어가 가능하다. [조건부 결정](https://backstage.io/docs/permissions/concepts/#conditional-decisions)을 참고한다.

<a id="contributor"></a>

## 기여자(Contributor)

Backstage 같은 오픈 소스 제품을 개선하도록 돕는 자원봉사자다. 코딩, 테스트, 기술 문서 작성, 사용자 지원 등의 활동이 여기에 포함된다. [사용자 역할](#user-role)의 하나다.

<a id="declarative-integration"></a>

## 선언적 통합(Declarative Integration)

Backstage 프론트엔드 플러그인의 새 패러다임으로, 완전한 React 페이지를 호스팅하는 대신 설정 파일에서 정의할 수 있게 한다. [프론트엔드 시스템](https://backstage.io/docs/frontend-system)을 참고한다.

<a id="decorator-search-plugin"></a>

## 데코레이터(Decorator) (검색 플러그인)

인덱싱 과정에서 동작하는 변환 스트림으로, [콜레이터](#collator-search-plugin)(읽기 스트림)와 인덱서(쓰기 스트림) 사이에 위치한다. 문서 데코레이터는 검색 인덱스에 쓸 문서를 준비하는 동안 메타데이터를 추가, 제거, 필터링하거나 새 문서를 주입해 문서를 수정하는 데 쓴다.

예를 들어 [소프트웨어 카탈로그](#software-catalog)는 소프트웨어 엔티티를 알지만 사용량이나 품질은 추적하지 않을 수 있다. 데코레이터가 이런 추가 메타데이터를 더하면, 이를 검색 결과의 가중치 조정이나 Backstage 인스턴스의 검색 경험 개선에 쓸 수 있다.

<a id="deployment-artifacts"></a>

## 배포 아티팩트(Deployment Artifacts)

런타임에 배포하는 데 필요한 모든 정보가 담긴 실행 파일이나 [패키지](#package) 파일이다. 배포 아티팩트는 [패키지 레지스트리](#package-registry)에 호스팅할 수 있다.

<a id="developer"></a>

## 개발자(Developer)

1. 소프트웨어 애플리케이션과 시스템을 설계, 빌드, 테스트, 배포, 유지 관리하는 전문가. 개발자는 아이디어나 요구 사항을 동작하는 디지털 제품으로 바꾼다.

2. Backstage [앱](#app)을 만들거나 수정하거나 사용하는 사람으로 정의되는 [사용자 역할](#user-role). 실제 소프트웨어 개발자일 수도 있고 아닐 수도 있다.

<a id="developer-portal"></a>

## 개발자 포털(Developer Portal)

1. 조직 안에서 소프트웨어 제품을 효과적으로 빌드, 통합, 배포, 관리하는 데 필요한 모든 리소스, 도구, 문서, 정보를 개발자에게 제공하는 중앙 집중식 셀프 서비스 인터페이스.

2. Backstage는 개발자 포털의 구체적인 사례로, 조직의 소프트웨어 프로젝트 개발과 유지 관리를 간소화하는 사용자 인터페이스와 데이터베이스를 갖춘 중앙 시스템으로 설계되었다. 조직의 서비스, 웹사이트, 모바일 기능, 라이브러리 등 소프트웨어 컴포넌트에 대한 접근을 한곳에 모아 정리하는 강력한 [소프트웨어 카탈로그](#software-catalog)를 제공한다. 새 프로젝트와 컴포넌트 생성을 간소화하는 [소프트웨어 템플릿](#software-templates)도 포함한다.

Backstage는 개발자 포털이면서, 새로운 사용자 정의 개발자 포털을 만들기 위한 플러그인 기반 프레임워크다.

<a id="document-search-plugin"></a>

## 문서(Document) (검색 플러그인)

1. 보존과 전달을 목적으로 어떤 매체에 기록된 정보나 데이터.

2. 찾아서 가져올 수 있는 정보나 데이터의 추상적 표현. 검색에서 문서는 소프트웨어 엔티티, TechDocs 페이지, 그 밖에 인덱싱되는 모든 유형의 데이터를 나타낼 수 있다. Backstage에서 문서는 최소한 제목, 본문(핵심 텍스트 콘텐츠), 로케이션(원본을 가리키는 URL 등)을 포함해야 하는 메타데이터 필드로 구성된다.

<a id="domain"></a>

## 도메인(Domain)

1. 용어, 도메인 모델, 메트릭, KPI, 비즈니스 목적, 문서를 공유하는 시스템의 모음. 즉 바운디드 컨텍스트를 이룬다.

2. 보통 `google.com`이나 `example.store`처럼 인터넷에서 웹사이트, 이메일 서버 등의 리소스를 식별하는 고유하고 사람이 읽을 수 있는 주소. 좁게는 마지막 점 뒤에 오는 웹 주소 부분인 최상위 도메인(TLD)을 가리킬 수 있다. `.com`이나 `.org`가 그 예이고, `.us`나 `.uk` 같은 국가 코드, `.gov`나 `.edu` 같은 후원 TLD도 있다.

3. 시스템이나 엔티티를 비즈니스 단위와 연결하는 영역. [시스템 모델](https://backstage.io/docs/features/software-catalog/system-model/)의 [Domain](https://backstage.io/docs/features/software-catalog/system-model/#domain)을 참고한다.

<a id="entity"></a>

## 엔티티(Entity)

1. 별개의 독립된 단위로 존재하는 것. 존재는 실제적이거나 추상적일 수 있고, 물리적이거나 개념적일 수 있으며, 지속적이거나 일시적일 수 있다.

2. Backstage [소프트웨어 카탈로그](#software-catalog)에 카탈로그로 등록되는 대상. 엔티티는 [kind](#kind), [네임스페이스](#namespace-catalog-plugin), 이름의 고유한 조합으로 식별한다. 관련 핵심 개념과 처리 방식은 [엔티티의 일생](https://backstage.io/docs/features/software-catalog/life-of-an-entity)을 참고한다.

<a id="evaluator"></a>

## 평가자(Evaluator)

Backstage가 자기 조직과 요구에 맞는 솔루션인지 평가하는 사람이다. 배포 전 [유스케이스](#use-case)가 있는 유일한 [사용자 역할](#user-role)이다.

<a id="id-token"></a>

## ID 토큰(ID Token)

인증 과정에서 쓰는 보안 토큰으로, 주로 [OpenID Connect(OIDC) 표준](#openid-connect-aka-oidc)에서 정의한다. 주된 목적은 아이덴티티 프로바이더가 사용자를 인증했음을 증명하는 것이다. [JSON Web Token](#json-web-token-aka-jwt)을 참고한다.

<a id="index-search-plugin"></a>

## 인덱스(Index) (검색 플러그인)

검색 엔진이 개발자 포털 안에서 관련 정보를 빠르게 찾는 데 쓰는 [문서](#document-search-plugin)의 모음이다. 전체 데이터셋을 훑지 않고도 문서를 빠르게 찾을 수 있게 하는 조회 테이블이라고 보면 된다.

<a id="indexer-search-plugin"></a>

## 인덱서(Indexer) (검색 플러그인)

Backstage 검색 플랫폼에서 _인덱서_ 는 개발자가 보통 직접 다루는 컴포넌트나 개념이 아니다. 처리된 문서를 받아 선택한 검색 엔진의 인덱스에 추가하는 전체 과정, 즉 검색 백엔드 안의 _쓰기 스트림_ 을 가리킨다.

Backstage에서 _인덱서_ 를 이해하려면 검색 시스템으로 데이터가 흐르는 과정을 아는 것이 좋다.

1. [콜레이터](#collator-search-plugin)가 특정 소스에서 원시 데이터를 읽어 [문서](#document-search-plugin) 스트림으로 변환한다. 각 문서는 검색 플랫폼이 이해하는 형식(예: 제목, 텍스트, 로케이션 필드와 그 밖의 메타데이터)으로 만들어진다.

2. 문서 스트림이 콜레이터에서 흘러나오면 [데코레이터](#decorator-search-plugin)가 가로챌 수 있다. 데코레이터는 문서의 필드를 추가, 제거, 수정해 원래 콜레이터에는 없던 맥락(예: 카탈로그의 소유권 정보를 TechDocs 문서에 추가)으로 문서를 보강할 수 있다. 이 과정은 선택 사항이다.

3. 선택적인 데코레이션을 거친 뒤, 완성된 검색 문서 스트림이 검색 엔진의 인덱스에 기록된다. _인덱서_ 라는 용어가 암묵적으로 가리키는 것이 이 부분이다. 구조화된 문서를 받아 선택한 검색 엔진(Lunr, PostgreSQL, Elasticsearch 등)에 넣어 검색 가능하게 만드는 기능이다.

Backstage의 `plugin-search-backend-node` 패키지가 이 전체 인덱싱 과정을 조율한다. 콜레이터, 데코레이터, 특정 검색 엔진과의 커넥션, 인덱싱 태스크가 실행되는 시점의 스케줄링을 관리한다.

<a id="integrator"></a>

## 통합 담당자(Integrator)

1. Backstage가 다른 소프트웨어 시스템과 상호 운용되도록 하는 플러그인을 하나 이상 개발하는 사람. [사용자 역할](#user-role)의 하나다.

2. Backstage와 통합되는 소프트웨어를 개발하는 사람을 가리킬 수도 있다.

<a id="json-web-token-aka-jwt"></a>

## JSON Web Token(JWT)

당사자 사이에 정보를 JSON 오브젝트로 안전하게 전송하기 위한, 널리 쓰이고 간결하며 자기 완결적인 오픈 표준이다. 사용자의 아이덴티티([인증](#authentication))와 권한([인가](#authorization))을 확인하는 데 흔히 쓴다. 각 JWT는 점으로 구분된 헤더, 페이로드, 디지털 서명으로 구성된다. JWT는 암호화되는 경우가 많고, 무결성을 위해 항상 서명된다.

이 표준은 [OpenID Connect](#openid-connect-aka-oidc)의 핵심 구성 요소다. 자세한 내용은 [위키백과 문서](https://en.wikipedia.org/wiki/JSON_Web_Token)를 참고한다.

<a id="kind"></a>

## Kind

Backstage 소프트웨어 카탈로그에서 [엔티티](#entity)를 분류하는 값이다. 예를 들어 _service_, _database_, _team_ 이 있다. 고유성을 위한 중요한 개념인 [kind|네임스페이스|이름 3요소](#kind-namespace-name-triplet)의 한 요소다.

<a id="kind-namespace-name-triplet"></a>

## Kind|네임스페이스|이름 3요소(Kind|namespace|name triplet)

[소프트웨어 카탈로그](#software-catalog) 엔티티의 기본 참조다. 사람이 읽을 수 있으며 Backstage 인스턴스 전체에서 고유해야 한다.

<a id="kubernetes-backstage-plugin"></a>

## 쿠버네티스(Kubernetes) (Backstage 플러그인)

서비스 소유자 관점에서 쿠버네티스 리소스를 볼 수 있게 하는 Backstage 코어 플러그인이다.

<a id="kubernetes-cncf-project"></a>

## 쿠버네티스(Kubernetes) (CNCF 프로젝트)

쿠버네티스(K8s)는 컨테이너화된 애플리케이션의 배포, 스케일링, 관리를 자동화하는 오픈 소스 플랫폼이다. 원래 Google에서 프로덕션 워크로드를 관리하려고 개발했고, 이후 오픈 소스 지원과 유지 관리를 위해 [Cloud Native Computing Foundation(CNCF)](#cloud-native-computing-foundation-aka-cncf)에 기부되었다.

[공식 웹사이트](https://kubernetes.io/)에 따르면 쿠버네티스는 롤아웃, 롤백, 로드 밸런싱을 자동으로 처리한다. 스토리지 시스템을 마운트하고, 리소스 요구 사항과 그 밖의 제약에 따라 컨테이너를 동적으로 할당하며, 배치 실행을 관리하고, 충돌한 컨테이너를 재시작하는 등의 일을 한다. 더 자세한 정보는 위키백과의 [쿠버네티스 문서](https://en.wikipedia.org/wiki/Kubernetes)를 참고한다.

<a id="local-package"></a>

## 로컬 패키지(Local Package)

[모노레포](#monorepo) 안에 있는 [패키지](#package) 중 하나다. 패키지는 [패키지 레지스트리](#package-registry)에 게시될 수도 있고 아닐 수도 있다.

<a id="monorepo"></a>

## 모노레포(Monorepo)

1. 조직에 속한 모든 프로젝트처럼 서로 관련된 소프트웨어 프로젝트 모음을 담은 단일 리포지터리.

2. 하나의 프로젝트 안에 여러 [패키지](#package)가 있고 패키지끼리 로컬 의존성을 가질 수 있는 프로젝트 구조. [yarn 워크스페이스](https://classic.yarnpkg.com/en/docs/workspaces/) 같은 도구로 구현하는 경우가 많다.

<a id="name"></a>

## 이름(Name)

작성 예정. 고유성을 위한 중요한 개념인 [kind|네임스페이스|이름 3요소](#kind-namespace-name-triplet)의 한 요소다.

<a id="namespace-catalog-plugin"></a>

## 네임스페이스(Namespace) (카탈로그 플러그인)

[엔티티](#entity)를 정리하는 데 쓸 수 있는 선택적 속성이다. 고유성을 위한 중요한 개념인 [kind|네임스페이스|이름 3요소](#kind-namespace-name-triplet)의 한 요소다.

<a id="oauth"></a>

## OAuth

산업 표준 인가 프레임워크인 [OAuth 2.0](https://oauth.net/2/)을 가리킨다. 웹사이트나 애플리케이션("클라이언트")이 사용자("리소스 소유자")를 대신해 다른 서비스("리소스 서버")의 보호된 리소스(사용자 데이터나 기능 등)에 접근할 수 있게 하며, 이때 사용자의 로그인 자격 증명을 클라이언트 애플리케이션과 공유하지 않는다.

OAuth 2.0과 그 위에 구축된 [OIDC](#openid-connect-aka-oidc)에 대한 설명은 [OAuth 2.0 설명](https://connect2id.com/learn/oauth-2)을 참고한다.

<a id="objective"></a>

## 목표(Objective)

Backstage를 사용하는 [사용자 역할](#user-role)의 상위 수준 목표다. 예를 들어 [관리자](#administrator) 사용자 역할의 목표에는 Backstage 인스턴스([앱](#app)) 유지 관리, 플러그인을 통한 기능 추가와 업데이트, 문제 해결이 있다.

<a id="offline-access"></a>

## 오프라인 액세스(Offline Access)

[리프레시 토큰](#refresh-token)과 [액세스 토큰](#access-token)을 모두 발급하는 [OAuth 2.0](https://oauth.net/2/) 플로우다. 리프레시 토큰은 만료 기간이 길거나 만료되지 않으며, 나중에 액세스 토큰을 더 요청하는 데 쓸 수 있다. 이렇게 하면 사용자가 토큰 발급자와 "오프라인" 상태가 되어도, 사용자의 추가 직접 조작 없이 나중에 토큰을 더 요청할 수 있다.

<a id="openid-connect-aka-oidc"></a>

## OpenID Connect(OIDC)

인증을 표준화하는 [OAuth 2.0](https://oauth.net/2/) 위의 계층이다. 자세한 내용은 [위키백과 문서](https://en.wikipedia.org/wiki/OpenID_Connect)를 참고한다.

<a id="oss"></a>

## OSS

오픈 소스 소프트웨어(Open source software).

<a id="package"></a>

## 패키지(Package)

1. 소프트웨어(또는 관련 소프트웨어 그룹)를 쉽게 설치, 관리, 사용할 수 있게 하는 실행 파일, 라이브러리, 설정 파일, 메타데이터, 그 밖의 필수 구성 요소를 묶은 모음. 모든 의존성을 포함하거나 쉽게 해결할 수 있게 하여 설치를 단순화하고, 무결성 검사를 제공하며, 쉬운 업그레이드와 제거를 가능하게 하는 표준화된 소프트웨어 배포 형식이다.

2. Node.js 생태계의 패키지. [패키지 레지스트리](#package-registry)에 게시되는 경우가 많다.

<a id="package-registry"></a>

## 패키지 레지스트리(Package Registry)

[패키지](#package)를 호스팅하는 서비스다. 가장 대표적인 예는 [NPM](https://www.npmjs.com/)이다.

<a id="package-role"></a>

## 패키지 역할(Package Role)

패키지에 선언된 역할이다. [패키지 역할](https://backstage.io/docs/tooling/cli/build-system#package-roles)을 참고한다.

<a id="permission"></a>

## 권한(Permission)

사용자, 그룹, 시스템 프로세스가 특정 리소스에서 수행할 수 있는 접근 수준과 작업 유형을 정의하는 구체적인 규칙이나 설정이다. 권한은 인가의 핵심 구성 요소로, 인증을 마친 뒤 "무엇을 할 수 있는지"를 결정한다. 권한은 오브젝트나 리소스의 속성이다. [특권](#privileges)(Privilege)과 밀접하게 관련되며 두 용어는 흔히 혼용된다.

<a id="permission-permission-plugin"></a>

## 권한(Permission) (권한 플러그인)

1. 특정 사용자만 작업을 할 수 있도록 제한하는 Backstage 코어 플러그인이자 프레임워크.

2. 지정한 조건 집합이 존재할 때 사용자가 특정 [리소스](#resource-permission-plugin)나 리소스 집합에 접근할 수 있는지 결정하는 규칙.

기본적으로 Backstage 엔드포인트는 보호되지 않으며, 모든 사용자가 모든 리소스에서 모든 작업을 할 수 있다. 권한 프레임워크는 통합 담당자가 어떤 사용자가 어떤 리소스와 작업에 접근할 수 있는지 정확히 지정하는 규칙을 설정할 수 있게 해 이 문제를 해결한다. 이 프레임워크에서 _권한_ 은 고유한 이름이 붙은 규칙(또는 _조건_) 집합과 그 평가에 따라 반환할 결과다.

엔티티가 시스템에 속하지 않으면 `false`를 반환하는 권한 규칙이 한 예다. 이때 엔티티와 시스템은 규칙에 설정된 값이다(예제는 [사용자 정의 권한 규칙 정의](https://backstage.io/docs/permissions/custom-rules)를 참고한다).

자세한 내용은 권한 [개요](https://backstage.io/docs/permissions/overview)와 [개념](https://backstage.io/docs/permissions/concepts/)을 참고한다.

<a id="persona-use-cases"></a>

## 페르소나(Persona) (유스케이스)

[사용자 역할](#user-role)의 다른 이름이다.

<a id="plugin"></a>

## 플러그인(Plugin)

개발자 포털에 특정 기능, 동작, 통합을 추가하는 기본 구성 요소다. [Backstage 프레임워크](#backstage-framework) 밖의 모든 기능은 코어 기능까지 포함해 플러그인으로 구현된다. 이 모듈식 아키텍처는 Backstage의 핵심 차별점으로, 높은 수준의 사용자 정의와 확장을 가능하게 한다.

플러그인은 특정 작업을 수행하거나 외부 시스템과 통합하도록 설계된 자체 완결적인 코드 단위다. Backstage는 모놀리식 애플리케이션이 아니라 이런 독립적인 플러그인의 모음으로 조립된다.

논리적인 플러그인 하나는 프론트엔드(UI) 컴포넌트와 백엔드(API) 컴포넌트로 함께 구성되는 경우가 많다.

- 프론트엔드 플러그인은 보통 React와 TypeScript로 작성하며, 개발자가 상호작용하는 페이지, 카드, 사이드바 항목, 대시보드 같은 사용자 인터페이스 요소를 제공한다.
- 백엔드 플러그인은 Node.js와 TypeScript로 작성하며, 데이터 가져오기, 비즈니스 로직, 외부 서비스(Git 프로바이더, CI/CD 시스템, 클라우드 플랫폼 등)와의 통합을 처리하고 프론트엔드가 사용할 API를 노출한다.

플러그인에는 여러 유형이 있다(`yarn new`를 실행하면 볼 수 있다). 현재 목록은 다음과 같다.

- `plugin` - 새 프론트엔드 플러그인
- `backend-plugin` - 새 백엔드 플러그인
- `backend-module` - 새 백엔드 모듈
- `web-library` - 새 web-library 패키지
- `plugin-common` - 새 아이소모픽 공통 플러그인 패키지
- `plugin-node` - 새 `Node.js` 라이브러리 플러그인 패키지
- `plugin-react` - 새 웹 라이브러리 플러그인 패키지

플러그인을 만들고, 플러그인을 제안하고, 플러그인을 소프트웨어 카탈로그에 통합하는 방법은 [플러그인 소개](https://backstage.io/docs/plugins/)를 참고한다. 프론트엔드 플러그인을 만드는 방법은 [Backstage 플러그인 만들기](https://backstage.io/docs/plugins/create-a-plugin/)를 참고한다.

커뮤니티가 만든 플러그인 목록은 [플러그인 디렉터리](https://backstage.io/plugins/)를 참고한다. 다만 커뮤니티 플러그인 리포지터리에는 그 페이지에 없는 플러그인이 훨씬 많이 있을 수 있다.

<a id="policy-permission-plugin"></a>

## 정책(Policy) (권한 플러그인)

누가 어떤 리소스에 어떤 조건에서 무엇을 할 수 있는지 정하는 Backstage 권한 프레임워크의 중심 컴포넌트다.

Backstage 정책은 요청(사용자와 리소스, 원하는 권한/작업의 정보 포함)을 받아 인가 결정(허용, 거부, 조건부 결정)을 반환하는 함수나 규칙 집합으로 구현된다. 정책은 역할 기반 접근 제어나 속성 기반 접근 제어 같은 [인가](#authorization) 모델과 독립적이다. [정책](https://backstage.io/docs/permissions/concepts#policy)을 참고한다.

정책은 권한 프레임워크에서 Typescript 코드로 정의한다. 예제는 [권한 정책 작성](https://backstage.io/docs/permissions/writing-a-policy)을 참고한다.

<a id="policy-decision-permission-plugin"></a>

## 정책 결정(Policy Decision) (권한 플러그인)

[리소스](#resource-permission-plugin) 목록에 작업을 수행하려는 사용자 요청에 주는 구체적인 응답이다. `Approve`, `Deny`, `Conditional` 중 하나다. Backstage에서 정책은 요청을 승인할 수 있는지에 대한 결정만 책임지고, 그 결정을 집행하는 것은 요청자(보통 백엔드)의 책임이다. [정책 결정과 집행](https://backstage.io/docs/permissions/concepts/#policy-decision-versus-enforcement)을 참고한다.

<a id="popup"></a>

## 팝업(Popup)

이전 창 위에 열리는 별도의 브라우저 창이다.

<a id="privileges"></a>

## 특권(Privileges)

_특권_ 이라는 용어는 Backstage 권한 프레임워크의 핵심 개념에서 정의된 추상화가 아니다. Backstage의 인가 모델은 사용자가 리소스에 어떤 작업을 할 수 있는지 결정하기 위해 [권한](#permission), [정책](#policy-permission-plugin), [조건](#condition-permission-plugin)을 중심으로 구성된다. Backstage 맥락에서 _특권_ 이 나온다면 "접근 수준"이라는 일반적이고 구어적인 의미로 쓰였거나 어떤 개념을 가리키는 것일 가능성이 높다.

Backstage 맥락 밖에서 _특권_ 은 보통 사용자나 프로세스가 시스템 안에서 할 수 있는 일을 정의하는 구체적인 규칙이나 설정을 가리키며, 시스템 전반의 작업이나 기능과 관련되는 경우가 많다. 특권은 [권한](#permission)과 밀접하게 관련되며 두 용어는 흔히 혼용된다.

<a id="procedure-use-cases"></a>

## 절차(Procedure) (유스케이스)

보통 [유스케이스](#use-case)의 일부로서 목표를 달성하는 일련의 동작이다. 절차는 다른 절차를 포함하는 상위 수준일 수도 있고, 단일 [태스크](#task-use-cases)처럼 단순할 수도 있다.

<a id="query-translators-search-plugin"></a>

## 쿼리 트랜슬레이터(Query Translators) (검색 플러그인)

검색 엔진과 [Backstage 검색](#search) 백엔드 사이의 추상화 계층이다. 검색어, 필터, 원하는 문서 유형을 포함하는 추상적인 검색 쿼리를 Backstage 검색 클라이언트로부터 받아, Backstage가 사용하는 특정 [검색 엔진](#search-engine-backstage-search)에 최적화된 구체적인 쿼리로 변환하는 선택적 백엔드 컴포넌트다.

이 변환 계층은 Backstage 컴포넌트가 개별 검색 엔진(Elasticsearch, Solr 등)의 고유 기능을 활용하면서도 그 세부 인터페이스와 느슨하게 결합되도록 하므로 중요하다. Backstage에 미리 패키징된 검색 엔진에는 간단한 내장 트랜슬레이터가 들어 있지만, 사용자 정의 쿼리 트랜슬레이터를 구현하면 조직 고유의 맥락에 맞게 검색 결과를 크게 개선하고 조정할 수 있다.

<a id="refresh-token"></a>

## 리프레시 토큰(Refresh token)

[OAuth](#oauth) 클라이언트가 [액세스 토큰](#access-token)이 만료되었을 때 새 액세스 토큰을 얻는 데 쓸 수 있는 특수한 토큰이다. [OAuth 리프레시 토큰](https://oauth.net/2/refresh-tokens/)을 참고한다.

<a id="resource-catalog-plugin"></a>

## 리소스(Resource) (카탈로그 플러그인)

컴포넌트에 필요한 데이터베이스 같은 물리적 또는 가상 인프라를 나타내는 [엔티티](#entity)다. [시스템 모델](https://backstage.io/docs/features/software-catalog/system-model)을 참고한다.

<a id="resource-permission-plugin"></a>

## 리소스(Resource) (권한 플러그인)

사용자가 상호작용하며 권한을 부여할 수 있는 오브젝트의 표현이다. [소프트웨어 카탈로그 리소스](#resource-catalog-plugin)와 혼동하지 않는다.

<a id="role"></a>

## 역할(Role)

[사용자 역할](#user-role)을 참고한다.

<a id="rule-permission-plugin"></a>

## 규칙(Rule) (권한 플러그인)

보호하는 [리소스](#resource-permission-plugin)와 연결된 동적 접근 제어의 한 유형이다. "조건 Y가 참이면 현재 사용자가 리소스 X에 접근할 수 있다"가 간단한 예다. 카탈로그 플러그인은 카탈로그 엔티티용 리소스와, 엔티티에 특정 어노테이션이 있는지 확인하는 규칙을 정의한다.

<a id="scaffolder"></a>

## 스캐폴더(Scaffolder)

[소프트웨어 템플릿](#software-templates)의 다른 이름이다(소프트웨어 템플릿을 새 컴포넌트와 프로젝트를 만드는 _발판(scaffold)_ 으로 쓰는 데서 나온 용어다).

<a id="scope"></a>

## 스코프(Scope)

[OAuth](#oauth)를 사용해 사용자에게 부여할 수 있는 특정 유형의 접근을 설명하는 문자열로, 보통 [액세스 토큰](#access-token)과 함께 쓴다.

[OAuth](#oauth)에서 접근 제어는 애플리케이션에 부여된 구체적인 권한을 정의하는 _스코프_ 로 관리한다. OAuth 서비스는 프로필 정보 보기, 사용자 데이터 읽기나 쓰기 같은 특정 스코프 집합에 묶인 액세스 토큰을 발급할 수 있다. 스코프의 형식과 처리 방식은 OAuth 프로바이더마다 다르며, 사용 가능한 스코프는 보통 해당 인증 솔루션의 문서에 자세히 나와 있다(예시는 [https://developers.google.com/identity/protocols/oauth2/scopes](https://developers.google.com/identity/protocols/oauth2/scopes) 참고).

스코프와 OAuth에 대한 자세한 내용은 [OAuth와 OpenID Connect](https://backstage.io/docs/auth/oauth/)를 참고한다.

<a id="search"></a>

## 검색(Search)

[소프트웨어 카탈로그](#software-catalog)와 [TechDocs](#techdocs)를 포함해 Backstage [앱](#app)을 검색하는 프레임워크를 제공하는 Backstage 플러그인이다. Backstage의 핵심 기능이다.

<a id="search-engine-backstage-search"></a>

## 검색 엔진(Search Engine) (Backstage 검색)

모듈식 설계를 통해 [Backstage 검색](#search)이 활용할 수 있는 기존 검색 기술이다. Backstage 검색의 기본 검색 엔진은 Lunr이다. Backstage에 미리 패키징된 검색 엔진 중 하나이거나 인스턴스에 맞게 직접 고른 것일 수 있다.

<a id="software-catalog"></a>

## 소프트웨어 카탈로그(Software Catalog)

1. 생태계 안의 모든 소프트웨어(서비스, 웹사이트, 라이브러리, 데이터 파이프라인 등)의 소유권과 메타데이터를 추적하는 중앙 집중식 시스템. 카탈로그는 코드와 함께 저장된 메타데이터 YAML 파일을 중심으로 만들어지며, Backstage에서 수집되고 시각화된다.

2. 소프트웨어 카탈로그 기능을 구현하는 Backstage 플러그인. Backstage의 핵심 기능이다.

소프트웨어 카탈로그는 Backstage의 핵심 기능이다. 개요, 카탈로그 안 엔티티의 일생, 카탈로그 설정 방법, 아키텍처와 상위 수준 설계, 설정과 사용자 정의 방법, API는 [Backstage 소프트웨어 카탈로그](https://backstage.io/docs/next/features/software-catalog/)를 참고한다. 개요에는 카탈로그가 동작하는 방식, 컴포넌트를 추가하는 방법, 소프트웨어를 찾는 방법 등이 설명되어 있다.

<a id="software-templates"></a>

## 소프트웨어 템플릿(Software Templates, 스캐폴더)

1. Backstage 소프트웨어 템플릿 도구에서 만들고 관리하는 "뼈대" 소프트웨어 프로젝트.

2. Backstage에서 [컴포넌트](#component-catalog-plugin)를 만드는 Backstage 플러그인. 기본적으로 코드 뼈대를 불러오고, 변수를 템플릿에 채운 다음, 그 템플릿을 GitHub나 GitLab 같은 위치에 게시할 수 있다.

소프트웨어 템플릿은 Backstage의 핵심 기능이다. 새 소프트웨어 컴포넌트와 프로젝트를 만드는 데 쓰이므로 [스캐폴더](#scaffolder)라고도 한다. 개요, 설정 방법, 자체 템플릿 추가, 템플릿 작성, 테스트 방법 등은 [Backstage 소프트웨어 템플릿](https://backstage.io/docs/features/software-templates/)을 참고한다. 개요에는 시작하는 방법, 템플릿 선택, 입력 검증, 템플릿 실행, 데모 같은 정보가 설명되어 있다.

<a id="system-catalog-plugin"></a>

## 시스템(System) (카탈로그 플러그인)

하나의 기능을 수행하려고 협력하는 [엔티티](#entity)의 모음이다. 시스템은 보통 소수의 컴포넌트, 리소스, 비공개 또는 공개 API로 구성된다. [카탈로그 문서](https://backstage.io/docs/features/software-catalog/system-model)를 참고한다.

<a id="task-use-cases"></a>

## 태스크(Task) (유스케이스)

특정 결과를 얻기 위한 낮은 수준의 단계별 [절차](#procedure-use-cases)다.

<a id="techdocs"></a>

## TechDocs

소프트웨어 컴포넌트 코드와 함께 저장되는 Markdown 파일로 기술 문서를 생성하고 관리하는 문서화 솔루션이다. Backstage의 핵심 기능이다. [TechDocs 문서](https://backstage.io/docs/features/techdocs/)를 참고한다.

<a id="token"></a>

## 토큰(Token)

정보를 담은 문자열이다. 형식과 내용은 목적과 사용 방식에 따라 달라진다.

<a id="use-case"></a>

## 유스케이스(Use Case)

[사용자 역할](#user-role)이 Backstage를 사용하는 목적이다. [목표](#objective)와 관련된다. 목표는 사용자가 _무엇을_ 이루려는지이고, 유스케이스는 사용자가 그것을 _어떻게_ 하는지다.

<a id="user"></a>

## 사용자(User)

Backstage나 Backstage 제품/애플리케이션을 사용하는 모든 주체다. 직원과 계약자 같은 개인뿐 아니라 API로 백엔드와 상호작용하거나 사용자 인터페이스를 조작해 사람을 대신하는 프록시 역할을 하는 소프트웨어도 포함한다.

<a id="user-role"></a>

## 사용자 역할(User Role)

특정 [유스케이스](#use-case) 집합에서 Backstage를 사용할 권한이 있는 Backstage 사용자 부류다. [평가자](#evaluator), [관리자](#administrator), [개발자](#developer), [통합 담당자](#integrator), [기여자](#contributor) 중 하나다.
