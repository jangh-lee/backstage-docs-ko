#!/usr/bin/env python3
"""SVG 도식의 영어 글자를 한국어로 바꾼다. 코드에 쓰는 이름은 그대로 둔다.

사용법: images.py <도식 폴더>
한 번 바꾼 파일에 다시 실행해도 결과가 같다.
"""
import html, re, sys
from pathlib import Path

COMMON = """
Common Libraries=공통 라이브러리
Frontend App Core=프론트엔드 앱 코어
Common Tooling=공통 도구
External Plugin Libraries=외부 플러그인 라이브러리
Plugin Libraries=플러그인 라이브러리
Frontend Plugin Core=프론트엔드 플러그인 코어
Frontend Libraries=프론트엔드 라이브러리
Frontend Package=프론트엔드 패키지
Isomorphic Package=공용(isomorphic) 패키지
Backend Package=백엔드 패키지
CLI Package=CLI 패키지
Compatibility=호환성
Backend App Core=백엔드 앱 코어
Backend Plugin Core=백엔드 플러그인 코어
Backend Libraries=백엔드 라이브러리
Backends=백엔드
Services=서비스
Provide=제공
Provide &amp; Use=제공 및 사용
Use=사용
Plugins=플러그인
Plugin=플러그인
Extension Points=익스텐션 포인트
Modules=모듈
Install=설치
Call=호출
Backend Deployment A=백엔드 배포 A
Backend Deployment B=백엔드 배포 B
Backend Deployment C=백엔드 배포 C
Frontend App=프론트엔드 앱
All other traffic=그 밖의 모든 트래픽
(Authenticating) Reverse Proxy=(인증) 리버스 프록시
Horizontally Scaled=수평 확장된
Deployments=배포
Logical Databases=논리 데이터베이스
DBMS Instances=DBMS 인스턴스
Unprocessed Entities=처리되지 않은 엔티티
Unprocessed Entity=처리되지 않은 엔티티
change events=변경 이벤트
Entity Provider=엔티티 프로바이더
Entity Providers=엔티티 프로바이더
External=외부
Source=소스
Sources=소스
Entity=엔티티
Processed Entities=처리된 엔티티
Processed=처리된
Relations=관계
Relation=관계
Edges=에지
Final Entities=최종 엔티티
Final=최종
Search=검색
Errors=오류
Processors=프로세서
Processor One=프로세서 1
Processor Two=프로세서 2
Stitcher=스티처
Catalog=카탈로그
Processing=처리
Stitching=스티칭
Ingestion=수집
emit=내보냄
(intermediate)=(중간 상태)
relations,=관계,
errors,=오류,
other entities=다른 엔티티
App=앱
App A=앱 A
App B=앱 B
App C=앱 C
Extension=익스텐션
Extensions=익스텐션
Instantiate=인스턴스화
Utility APIs=유틸리티 API
Extension Overrides=익스텐션 오버라이드
Routes=라우트
Resolve=해석
Override=오버라이드
Output=출력
Input=입력
Input 1=입력 1
Input 2=입력 2
Output Data=출력 데이터
Input Data=입력 데이터
Static=고정
Configurable=설정 가능
Extension Data A=익스텐션 데이터 A
Extension Data B=익스텐션 데이터 B
Extension Data C=익스텐션 데이터 C
provides=제공
installs=설치
depends on=의존
replaces=구현을
implementation=대체
Catalog Plugin=카탈로그 플러그인
Todo Plugin=Todo 플러그인
Backstage Frontend Framework=Backstage 프론트엔드 프레임워크
Catalog Client Utility API=카탈로그 클라이언트 유틸리티 API
Todo Utility API=Todo 유틸리티 API
Fetch Utility API=Fetch 유틸리티 API
User=사용자
Permission Response=권한 응답
Permission Request=권한 요청
Permission Framework=권한 프레임워크
Permission Policy=권한 정책
Permission Backend=권한 백엔드
Permission hooks=권한 훅
Integration helpers=통합 헬퍼
Action=동작
(Read request)=(읽기 요청)
Resources=리소스
Resource read permission=리소스 읽기 권한
Provided by Backstage=Backstage가 제공
Configured by integrators=통합 담당자가 설정
Configured by plugin authors=플러그인 작성자가 설정
User gets a response=사용자가 응답을 받음
X number of search results=검색 결과 X개
Components=컴포넌트
Component=컴포넌트
Engine=엔진
Search API=검색 API
Search Client=검색 클라이언트
Search Context=검색 컨텍스트
Query Service=쿼리 서비스
Query Handler=쿼리 핸들러
Compiles and Executes Query Against a Search Engine=쿼리를 컴파일해 검색 엔진에서 실행
Indexer=인덱서
Manages Indices=인덱스를 관리하고
and Writes Documents to a Search Engine=검색 엔진에 문서를 기록
Authorization=인가
(Optional)=(선택)
Collator(s)=콜레이터
Decorator(s)=데코레이터
Start Schedule=스케줄 시작
Create Router=라우터 생성
Scheduler=스케줄러
Database for=노드 간
Task Coordination=태스크 조율용
Among Nodes=데이터베이스
Install and configure the=조직에 맞는
search engine, collators,=검색 엔진,
and decorators that are=콜레이터,
appropriate for your=데코레이터를
organization!=설치하고 설정한다
Custom Query=사용자 정의 쿼리
Translator (Optional)=변환기(선택)
SearchEngine Implementation=SearchEngine 구현
Individual backend plugins=각 백엔드 플러그인은
define how documents are=데이터 저장소에서
retrieved from the plugin's=문서를 가져와
data store and mapped to=IndexableDocument로
an IndexableDocument.=바꾸는 방법을 정의한다
Individual frontend plugins may=각 프론트엔드 플러그인은
define custom components,=검색 결과 항목 같은
e.g. custom search result items.=컴포넌트를 정의할 수 있다
e.g. ElasticSearch, Postgres, Lunr, etc.=예: ElasticSearch, Postgres, Lunr 등
Core Routes=코어 라우트
EXTENSION=익스텐션
PATH=경로
ELEMENT=요소
COMPONENT=컴포넌트
Attachment=연결
Point=지점
Route Artifact=라우트 산출물
Item Artifact=항목 산출물
Search Page=검색 페이지
Items=항목
Search Result Item=검색 결과 항목
Target Extension=대상 익스텐션
Identification=식별자
Input Attachment Point=입력 연결 지점
Envelope=엔벨로프
version of the spec=스펙 버전
entity type=엔티티 유형
Describes the entity=엔티티를 설명
Things that are not part of the spec=스펙에 속하지 않는 정보
Resource=리소스
(e.g. SQL Database, S3 bucket, ...)=(예: SQL 데이터베이스, S3 버킷 등)
(e.g. OpenAPI, gRPC API, Avro, Dataset, ...)=(예: OpenAPI, gRPC API, Avro, 데이터셋 등)
(e.g. backend service, data pipeline ...)=(예: 백엔드 서비스, 데이터 파이프라인 등)
Domain=도메인
(e.g.  domain=(예: 도메인
models, metrics, KPIs, business purpose)=모델, 지표, KPI, 비즈니스 목적)
System=시스템
Collection of entities that cooperate to perform some function=함께 동작해 어떤 기능을 수행하는 엔티티 모음
Types=유형
Parameters rendered in the=프론트엔드에 표시할 파라미터와
frontend and the steps executed in  the scaffolding process=스캐폴딩 과정에서 실행할 단계
a marker that references other places to look for catalog data=카탈로그 데이터를 찾을 다른 위치를 가리키는 표시
Repo 1=리포지터리 1
Repo 2=리포지터리 2
(with docs)=(문서 포함)
TechDocs plugin=TechDocs 플러그인
TechDocs Plugin=TechDocs 플러그인
Request TechDocs site=TechDocs 사이트 요청
Request TechDocs Site=TechDocs 사이트 요청
Source code hosting=소스 코드 호스팅
TechDocs Backend Plugin=TechDocs 백엔드 플러그인
(Stages)=(단계)
Prepare=준비
Generate=생성
Publish=게시
Local Filesystem=로컬 파일 시스템
Fetch markdown files=마크다운 파일 가져오기
Build doc files using mkdocs=mkdocs로 문서 파일 빌드
Store generated static content=생성된 정적 콘텐츠 저장
TechDocs Basic (out-of-the-box) architecture=TechDocs 기본 아키텍처
TechDocs Recommended deployment architecture=TechDocs 권장 배포 아키텍처
Route handler=라우트 핸들러
or=또는
Trigger new build if docs D.N.E.=문서가 없거나 오래됐으면
or are outdated=새 빌드 시작
Fetch files to render=렌더링할 파일 가져오기
Bucket=버킷
Azure storage=Azure 스토리지
Storage solutions=스토리지 솔루션
CI/CD System=CI/CD 시스템
Cloud Storage=클라우드 스토리지
New commit=새 커밋
Build docs=문서 빌드
Cache Store=캐시 저장소
Read/Write=객체
Objects=읽기/쓰기
TechDocs Service=TechDocs 서비스
Cache Middleware=캐시 미들웨어
OAuth Consent and Refresh Flow=OAuth 동의 및 갱신 흐름
Browser=브라우저
Popup Window=팝업 창
auth-backend plugin=auth-backend 플러그인
Consent Screen=동의 화면
OAuth Provider=OAuth 프로바이더
Components on page ask for an=페이지의 컴포넌트가
access token with greater=기존 세션보다 넓은
scope than the existing session.=scope의 액세스 토큰을 요청한다.
Open popup=팝업 열기
Redirect to consent screen with=동의 화면으로 리디렉션
random nonce in OAuth state and=OAuth state에 임의 nonce를 넣고
short-lived cookie with the same nonce.=같은 nonce를 수명이 짧은 쿠키에 저장
User consents to=사용자가 새 scope
access the new scope.=접근에 동의한다.
Redirect to given redirect URL, with authorization code=인가 코드를 붙여 지정된 리디렉션 URL로 이동
Request includes the previously set none cookie=앞서 설정한 nonce 쿠키가 요청에 포함됨
Verify that the nonce in the cookie=쿠키의 nonce가 OAuth state의
matches the nonce in the OAuth state=nonce와 같은지 확인한다
Authorization Code=인가 코드
Client ID=클라이언트 ID
Client Secret=클라이언트 시크릿
Verify and generate tokens=확인 후 토큰 생성
Access Token=액세스 토큰
(ID Token)=(ID 토큰)
(Refresh Token)=(리프레시 토큰)
Refresh Token=리프레시 토큰
Expire Time=만료 시각
Small HTML page with inlined response payload=응답 페이로드를 담은 작은 HTML 페이지
Store Refresh Token in HTTP-only cookie=리프레시 토큰을 HTTP 전용 쿠키에 저장
postMessage() with tokens and info or error=postMessage()로 토큰과 정보 또는 오류 전달
Close self=스스로 닫힘
A later point when a refresh=나중에 갱신이 필요한 시점.
is needed. Either because of=페이지를 새로 고쳤거나
a reload or an expiring session.=세션이 만료될 때다.
Refresh Token cookie included=리프레시 토큰 쿠키 포함
Tokens and info=토큰과 정보
"""
# 한 파일에서만 바꾸는 말
ONLY = {
    "oauth-popup-flow.svg": {"where redirect_uri=&lt;app-origin&gt;/auth/&lt;provider&gt;/handler/frame": "redirect_uri=&lt;app-origin&gt;/auth/&lt;provider&gt;/handler/frame"},
}


