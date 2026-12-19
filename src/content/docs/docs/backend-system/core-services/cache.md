---
title: Cache 서비스
description: Cache 서비스 문서
sidebar:
  label: Cache
---

이 서비스로 플러그인이 캐시를 다룰 수 있다. 이 서비스는 플러그인에 묶여 있으므로 플러그인 전용 네임스페이스 안에서만 값을 설정하고 가져온다.

## 설정

캐시 서비스는 `app-config.yaml`의 `backend.cache` 섹션에서 설정할 수 있다.

### 인메모리(기본값)

```yaml
backend:
  cache:
    store: memory
```

### Memcache

```yaml
backend:
  cache:
    store: memcache
    connection: user:pass@cache.example.com:11211
```

### Redis

```yaml
backend:
  cache:
    store: redis
    # 커넥션은 간단한 URL 문자열일 수 있다:
    connection: redis://localhost:6379
    # 또는 하위 클라이언트에 넘길 추가 옵션을 담은 오브젝트일 수 있다
    # (Redis 저장소에서만 지원):
    # connection:
    #   url: redis://localhost:6379
    #   pingInterval: 60000

    # 저장소별 설정(선택)
    redis:
      client:
        # 모든 캐시 키에 붙는 전역 네임스페이스 접두사
        namespace: 'my-app'
        # 네임스페이스와 플러그인 ID 사이의 구분자(기본값: ':')
        keyPrefixSeparator: ':'
        # 그 밖의 Redis 전용 옵션...
        clearBatchSize: 1000
        useUnlink: false
```

### Valkey

```yaml
backend:
  cache:
    store: valkey
    connection: redis://localhost:6379

    # 저장소별 설정(선택)
    valkey:
      # 모든 캐시 키에 붙는 전역 네임스페이스 접두사(네임스페이스와 플러그인 ID 사이의 구분자 포함)
      keyPrefix: 'my-app:'
```

### Infinispan

```yaml
backend:
  cache:
    store: infinispan

    # 저장소별 설정(선택)
    infinispan:
      servers:
        # 서버의 IP 주소나 호스트 이름(기본값: '127.0.0.1')
        - host: 127.0.0.1
          # 서버의 포트 번호(기본값: '11222')
          port: 11222
      # 캐시 이름(기본값: 'cache')
      cacheName: cache
      mediaType: application/json
      authentication:
        # 인증 사용 여부(기본값: 'false')
        enabled: true
        userName: yourusername
        password: yourpassword
        saslMechanism: PLAIN
```

백업 클러스터 지원을 포함한 전체 설정 항목은 [여기](https://docs.jboss.org/infinispan/hotrod-clients/javascript/1.0/apidocs/module-infinispan.html)에서 볼 수 있다.

### 네임스페이스 설정

Redis와 Valkey 저장소에서는 모든 캐시 키 앞에 붙을 전역 네임스페이스를 설정할 수 있다.

- **네임스페이스 없음**: 캐시 키에 플러그인 ID만 쓴다(예: `catalog:some-key`)
- **네임스페이스 있음**: 캐시 키는 `namespace:pluginId:key` 형식이다(예: `my-app:catalog:some-key`)

**Redis**에서는 `keyPrefixSeparator`가 네임스페이스와 플러그인 ID 사이에 쓸 문자를 정한다(기본값은 `:`).
**Valkey**에서는 구분자를 포함한 전체 `keyPrefix`를 지정한다. Valkey 저장소는 플러그인 ID 앞에 `namespace:` 세그먼트도 붙이므로 키는 `namespace:catalog:some-key` 형태가 된다. 단일 노드에서 `keyPrefix`를 `my-app:`으로 지정하면 `my-app:namespace:my-app:catalog:some-key`처럼 접두사가 두 번 나타난다.

**참고**: 인메모리, Memcache, Infinispan 저장소는 네임스페이스 설정을 지원하지 않으며 항상 플러그인 ID를 그대로 쓴다.

## 서비스 사용하기

다음 예시는 `example` 백엔드 플러그인에서 캐시 클라이언트를 얻고, 캐시에 값을 설정하고 가져오는 방법을 보여 준다.

```ts
import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';

createBackendPlugin({
  pluginId: 'example',
  register(env) {
    env.registerInit({
      deps: {
        cache: coreServices.cache,
      },
      async init({ cache }) {
        const { key, value } = { key: 'test:key', value: 'bob' };
        await cache.set(key, value, { ttl: 1000 });

        // .. 그 밖의 작업.

        await cache.get(key); // 'bob'
      },
    });
  },
});
```
