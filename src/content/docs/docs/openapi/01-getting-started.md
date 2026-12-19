---
title: Backstage 플러그인에서 OpenAPI 시작하기
description: 플러그인에서 OpenAPI 스키마 우선 개발을 시작하는 튜토리얼.
sidebar:
  label: OpenAPI 스키마 우선 플러그인 (실험적 기능)
---

대상: 플러그인 개발자

난이도: 중간

## 목표

이 튜토리얼의 목표는 OpenAPI 스펙과 플러그인 라이프사이클을 더 긴밀하게 결합하는 도구를 소개하는 것이다. 여기서 소개하는 도구는 OpenAPI 도구 프로젝트 영역에서 만들었으며, 다음을 만들 수 있다.

1. 타입이 지정된 `express` 라우터. 개발 중 입력값과 출력값에 강력한 가드레일을 제공한다. 쿼리, 경로 파라미터, 요청 본문을 지원하며, 헤더와 쿠키는 실험적으로 지원한다.
2. 플러그인 백엔드와 통신하는 자동 생성 클라이언트. 모든 요청 유형, 파라미터, 본문과 반환 타입을 지원한다. 상위 수준 라이브러리가 더 많이 사용자 정의할 수 있도록 저수준 인터페이스를 제공한다.
3. API와 스펙이 항상 일치하도록 보장하는 검증 도구. 단위 테스트를 이용한 테스트도 포함한다.

## 사전 준비

### 필요한 기술 지식

이 튜토리얼은 다음에 이미 익숙하다고 가정한다.

1. Backstage 플러그인을 만드는 방법
2. `Express.js`와 `Typescript`
3. OpenAPI 3.1 스키마

:::note[OpenAPI 버전 지원]
Backstage는 OpenAPI 3.0과 3.1 스펙을 모두 지원한다. 기존 OpenAPI 3.0 스펙이 있다면 3.1로 마이그레이션하기를 권장한다. `oasdiff upgrade spec.yaml`로 이 변환을 자동화할 수 있다. 주요 변경 사항은 다음과 같다.

- `nullable: true`를 `type: ['string', 'null']`로 바꾸거나 `anyOf`/`oneOf`를 사용한다.
- 경로 파라미터에서 `allowReserved`를 제거한다(3.1에서는 쿼리/쿠키 파라미터에서만 유효하다).

:::

### 환경 설정

워크스페이스의 _루트_ 에 `@backstage/repo-tools`를 설치한다. 이 패키지에는 플러그인용 OpenAPI 관련 명령이 모두 들어 있으며 튜토리얼 전체에서 사용한다.