def table():
    t = {}
    for line in COMMON.strip().splitlines():
        en, ko = re.split(r"(?<!redirect_uri)=", line, maxsplit=1)
        t[re.sub(r"\s+", " ", en)] = ko
    return t


def translate(name, svg, words):
    words = {**words, **ONLY.get(name, {})}
    cut = [en for en in words if len(en) > 8]

    def swap(m):
        raw = m[1]
        t = re.sub(r"\s+", " ", raw.replace("&nbsp;", " ")).strip()
        ko = words.get(t)
        for en, k in (("App Package: ", "앱 패키지: "), ("Backend Package: ", "백엔드 패키지: ")):
            if t.startswith(en):
                ko = k + t[len(en):]
        if not ko and t.endswith("..."):  # foreignObject를 못 그리는 화면용 줄임 글자
            ko = next((words[en] for en in cut + list(words) if en.startswith(t[:-3].rstrip())), None)
        return f">{raw.replace(raw.strip(), ko) if ko else raw}<"

    head, sep, body = svg.partition("<g")
    skip = re.split(r"(<!--.*?-->|<style.*?</style>|<script.*?</script>)", body, flags=re.S)
    out = head + sep + "".join(p if i % 2 else re.sub(r">([^<>]*[A-Za-z][^<>]*)<", swap, p) for i, p in enumerate(skip))
    # 한글이 낱말 가운데서 줄바꿈되거나 원래 영어 폭에 맞춰 늘어나지 않게 한다
    out = re.sub(r"(white-space: normal;)(?! word-break)", r"\1 word-break: keep-all;", out)
    return re.sub(r' lengthAdjust="spacingAndGlyphs" textLength="[\d.]+"(?=[^>]*>[^<]*[가-힣])', "", out)


def main(root):
    words, n = table(), 0
    for p in sorted(Path(root).rglob("*.svg")):
        old = p.read_text()
        new = translate(p.name, old, words)
        if new != old:
            p.write_text(new)
            n += 1
    print(f"도식 {n}개 변경")


if __name__ == "__main__":
    main(*sys.argv[1:])
