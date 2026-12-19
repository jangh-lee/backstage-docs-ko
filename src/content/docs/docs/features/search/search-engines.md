---
title: 검색 엔진
description: Backstage 검색 엔진을 고르고 설정하는 방법
---

Backstage는 기본으로 세 가지 검색 엔진을 지원한다. [Lunr](#lunr)라는 인메모리 엔진, [Postgres](#postgres),
[Elasticsearch/OpenSearch](#elasticsearch-and-opensearch)다.

## Lunr

스캐폴딩으로 만든 앱을 따로 바꾸지 않았다면 Backstage 인스턴스에서 Lunr 검색 엔진이 기본으로 활성화되어 있다.

Lunr는 검색 백엔드 플러그인에 내장되어 있으므로 다음과 같이 추가할 수 있다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-search-backend
```

그런 다음 아래 줄을 추가한다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

// 다른 플러그인...

/* highlight-add-start */
backend.add(import('@backstage/plugin-search-backend'));
/* highlight-add-end */

backend.start();
```

:::note

Lunr는 Backstage의 다른 부분을 로컬에서 개발할 때 설정 없이 쓰는 검색 엔진으로는
적합하다. 하지만 프로덕션에서 Backstage를 실행할 때는 쓰지 않기를 강력히 권한다.
Backstage를 배포할 때는 다른 검색 엔진 중 하나를 사용한다.

:::

## Postgres

Postgres 기반 검색 엔진은 Postgres가 Backstage의 데이터베이스 엔진으로 설정되어
있기만 하면 된다. 그래서 Elasticsearch 같은 외부 서비스를 따로 운영하고 싶지 않은
환경에 맞다. 이 검색은 괜찮은 결과를 내고, 인덱싱된 문서가 수만 개여도 성능이
좋다. Postgres 커넥션은 다른 플러그인도 쓰는 데이터베이스 매니저를 통해 맺는다.

> **중요**: 검색 플러그인에는 Postgres 12 이상이 필요하다!

먼저 플러그인을 추가한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-search-backend-module-pg
```

그런 다음 아래 줄을 추가한다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

// 다른 플러그인...

// 검색 플러그인
backend.add(import('@backstage/plugin-search-backend'));

/* highlight-add-start */
backend.add(import('@backstage/plugin-search-backend-module-pg'));
/* highlight-add-end */

backend.start();
```

### 선택 설정

다음은 Postgres를 검색 백엔드로 쓸 때 적용할 수 있는 선택 설정의 예시다. 현재는 대부분 강조(highlight) 기능에 관한 설정이다.

```yaml
search:
  pg:
    highlightOptions:
      useHighlight: true # 강조 기능을 켜거나 끈다. 기본값은 true다
      maxWord: 35 # 출력할 헤드라인의 최대 길이를 정한다. 기본값은 35다.
      minWord: 15 # 출력할 헤드라인의 최소 길이를 정한다. 기본값은 15다.
      shortWord: 3 # 이 길이 이하의 단어는 쿼리 단어가 아니면 헤드라인의 시작과 끝에서 버린다. 기본값 3은 흔한 영어 관사를 없앤다.
      highlightAll: false # true면 앞의 세 파라미터를 무시하고 문서 전체를 헤드라인으로 쓴다. 기본값은 false다.
      maxFragments: 0 # 표시할 텍스트 조각의 최대 개수다. 기본값 0은 조각 기반이 아닌 헤드라인 생성 방식을 고른다. 0보다 크면 조각 기반 헤드라인 생성을 고른다(자세한 내용은 위에 링크한 문서 참고).
      fragmentDelimiter: ' ... ' # 조각을 이어 붙일 때 쓰는 구분 문자열이다. 기본값은 " ... "다.
```

**참고:** 검색어 강조 기능은 `ts_headline`을 쓰는데, 이 함수는 성능에 영향을 줄 수 있다고 알려져 있다. 문제가 생기면 다음 최소 설정만으로 이 기능을 끌 수 있다.

```yaml
search:
  pg:
    highlightOptions:
      useHighlight: false
```

자세한 내용은 Postgres 문서의 [결과 강조](https://www.postgresql.org/docs/current/textsearch-controls.html#TEXTSEARCH-HEADLINE)를 참고한다.

<a id="elasticsearch-and-opensearch"></a>

## Elasticsearch와 OpenSearch

Backstage는 Elasticsearch와 OpenSearch 검색 엔진의 커넥션, 인덱싱, 쿼리를 별도
작업 없이 지원한다. 제공되는 설정 옵션으로 AWS나 Elastic.co에서 호스팅하는
솔루션, 또는 직접 호스팅하는 사용자 정의 솔루션을 쓸 수 있다.

### 지원 버전

| 검색 엔진 | 지원 버전 |
| ------------- | ------------------ |
| Elasticsearch | >= 8.19            |
| OpenSearch    | 1.x, 2.x           |

:::note
Elasticsearch 7.x는 더 이상 지원하지 않는다. 마이그레이션 방법은 [v1.55.0 릴리스 노트](../../releases/v1.55.0.md#breaking-elasticsearch-8-upgrade)를 참고한다.
:::

### 설정하기

위의 Postgres와 비슷하게 Elasticsearch는 다음과 같이 설정할 수 있다.

먼저 플러그인을 추가한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-search-backend-module-elasticsearch
```

그런 다음 아래 줄을 추가한다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

// 다른 플러그인...

// 검색 플러그인
backend.add(import('@backstage/plugin-search-backend'));

/* highlight-add-start */
backend.add(import('@backstage/plugin-search-backend-module-elasticsearch'));
/* highlight-add-end */

backend.start();
```

Elasticsearch를 인스턴스에서 쓰려면 추가 설정이 조금 필요하다. 설정 옵션은
[설정 스키마 정의 파일](https://github.com/backstage/backstage/blob/master/plugins/search-backend-module-elasticsearch/config.d.ts)에
설명되어 있다.

`aws`나 `opensearch` 프로바이더를 설정하면 Elasticsearch 클라이언트 대신
OpenSearch 클라이언트를 사용한다.

### 설정 예시

#### AWS

AWS에서 호스팅하는 Elasticsearch를 쓰면 필요한 설정 옵션은 Elasticsearch 서비스
URL 하나뿐이다. 구현은
[기본 AWS 자격 증명 체인](https://docs.aws.amazon.com/sdk-for-javascript/v2/developer-guide/setting-credentials-node.html)에
따라 AWS 액세스 키 ID와 시크릿 액세스 키 환경 변수가 정의되어 있다고 가정한다.

```yaml
search:
  elasticsearch:
    provider: aws
    node: https://my-backstage-search-asdfqwerty.eu-west-1.es.amazonaws.com
```

#### Elastic.co

Elastic Cloud에서 호스팅하는 Elasticsearch는 Cloud ID로 연결할 호스팅
Elasticsearch 인스턴스를 정한다. 또한 사용자 이름과 비밀번호를 직접 넣거나,
[Backstage 문서](https://backstage.io/docs/conf/writing#includes-and-dynamic-data)에
정의된 대로 환경 변수로 제공해야 한다.

```yaml
search:
  elasticsearch:
    provider: elastic
    cloudId: backstage-elastic:asdfqwertyasdfqwertyasdfqwertyasdfqwerty==
    auth:
      username: elastic
      password: changeme
```

#### OpenSearch

OpenSearch는 [공식 docker 이미지](https://hub.docker.com/r/opensearchproject/opensearch) 등으로 직접 호스팅할 수 있다. 설정에는 노드와 인증 정보만 있으면 된다.

```yaml
search:
  elasticsearch:
    provider: opensearch
    node: http://0.0.0.0:9200
    auth:
      username: opensearch
      password: changeme
```

#### 기타

클러스터가 지원한다면 표준 Elasticsearch 인증 방식과 노출된 URL로 다른
Elasticsearch 인스턴스에도 연결할 수 있다. 필요한 설정 옵션은 노드 URL과 인증
정보다. 인증은 사용자 이름/비밀번호나 API 키로 처리할 수 있다. API 키를 만드는
방법은
[API 키에 관한 Elastic 문서](https://www.elastic.co/guide/en/elasticsearch/reference/current/security-api-create-api-key.html)를
참고한다.

##### 사용자 이름과 비밀번호 사용

```yaml
search:
  elasticsearch:
    node: http://localhost:9200
    auth:
      username: elastic
      password: changeme
```

##### API 키 사용

```yaml
search:
  elasticsearch:
    node: http://localhost:9200
    auth:
      apiKey: base64EncodedKey
```

### Elasticsearch 배치 크기

Elasticsearch 엔진의 기본 배치 크기는 1000이다. 사양이 낮은 컴퓨팅 리소스(AWS small 인스턴스 등)를 쓴다면
제한된 `thread_pool` 설정 때문에 오류(`429 Too Many Requests /_bulk`)가 날 수 있다.

이 경우 이런 오류를 막으려면 리소스를 인덱싱할 배치 크기를 줄여야 한다. Elasticsearch 설정에 있는
`batchSize` 옵션으로 `app-config.yaml`에서 배치 크기를 쉽게 줄이거나 늘릴 수 있다.

**배치 크기를 100으로 설정**

```yaml
search:
  elasticsearch:
    batchSize: 100
```

> 큰 ES 인스턴스를 쓴다면 배치 크기를 늘릴 수도 있다.

### Elasticsearch 배치 키 필드

기본적으로 Elasticsearch 인덱서로 대량 업로드를 할 때 `batchKeyField`를 명시적으로 설정하지 않으면 각 문서에 자동 생성된 `_id`가 할당된다. 이 설정은 선택 사항이며 대부분의 사용자는 바꿀 필요가 없다. 하지만 기존 문서를 자주 조회하거나 갱신하는 유스케이스라면 `batchKeyField`를 설정하는 것이 도움이 된다. 각 문서에 일관된 식별자를 정할 수 있어 갱신이 간단해지고 중복 항목을 막을 수 있다. `batchKeyField`에 지정한 값이 문서 사이에서 고유하지 않으면 Elasticsearch가 같은 `_id`를 쓰는 기존 문서를 덮어쓴다는 점에 주의한다.

**`batchKeyField` 사용(사용자 정의 `_id`)**

```yaml
search:
  elasticsearch:
    batchKeyField: document_id
```

**기본 동작(자동 생성 `_id`)**

```yaml
search:
  elasticsearch:
    # batchKeyField를 지정하지 않음 — Elasticsearch가 _id를 자동 생성한다
```

### Elasticsearch 인덱스 이름 사용자 정의

기본적으로 Elasticsearch 인덱서는 유형, 구분자, 접미사로 붙는 현재 날짜를 조합해 인덱스 이름을 만든다. 앱 설정에 다음 섹션을 추가하면 모든 인덱스에 사용자 정의 접두사를 붙일 수 있다.

기본 인덱스 이름은 다음과 같은 형태다.  
`software-catalog-index__20250219`

모든 인덱스에 사용자 정의 문자열(예: `custom-prefix`)을 접두사로 붙이려면 다음 설정을 사용한다.

```yaml
search:
  elasticsearch:
    indexPrefix: custom-prefix-
```

이 설정을 적용하면 인덱스 이름은 다음과 같은 형태가 된다: `custom-prefix-software-catalog-index__20250219`

### Elasticsearch 인덱스 보존

인덱싱을 실행할 때마다 문서를 새 인덱스에 쓰고, 해당 문서 유형의 검색 별칭(alias)을
새 인덱스로 옮긴다. 이미 실행 중인 검색이 끝날 수 있도록 인덱서는 이전 인덱스를
한 번 더 실행할 때까지 남겨 둔다.

- 문서 유형마다 현재 인덱스와 이전 인덱스를 보존하므로 이전 인덱스를 대상으로
  진행 중인 검색을 마칠 수 있다.
- 이전 인덱스는 해당 문서 유형의 다음 인덱싱이 성공하면 삭제된다.
- 클러스터의 스토리지와 샤드 용량은 실행 사이에는 문서 유형당 인덱스 두 개,
  인덱싱이 진행되는 동안에는 일시적으로 세 개를 감당할 수 있어야 한다.

### Elasticsearch 쿼리 설정

기본적으로 Elasticsearch 쿼리에는 기본 설정이 쓰인다. 쿼리 결과의 퍼지 정도를 조정해야 한다면 `fuzziness`와 `prefixLength` 두 파라미터로 할 수 있다.

fuzziness로 최대 레벤슈타인 거리를 정할 수 있으며, 기본값인 AUTO가 널리 쓰이는 표준이다.
`prefixLength`로는 쿼리 단어 앞부분에서 정확히 일치해야 하는 최소 글자 수를 정할 수 있다. 기본값은 0이다.
[자세한 정보](https://www.elastic.co/guide/en/elasticsearch/reference/current/query-dsl-fuzzy-query.html)

```yaml
search:
  elasticsearch:
    queryOptions:
      fuzziness: AUTO
      prefixLength: 3;
```

### 사용자 정의 인증 익스텐션 포인트

자동으로 교체되는 bearer 토큰처럼 동적인 인증 방식이 필요한 엔터프라이즈 환경을 위해 Elasticsearch 모듈은 인증 익스텐션 포인트를 제공한다. 다음과 같은 경우에 유용하다.

- 서비스 인증에 OAuth2/OIDC 아이덴티티 프로바이더를 쓰는 경우
- 토큰을 자동으로 갱신해야 하는 경우(예: 한 시간마다 만료되는 토큰)
- 내부 아이덴티티 서비스와 통합하는 경우
- 토큰 기반 인증으로 보호되는 Elasticsearch/OpenSearch 클러스터를 운영하는 경우

사용자 정의 인증을 쓰려면 인증 프로바이더를 제공하는 백엔드 모듈을 만든다.

```ts title="packages/backend/src/modules/elasticsearchAuth.ts"
import { createBackendModule } from '@backstage/backend-plugin-api';
import { elasticsearchAuthExtensionPoint } from '@backstage/plugin-search-backend-module-elasticsearch';

export default createBackendModule({
  pluginId: 'search',
  moduleId: 'elasticsearch-custom-auth',
  register(env) {
    env.registerInit({
      deps: {
        elasticsearchAuth: elasticsearchAuthExtensionPoint,
      },
      async init({ elasticsearchAuth }) {
        elasticsearchAuth.setAuthProvider({
          async getAuthHeaders() {
            // 아이덴티티 서비스에서 토큰을 가져온다
            const token = await myTokenService.getToken();
            return { Authorization: `Bearer ${token}` };
          },
        });
      },
    });
  },
});
```

그런 다음 백엔드에 이 모듈을 등록한다.

```ts title="packages/backend/src/index.ts"
const backend = createBackend();

// 다른 플러그인...

backend.add(import('@backstage/plugin-search-backend'));
backend.add(import('@backstage/plugin-search-backend-module-elasticsearch'));

/* highlight-add-start */
backend.add(import('./modules/elasticsearchAuth'));
/* highlight-add-end */

backend.start();
```

`getAuthHeaders` 메서드는 요청마다 그 전에 호출되므로 필요한 시점에 토큰을 가져오고 자동으로 교체할 수 있다. 인증 프로바이더를 설정하면 `app-config.yaml`의 정적 인증 설정보다 우선한다.

:::note

사용자 정의 인증은 `elastic`, `opensearch`, 기본 프로바이더에서 지원한다. `aws` 프로바이더는 AWS SigV4 요청 서명을 쓰므로 사용자 정의 인증 프로바이더를 지원하지 않는다.

:::
