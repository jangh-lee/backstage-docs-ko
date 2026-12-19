---
title: LDAP 조직 데이터
description: LDAP에서 조직 데이터 수집 설정하기
sidebar:
  label: 조직 데이터
---

Backstage 카탈로그는 LDAP 호환 서비스에서 사용자와 그룹 같은 조직 데이터를 직접 수집하도록 설정할 수 있다. 수집하면 조직 구성을 그대로 반영한
[`User`](../../features/software-catalog/descriptor-format.md#kind-user)와
[`Group`](../../features/software-catalog/descriptor-format.md#kind-group) `kind` 엔티티 계층이 만들어진다.

## 지원하는 벤더

Backstage는 대체로 OpenLDAP 호환 벤더와 Active Directory, FreeIPA를 지원한다. 지원되지 않는 것으로 보이는 벤더를 쓴다면 [이슈를 등록](https://github.com/backstage/backstage/issues/new?assignees=&labels=enhancement&template=feature_template.md)해 달라.

## 설치

프로바이더는 기본으로 설치되어 있지 않으므로 백엔드 패키지에 `@backstage/plugin-catalog-backend-module-ldap` 의존성을 추가해야 한다.

```bash title="From your Backstage root directory"
yarn --cwd packages/backend add @backstage/plugin-catalog-backend-module-ldap
```

다음으로 `app-config.yaml`에 기본 설정을 추가한다.

```yaml title="app-config.yaml"
catalog:
  providers:
    ldapOrg:
      default:
        target: ldaps://ds.example.net
        bind:
          dn: uid=ldap-reader-user,ou=people,ou=example,dc=example,dc=net
          secret: ${LDAP_SECRET}
        schedule:
          frequency: PT1H
          timeout: PT15M
```

마지막으로 다음 줄을 추가해 백엔드를 수정한다.

```ts title="packages/backend/src/index.ts"
backend.add(import('@backstage/plugin-catalog-backend'));
/* highlight-add-start */
backend.add(import('@backstage/plugin-catalog-backend-module-ldap'));
/* highlight-add-end */
```

## 설정

다음은 사내 LDAP 서버에서 그룹과 사용자를 가져오도록 설정하는 작은 예시이다.

Users와 Groups는 `dn` 항목을 여러 개 배열로 설정할 수 있다.

```yaml
catalog:
  providers:
    ldapOrg:
      default:
        target: ldaps://ds.example.net
        bind:
          dn: uid=ldap-reader-user,ou=people,ou=example,dc=example,dc=net
          secret: ${LDAP_SECRET}
        users:
          - dn: ou=people,ou=example,dc=example,dc=net
            options:
              filter: (uid=*)
            map:
              description: l
            set:
              metadata.customField: 'hello'
        groups:
          - dn: ou=access,ou=groups,ou=example,dc=example,dc=net
            options:
              filter: (&(objectClass=some-group-class)(!(groupType=email)))
            map:
              description: l
            set:
              metadata.customField: 'hello'
```

이 설정 블록에는 옵션이 많으므로 블록 안의 "루트" 키를 하나씩 나누어 설명한다.

:::note

서로 다른 LDAP 서버에서 사용자와 그룹을 가져오려면 이름이 다른 프로바이더를 여러 개 정의한다.
같은 서버에서 가져온다면 같은 프로바이더 안에서 users와 groups를 배열로 지정해 여러 블록을 정의할 수 있다.
같은 블록에서 온 항목은 `memberOf` 어트리뷰트로 그룹 멤버십을 감지할 수 있다.
사용자나 그룹 중 하나만 가져오려면 groups 또는 users 블록을 생략한다.

:::

### target

대상 서버의 URL이다. 보통 SSL을 쓰는 서버는 `ldaps://ds.example.net`, SSL이 없으면 `ldap://ds.example.net` 형태이다.

#### target.tls.keys

TLS 옵션의 `keys`는 LDAP 서버와 연결을 맺는 데 쓰는 개인 키가 PEM 형식으로 들어 있는 파일의 위치를 지정한다. 아래 Google Secure LDAP Service 예시를 참고한다.

#### target.tls.certs

TLS 옵션의 `certs`는 LDAP 서버와 연결을 맺는 데 쓰는 인증서 체인이 PEM 형식으로 들어 있는 파일의 위치를 지정한다. 아래 Google Secure LDAP Service 예시를 참고한다.

### bind

bind 블록은 플러그인이 서버에 바인드(본질적으로 인증)하는 방법을 지정한다. 다음 필드가 있다.

```yaml
dn: uid=ldap-reader-user,ou=people,ou=example,dc=example,dc=net
secret: ${LDAP_SECRET}
```

`dn`은 플러그인이 인증할 때 쓰는 사용자의 전체 LDAP 식별 이름(Distinguished Name)이다. 현재는 일반 사용자 기반 인증만 지원한다.

`secret`은 같은 사용자의 비밀번호이다. 이 예시에서는 환경 변수 `LDAP_SECRET`으로 지정하며, 백엔드를 시작할 때 이 변수가 설정되어 있어야 한다.

### 병렬 읽기 동작

기본적으로 프로바이더는 별도의 LDAP 커넥션을 써서 사용자와 그룹을 동시에 읽는다. `disableParallelReads`를 `true`로 설정하면 커넥션 하나로 순차적으로 읽는다. LDAP 서버의 동시 커넥션 부하를 줄일 수 있지만 갱신 시간이 길어진다.

```yaml
catalog:
  providers:
    ldapOrg:
      default:
        disableParallelReads: true
```

### users

`users` 블록은 사용자를 읽고 해석하는 방식을 정하는 설정을 정의한다. 각 필드는 아래 절에서 따로 설명한다.

#### users.dn

사용자가 저장된 DN. 예: `ou=people,ou=example,dc=example,dc=net`

#### users.options

모든 사용자를 읽을 때 서버에 쿼리를 보내면서 쓰는 검색 옵션이다. 모든 옵션을 기본값과 함께 아래에 보였으며, 모두 선택 사항이다.

```yaml
options:
  # 'base', 'one', 'sub' 중 하나
  scope: one
  # 보통 직접 지정하게 되는 것이 필터이다. 표준 LDAP 쿼리 형식의 문자열이며,
  # 실제로 수집하려는 사용자 집합을 골라낼 때 쓴다. 예를 들어
  # 비활성화된 사용자를 걸러낼 수 있다.
  filter: (uid=*)
  # 각 항목마다 LDAP 서버로 전달하는 어트리뷰트 셀렉터.
  # 기본적으로 아래 기본 목록에 `map.*`의 어트리뷰트와 설정한 벤더의
  # 어트리뷰트가 더해진다. `attributes`를 직접 지정하면 목록을 그대로 쓴다.
  # 매핑과 트랜스포머에 필요한 어트리뷰트를 모두 넣거나,
  # `attributes: ['*', '+']`로 설정해 모든 어트리뷰트를 불러온다.
  attributes:
    - dn
    - entryDN
    - distinguishedName
    - entryUUID
    - objectGUID
    - ipaUniqueID
    - uid
    - cn
    - mail
  # 서버에서 읽을 때 페이징을 끄려면 'false'로 지정하고, 페이징 동작을 자세히
  # 지정하려면 '{ pageSize: 100, pagePause: true }' 형태의 객체로 지정한다.
  paged: false
```

#### users.set

JSON 경로(a.b.c 형태)와 그 경로에 설정할 고정 값을 여러 개 지정하는 선택 항목이다. 예를 들어 생성된 엔티티에 네임스페이스 등을 고정 값으로 넣고 싶을 때 유용하다.

```yaml
set:
  # 예시일 뿐이며 키와 값은 무엇이든 될 수 있다
  metadata.namespace: 'ldap'
```

#### users.map

잘 알려진 엔티티 필드를 LDAP 어트리뷰트 이름에 매핑한다. 각 LDAP 결과 항목의 어트리뷰트를 어떻게 해석해 해당 엔티티 필드로 옮길지 여기서 정의한다. 모든 옵션을 기본값과 함께 아래에 보였으며, 모두 선택 사항이다.

선택 매핑을 생략해도 기본값으로 복사된다. 예를 들어 설정에 `displayName` 필드를 넣지 않아도 프로바이더는 어트리뷰트 `cn`을 엔티티 필드 `spec.profile.displayName`에 복사한다.

```yaml
map:
  # 각 항목의 상대 식별 이름(relative distinguished name)을
  # 담은 어트리뷰트의 이름.
  rdn: uid
  # 엔티티의 metadata.name 필드 값으로 쓸
  # 어트리뷰트의 이름.
  name: uid
  # 엔티티의 metadata.description 필드 값으로 쓸
  # 어트리뷰트의 이름.
  description: description
  # 엔티티의 spec.profile.displayName 필드 값으로 쓸
  # 어트리뷰트의 이름.
  displayName: cn
  # 엔티티의 spec.profile.email 필드 값으로 쓸
  # 어트리뷰트의 이름.
  email: mail
  # 엔티티의 spec.profile.picture 필드 값으로 쓸
  # 어트리뷰트의 이름.
  picture: <nothing, left out>
  # 엔티티의 spec.memberOf 필드 값으로 쓸
  # 어트리뷰트의 이름.
  memberOf: memberOf
```

### groups

`groups` 블록은 그룹을 읽고 해석하는 방식을 정하는 설정을 정의한다. 각 필드는 아래 절에서 따로 설명한다.

#### groups.dn

그룹이 저장된 DN. 예: `ou=people,ou=example,dc=example,dc=net`

#### groups.options

모든 그룹을 읽을 때 서버에 쿼리를 보내면서 쓰는 검색 옵션이다. 모든 옵션을 기본값과 함께 아래에 보였으며, 모두 선택 사항이다.

```yaml
options:
  # 'base', 'one', 'sub' 중 하나
  scope: one
  # 보통 직접 지정하게 되는 것이 필터이다. 표준 LDAP 쿼리 형식의 문자열이며,
  # 실제로 수집하려는 그룹 집합을 골라낼 때 쓴다. 예를 들어
  # 비활성화된 그룹을 걸러낼 수 있다.
  filter: (&(objectClass=some-group-class)(!(groupType=email)))
  # 각 항목마다 LDAP 서버로 전달하는 어트리뷰트 셀렉터.
  # 기본적으로 아래 기본 목록에 `map.*`의 어트리뷰트와 설정한 벤더의
  # 어트리뷰트가 더해진다. `attributes`를 직접 지정하면 목록을 그대로 쓴다.
  # 매핑과 트랜스포머에 필요한 어트리뷰트를 모두 넣거나,
  # `attributes: ['*', '+']`로 설정해 모든 어트리뷰트를 불러온다.
  attributes:
    - dn
    - entryDN
    - distinguishedName
    - entryUUID
    - objectGUID
    - ipaUniqueID
    - uid
    - cn
    - description
    - groupType
  # 서버에서 읽을 때 페이징을 끄려면 'false'로 지정하고, 페이징 동작을 자세히
  # 지정하려면 '{ pageSize: 100, pagePause: true }' 형태의 객체로 지정한다.
  paged: false
```

#### groups.set

JSON 경로(a.b.c 형태)와 그 경로에 설정할 고정 값을 여러 개 지정하는 선택 항목이다. 예를 들어 생성된 엔티티에 네임스페이스 등을 고정 값으로 넣고 싶을 때 유용하다.

```yaml
set:
  # 예시일 뿐이며 키와 값은 무엇이든 될 수 있다
  metadata.namespace: 'ldap'
```

#### groups.map

잘 알려진 엔티티 필드를 LDAP 어트리뷰트 이름에 매핑한다. 각 LDAP 결과 항목의 어트리뷰트를 어떻게 해석해 해당 엔티티 필드로 옮길지 여기서 정의한다. 모든 옵션을 기본값과 함께 아래에 보였으며, 모두 선택 사항이다.

선택 매핑을 생략해도 기본값으로 복사된다. 예를 들어 설정에 `displayName` 필드를 넣지 않아도 프로바이더는 어트리뷰트 `cn`을 엔티티 필드 `spec.profile.displayName`에 복사한다. 표시 이름처럼 대상 필드가 선택 사항이면, 가져오기 과정은 어트리뷰트가 없어도 받아들이고 대상 필드를 비워 둔다. 엔티티 이름처럼 대상 필드가 필수이면, 원본 어트리뷰트가 없을 때 검증에 실패한다.

```yaml
map:
  # 각 항목의 상대 식별 이름(relative distinguished name)을
  # 담은 어트리뷰트의 이름. 이 값은 나중에 조회할 수 있도록
  # 잘 알려진 어노테이션에 복사된다.
  rdn: cn
  # 엔티티의 metadata.name 필드 값으로 쓸
  # 어트리뷰트의 이름.
  name: cn
  # 엔티티의 metadata.description 필드 값으로 쓸
  # 어트리뷰트의 이름.
  description: description
  # 엔티티의 spec.type 필드 값으로 쓸
  # 어트리뷰트의 이름.
  type: groupType
  # 엔티티의 spec.profile.displayName 필드 값으로 쓸
  # 어트리뷰트의 이름.
  displayName: cn
  # 엔티티의 spec.profile.email 필드 값으로 쓸
  # 어트리뷰트의 이름.
  email: <nothing, left out>
  # 엔티티의 spec.profile.picture 필드 값으로 쓸
  # 어트리뷰트의 이름.
  picture: <nothing, left out>
  # 엔티티의 spec.parent 필드 값으로 쓸
  # 어트리뷰트의 이름.
  memberOf: memberOf
  # 엔티티의 spec.children 필드 값으로 쓸
  # 어트리뷰트의 이름.
  members: member
```

## 벤더 설정(선택)

모듈이 LDAP 벤더를 자동으로 감지하지 못하는 경우를 위해 선택 사항인 `vendor` 설정 절이 있다. `dn`과 `uuid` 설정의 위치, 대소문자 구분 설정을 덮어쓸 수 있다.

#### vendor.dnAttributeName

각 항목의 DN을 저장하는 어트리뷰트의 이름을 명시적으로 정의할 수 있다.

#### vendor.uuidAttributeName

각 항목의 UUID를 저장하는 어트리뷰트의 이름을 명시적으로 정의할 수 있다.

#### vendor.dnCaseSensitive

사용자·그룹 매핑에서 대소문자 구분 문제를 무시할 수 있다. true로 설정하면 `dn`, `member`, `memberOf` 값의 대소문자가 맞든 아니든 수집 과정에서 사용자·멤버를 그룹에 연결한다.

```yaml
vendor:
  # 항목의 식별 이름(DN)에 쓸 어트리뷰트 이름을 덮어쓴다.
  dnAttributeName: dn
  # 항목의 고유 식별자(UUID)에 쓸 어트리뷰트 이름을 덮어쓴다.
  uuidAttributeName: uuid
  # dn에서 오는 값과 members/memberOf 값을 모두 소문자로 강제하는 어트리뷰트.
  # dn 문자열의 대소문자 차이로 생길 수 있는 사용자·그룹 매핑 문제를 해결한다.
  dnCaseSensitive: true
```

## 프로바이더 사용자 정의

수집한 엔티티를 사용자 정의하려면 프로바이더에 사용자와 그룹용 트랜스포머를 전달할 수 있다.

`ldapOrgEntityProviderTransformsExtensionPoint`를 확장해 트랜스포머를 설정한다. 예시는 다음과 같다.

```ts title="packages/backend/src/index.ts"
import { createBackendModule } from '@backstage/backend-plugin-api';
import { ldapOrgEntityProviderTransformsExtensionPoint } from '@backstage/plugin-catalog-backend-module-ldap';
import { myUserTransformer, myGroupTransformer } from './transformers';

backend.add(
  createBackendModule({
    pluginId: 'catalog',
    moduleId: 'ldap-extensions',
    register(env) {
      env.registerInit({
        deps: {
          /* highlight-add-start */
          ldapTransformers: ldapOrgEntityProviderTransformsExtensionPoint,
          /* highlight-add-end */
        },
        async init({ ldapTransformers }) {
          /* highlight-add-start */
          ldapTransformers.setUserTransformer(myUserTransformer);
          ldapTransformers.setGroupTransformer(myGroupTransformer);
          /* highlight-add-end */
        },
      });
    },
  }),
);
```