호환성을 깨는 변경 감지(`package schema openapi diff`)를 쓰려면 `oasdiff` CLI도 시스템에 설치해야 한다. [oasdiff 설치 안내](https://github.com/oasdiff/oasdiff#installation)를 참고한다.

또한 `java` 바이너리를 PATH에서 사용할 수 있어야 한다.

## OpenAPI 스펙 저장

백엔드 플러그인에 `src/schema` 폴더를 새로 만들어 OpenAPI 스펙(과 그 밖의 스펙)을 저장해야 한다. 예를 들어 카탈로그 플러그인에 스펙을 추가한다면 `plugins/catalog-backend`에 `src/schema` 폴더를 추가해 `plugins/catalog-backend/src/schema` 디렉터리를 만든다. 이 디렉터리 안에는 `openapi.yaml` 파일이 있어야 한다.

> 현재는 `.yaml` 확장자만 지원하며 `.yml`은 지원하지 않는다.

## 스펙 검증

`openapi.yaml`을 작성한 뒤 플러그인 디렉터리에서 다음 명령을 실행하면 구조적으로 유효한 OpenAPI 3.x 문서인지 검증할 수 있다.

```bash
yarn backstage-repo-tools package schema openapi validate
```

이 명령은 스펙이 올바르게 파싱되고 OpenAPI 스펙을 준수하는지 확인한다. 스펙으로 코드를 생성하기 전에 실행하는 것이 좋다.

스타일과 모범 사례 린트를 하려면 다음도 실행할 수 있다.

```bash
yarn backstage-repo-tools repo schema openapi lint
```

## 스펙으로 타입이 지정된 express 라우터 생성

플러그인이 있는 디렉터리에서 `yarn backstage-repo-tools package schema openapi generate --server`를 실행한다. 그러면 `src/schema/openapi/generated` 디렉터리에 `router.ts` 파일이 만들어진다. 이 파일에는 OpenAPI 스키마와, 스키마와 일치하는 타입을 가진 생성된 express 라우터의 팩토리 함수가 들어 있다.

나중에 쓸 수 있도록 이 명령을 `package.json`에 추가하는 것이 좋다. 서버 생성과 아래의 클라이언트 생성은 `yarn backstage-repo-tools package schema openapi generate --server --client-package <clientPackageDirectory>`처럼 함께 실행할 수 있다.

생성된 코드는 Prettier로 포맷하지 않고 ESLint 자동 수정만 적용한다. Prettier가 생성된 파일을 다시 쓰지 않도록 루트 `.prettierignore`에 `**/src/schema/openapi/generated/**`를 추가한다.

다음과 같이 사용한다. `router.ts`나 `createRouter.ts` 파일을 다음 내용으로 수정한다.

```diff
+ import { createOpenApiRouter } from '../schema/openapi';
- import Router from 'express-promise-router';

...
export async function createRouter(
  options: RouterOptions,
): Promise<express.Router> {
+ const router = await createOpenApiRouter();
- const router = Router();
```

## 스펙으로 타입이 지정된 클라이언트 생성

현재 백엔드 플러그인 디렉터리에서 `yarn backstage-repo-tools package schema openapi generate --client-package <plugin-client-directory>`를 실행한다. `<plugin-client-directory>`는 새로 만들어야 하는 디렉터리이자 npm 패키지다. 일반적인 패턴은 플러그인의 common 패키지에 새 진입점 `plugins/<plugin-name>-common/client`를 추가하는 것이다. 나중에 쓸 수 있도록 이 명령을 `package.json`에 추가하는 것이 좋다.

생성된 클라이언트에는 `DefaultApiClient` 클래스와 생성된 모든 타입을 내보내는 `src/schema/openapi/generated` 디렉터리가 있다. 클라이언트는 다음과 같이 사용할 수 있다.

```diff
+ import { DefaultApiClient } from '../schema/openapi/generated';

export class CatalogClient implements CatalogApi {
+ private readonly apiClient: DefaultApiClient;

  constructor(options: {
    discoveryApi: { getBaseUrl(pluginId: string): Promise<string> };
    fetchApi?: { fetch: typeof fetch };
  }) {
+    this.apiClient = new DefaultApiClient(options);
  }
  ...
```

타입을 사용하는 방식은 타입 이름에 따라 달라진다.

생성된 `DefaultApi.client.ts` 파일은 별도 작업 없이 API 용도로 바로 쓸 수 있다. 완전히 사용자 정의하려면 생성된 클라이언트를 감싸는 래퍼로 클라이언트의 성격을 조정할 수 있다.

자세한 내용은 [문서](./generate-client.md)를 참고한다.

## 테스트 트래픽으로 스펙 검증

테스트 유틸리티 패키지를 플러그인의 개발 의존성으로 추가한다.

```bash
yarn --cwd plugins/<your-plugin>-backend add --dev @backstage/backend-openapi-test-utils
```

그런 다음 `createRouter.test.ts`나 `router.test.ts` 파일에 다음 줄을 추가한다.

```diff
+ import { wrapServer } from '@backstage/backend-openapi-test-utils';
+ import type { Server } from 'node:http';

...

describe('createRouter', () => {
- let app: express.Express;
+ let app: Server;

...

- app = express().use(router);
+ app = await wrapServer(express().use(router));
```

이렇게 하면 테스트 중 모든 요청과 응답을 가로채 OpenAPI 스펙에 맞는지 검증하는 프록시가 설정된다. 스펙과 실제 API 동작이 일치하지 않으면 테스트 실패로 보고된다.

자세한 내용은 [문서](./test-case-validation.md)를 참고한다.
