---
title: TechDocs 아키텍처
description: TechDocs 아키텍처 문서
---

## 기본(별도 설정 없이 바로 쓰는) 구성

Backstage를 배포하면(TechDocs는 기본으로 활성화되어 있다) 별도 설정 없이 바로 쓸 수
있는 기본 경험을 얻는다.

<!-- todo: Needs zoomable plugin -->

![TechDocs 아키텍처 다이어그램](../../assets/techdocs/architecture-basic.drawio.svg)

:::note

안정성, 확장성, 속도를 고려한 권장 배포 아키텍처는 아래를 참고한다.
[마이그레이션 방법 안내](how-to-guides.md#how-to-migrate-from-techdocs-basic-to-recommended-deployment-approach)도
함께 살펴본다.

:::

Backstage에서 TechDocs 사이트를 열면
[TechDocs Reader](./concepts.md#techdocs-reader)가 엔티티 ID와 지금 보고 있는
페이지의 경로를 담아 `techdocs-backend` 플러그인에 요청을 보낸다. 그 응답으로
TechDocs/Backstage 페이지에 렌더링할 정적 파일(HTML, CSS, JSON 등)을 받는다.

정적 파일은 MkDocs가 생성한 HTML, CSS, 이미지로 이루어진다. 보안상의 이유로
Backstage에 추가하기 전에 JavaScript는 모두 제거한다. 그리고 TechDocs가 사이트를
렌더링하는 데 필요한 `techdocs_metadata.json` 파일이 하나 더 있다. 기대한 출력을
얻으려면 반드시
[techdocs-cli](https://github.com/backstage/backstage/tree/master/packages/techdocs-cli)나
[techdocs-container](https://github.com/backstage/techdocs-container)로
문서를 생성해야 한다.

그다음 TechDocs Reader는 여러 유스케이스에 맞춰 생성된 정적 HTML 파일을 수정하는
"트랜스포머(Transformer)" 목록([개념](./concepts.md) 참고)을 적용한다. 예를 들어
특정 헤더를 제거하거나 일부 HTML 태그를 걸러 낸다.

현재는 Backstage 서버(또는 techdocs-backend)의 로컬 파일 시스템에 생성된 파일을
저장한다. 하지만 외부 스토리지 시스템(예: AWS S3, GCS, Azure Blob Storage)을 쓰는
것이 이상적이다. 자세한 내용은 [클라우드 스토리지 사용하기](using-cloud-storage.md)를
읽어 본다.

<a id="recommended-deployment"></a>

## 권장 배포

프로덕션 환경에서 TechDocs를 배포할 때 권장하는 방식이다.

<!-- todo: Needs zoomable plugin -->

![TechDocs 아키텍처 다이어그램](../../assets/techdocs/architecture-recommended.drawio.svg)

권장 배포 방식의 핵심 차이는 문서를 빌드하는 위치다.

각 엔티티가 어딘가(GitHub, GitLab 등)의 리포지터리에 있다고 가정한다. 리포지터리에
TechDocs용 문서를 생성하는 전용 단계/잡을 둔
[CI/CD 파이프라인을 사용](configuring-ci-cd.md)하는 것을 권장한다. 생성된 정적
파일은 원하는 [클라우드 스토리지에 저장](using-cloud-storage.md)한다.

기본 설정과 마찬가지로 TechDocs Reader는 `techdocs-backend` 플러그인에 문서
사이트를 요청한다. 그러면 `techdocs-backend`는 설정된 스토리지에 필요한 파일을
요청해 TechDocs Reader에 돌려준다.

선택한 클라우드 스토리지 프로바이더와 백엔드 서버 사이의 실제 거리에 따라, 이 배포
방식으로 TechDocs 사이트를 불러올 때 지연 시간이 비교적 길 수 있다. 그런 경우
[Backstage가 지원하는](../../overview/architecture-overview.md#cache) 캐시 저장소에
응답을 캐시하도록 `techdocs-backend`를 선택적으로 설정할 수 있다.

### 보안 고려 사항

가장 큰 보안 관심사는 클라우드 스토리지에 있는 문서의 접근 관리다. 또한 모든 유형의
스토리지(GCS, AWS, 사용자 정의 SFTP 서버 등)에 보안 솔루션을 하나만 두고 싶다.
스토리지 접근을 제한하고 `techdocs-backend`만 파일을 가져올 수 있게 하는 것이 좋은
방법이다.

이렇게 하면 Backstage의 접근 제어 관리 기능이 준비되었을 때 그것도 사용할 수 있다.
[진행 상황은 여기서 확인한다.](https://github.com/backstage/backstage/issues/3218)

이론상 TechDocs Reader가 스토리지에서 직접 읽게 할 수도 있다. 하지만 문서를 공개하지
않고 이를 어떻게 할지, 사용자 그룹의 접근을 어떻게 관리할지 고민해야 한다.

클라우드 스토리지 접근 토큰의 경우 `techdocs-backend`에는 읽기 권한 토큰만 있으면
된다. 하지만 CI/CD 시스템에는 생성된 문서 사이트 파일을 게시할 쓰기 권한 토큰이
있어야 한다.

## 자주 묻는 질문

**질문: "기본" 배포 방식과 "권장" 배포 방식을 왜 따로 두나?**

답: 기본 설정, 즉 별도 설정 없이 바로 쓰는 구성은 새 앱을 만들거나 Backstage
리포지터리를 `git clone`했을 때 얻는 구성이다. 첫 경험이 _그냥 마법처럼 동작해서_
TechDocs를 매끄럽게 처음 써 볼 수 있기를 바란다. 하지만 Backstage/TechDocs를
프로덕션 용도로 배포하기로 했다면, 기본 설정도 동작은 하지만 문서 사이트의 수와
크기가 커질수록 단점이 생긴다. 그러니 배포를 최대한 안정적으로 만들고 싶을 것이다.
그래서 권장 방식이 있다. TechDocs 배포 방식은 이보다 더 많을 수 있으며, 커뮤니티의
이런 "대안" 아이디어를 환영한다.

**질문: 정적 파일을 제공할 때 techdocs-backend 로컬 파일 시스템을 권장하지 않는
이유는?**

답: Backstage 인스턴스를 확장하기가 어려워진다. Backstage를 분산 배포한 경우(예:
Backstage 앱의 쿠버네티스 파드가 여러 개인 경우)를 생각해 보자. 서버나 파드가
재시작되어도 사이트가 유지되고 인스턴스마다 사이트가 중복되지 않게 하려면
TechDocs용으로 별도의 중앙 파일 스토리지 시스템이 필요하다. 외부 스토리지를 두면
문서 사이트 삭제나 내용 초기화 같은 작업도 쉬워진다.

**질문: 문서를 즉석에서, 즉 사용자가 페이지를 방문할 때 실시간으로 생성하지 않는
이유는?**

답: Markdown에서 콘텐츠를 즉석으로 생성하는 것은 최적이 아니다. 스토리지 솔루션은
생성된 정적 콘텐츠의 캐시 역할을 한다. 또한 TechDocs는 현재 페이지 단위로 문서를
생성할 수 없는 MkDocs 위에 만들어져 있어서, 요청마다 엔티티의 문서 전체를 빌드해야
한다.

**질문: techdocs-backend 플러그인 없이 techdocs 플러그인을 사용할 수 있나?**

답: `techdocs`와 `techdocs-backend` 플러그인은 프론트엔드와 백엔드가 짝을 이루는
다른 Backstage 플러그인(카탈로그, 스캐폴더 등)처럼 함께 쓰도록 설계되었다.
Backstage 인스턴스가 서버에서 문서를 생성하도록 설정하면 `techdocs-backend`가
전체 빌드 과정을 관리하며 확장성을 책임진다. 생성된 정적 사이트를 가져오고 업데이트를
게시할 때 클라우드 스토리지 프로바이더와 안전하게 통신하는 것도 `techdocs-backend`의
몫이다. 사용자에게 특정 문서 사이트를 볼 권한이 있는지 판단할 수도 있다. 자세한
내용은 [접근 제한 방법 안내](./how-to-guides.md#how-to-restrict-access-to-techdocs-using-permissions)를
참고한다. 긴밀하게 통합된 백엔드 없이는 개발하기 매우 어려운 기능이 몇 가지 있다.
그래서 `techdocs-backend` 없이 `techdocs`를 쓰는 경우의 지원은 제한적이고 개발하기도
어렵다.
