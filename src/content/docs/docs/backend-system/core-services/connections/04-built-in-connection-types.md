---
title: 내장 커넥션 유형
slug: docs/backend-system/core-services/connections/built-in-connection-types
description: Backstage 내장 커넥션 유형 목록
---

`@backstage/connections` 패키지는 이 목록에 있는 표준
[커넥션 유형](./01-concepts.md#connection-type)을 제공한다. 유형마다 유효한 설정,
커넥션 필드, [인증 방식](./01-concepts.md#authentication-method), 조회 동작, 선택
규칙, 타입이 지정된 소비 예제를 담은 안내가 따로 있다.

## 클라우드 계정과 스토리지

- [AWS](./types/aws.md)는 AWS 계정 번호나 Amazon 리소스 이름(ARN)으로 계정 자격
  증명을 가져온다. `account` 인증 방식을 지원한다.
- [AWS S3](./types/aws-s3.md)는 Amazon Simple Storage Service(S3)와 S3 호환
  엔드포인트를 나타낸다. `none`, `accessKey`, `assumeRole`을 지원한다.
- [Azure Blob Storage](./types/azure-blob-storage.md)는 계정 키, 공유 액세스
  서명(SAS) 토큰, 커넥션 문자열, Microsoft Entra ID 자격 증명, 인증 없는 접근을
  지원한다.
- [Google Cloud Storage](./types/google-gcs.md)는 서비스 계정 접근과 인증 없는
  접근을 지원한다.

## 소스 관리

- [AWS CodeCommit](./types/aws-codecommit.md)은 액세스 키와 역할 위임을 지원한다.
- [Azure DevOps](./types/azure.md)는 개인 액세스 토큰(PAT), 클라이언트 자격 증명,
  관리 ID, 인증 없는 접근을 지원한다.
- [Bitbucket Cloud](./types/bitbucket-cloud.md)는 토큰, 앱 비밀번호, OAuth
  클라이언트 자격 증명, 인증 없는 접근을 지원한다.
- [Bitbucket Server](./types/bitbucket-server.md)는 토큰, 기본 인증, 인증 없는
  접근을 지원한다.
- [Gerrit](./types/gerrit.md)은 기본 인증과 인증 없는 접근을 지원한다.
- [Gitea](./types/gitea.md)는 기본 인증과 인증 없는 접근을 지원한다.
- [GitHub](./types/github.md)는 토큰, GitHub App, 인증 없는 접근을 지원하며,
  조직별 앱 선택도 지원한다.
- [GitLab](./types/gitlab.md)은 토큰과 인증 없는 접근을 지원한다.

## 개발자 플랫폼

- [Argo CD](./types/argocd.md)는 API 토큰 인증을 지원한다.
- [Datadog](./types/datadog.md)은 API 키와 애플리케이션 키 쌍을 지원한다.
- [Grafana](./types/grafana.md)는 Grafana Cloud와 자체 호스팅 인스턴스용 서비스
  계정 토큰, 자체 호스팅 인스턴스용 기본 인증을 지원한다.
- [Harness](./types/harness.md)는 토큰 인증을 지원하며, 추가 API 키를 선택적으로
  쓸 수 있다.
- [Jenkins](./types/jenkins.md)는 API 토큰과 인증 없는 접근을 지원한다.
- [Jira](./types/jira.md)는 Cloud API 토큰, Data Center 개인 액세스 토큰, 인증
  없는 접근을 지원한다.
- [PagerDuty](./types/pagerduty.md)는 리전별 API 대상을 명시한 계정별 REST API
  토큰을 지원한다.
- [Snyk](./types/snyk.md)는 리전별 API 엔드포인트용 API 토큰을 지원한다.
- [SonarQube](./types/sonarqube.md)는 Bearer 토큰, 명시적 Basic 토큰 호환, 인증
  없는 접근을 지원한다.

## 공통 동작

모든 [설정된 커넥션](./01-concepts.md#configured-connection)은 프레임워크가
관리하는 `type`, `title`, `match`, `auth` 필드를 지원한다. 모든
[인증 항목](./01-concepts.md#authentication-entry)은 방식별 필드 외에 `method`,
`title`, `match`를 지원한다.

대부분의 내장 유형은 [멀티톤 카디널리티](./01-concepts.md#cardinality)이고 `host`
[조회 전략](./01-concepts.md#lookup-strategies)을 쓴다. 소비자는
`query: { url }`을 넘기고, 서비스는 `baseUrl` 호스트가 파싱한 쿼리 URL 호스트와
일치하는 커넥션을 고른다.

AWS는 예외다. 싱글톤이며 [조회 쿼리](./01-concepts.md#lookup-queries)로
`accountId`나 `arn`을 받고, 커넥션 안에서 계정 인증 항목을 고른다.

유형이 자체 인증 선택 규칙을 문서화하지 않았다면, 서비스는 호출한 플러그인에 보이는
첫 번째 인증 항목을 반환한다. 전체 선택 순서는
[`find` 중에 일어나는 일](./01-concepts.md#what-happens-during-find)을 본다.

## 프로그래밍 방식으로 스키마 살펴보기

`connectionTypes` 레지스트리는 Zod 객체를 노출하지 않고 이식 가능한 스키마를
노출한다. 범용 도구는 커넥션 유형과 인증 방식마다 JSON Schema를 살펴볼 수 있다.

```ts
import { connectionTypes } from '@backstage/connections';

const github = connectionTypes.github;

const connectionSchema = github.configSchema.schema().schema;
const authSchemas = github.authMethods.map(authMethod => ({
  method: authMethod.method,
  title: authMethod.title,
  schema: authMethod.configSchema.schema().schema,
}));
```

`configSchema`는 유형별 커넥션 필드를 다룬다. 프레임워크가 관리하는 필드는 설정
파이프라인이 추가하며 이 스키마에 포함되지 않는다.
