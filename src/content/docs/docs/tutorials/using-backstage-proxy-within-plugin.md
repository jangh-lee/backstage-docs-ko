---
title: 플러그인 안에서 Backstage 프록시 사용하기
description: Backstage 프록시를 통해 백엔드와 연동하는 API 바인딩을 만드는 방법을 안내하는 가이드
---

이 가이드는 Backstage 외부에 배포된 기존 API로 가는 간단한 프록시를 설정하고,
Backstage 프론트엔드 플러그인 안에서 그 API로 요청을 보내는 방법을 안내한다.

플러그인에서 API에 접근해야 한다면 Backstage는
[세 가지 방법](../plugins/call-existing-api.md)을 제공한다.

1. [API에 직접 접근](../plugins/call-existing-api.md#issuing-requests-directly)할 수 있다.
1. 프론트엔드 플러그인과 함께 API를 구현한다면 [백엔드 플러그인](../plugins/backend-plugin.md)을 만들 수 있다.
1. 이미 있는 API로 프록시하도록 Backstage를 설정할 수 있다.

**목차**

- [Backstage 프록시 설정하기](#backstage-프록시-설정하기)
- [Backstage 프록시로 API 호출하기](#backstage-프록시로-api-호출하기)
- [옵션 1: 프론트엔드 플러그인에서 프록시 직접 호출하기](#옵션-1-프론트엔드-플러그인에서-프록시-직접-호출하기)
- [옵션 2: API 클라이언트 인터페이스 정의하기](#옵션-2-api-클라이언트-인터페이스-정의하기)
  - [API 클라이언트 인터페이스 정의하기](#api-클라이언트-인터페이스-정의하기)
  - [API 클라이언트 만들기](#api-클라이언트-만들기)
  - [플러그인에 ApiRef 함께 묶기](#플러그인에-apiref-함께-묶기)
  - [컴포넌트에서 API 사용하기](#컴포넌트에서-api-사용하기)

## Backstage 프록시 설정하기

플러그인의 API가 _<https://api.myawesomeservice.com/v1>_ 에 호스팅되어 있다고 하자.
이 API를 Backstage 안에서 `/api/proxy/<your-proxy-uri>`로 접근하게 하고,
`X-Custom-Source`라는 기본 헤더도 추가하려고 한다. `app-config.yaml`에 다음을 추가해야 한다.

```yaml
proxy:
  endpoints:
    '/<your-proxy-uri>':
      target: https://api.myawesomeservice.com/v1
      headers:
        X-Custom-Source: backstage
```

프록시 설정 옵션에 관한 자세한 내용은
[프록시 절](../plugins/proxying.md)에서 볼 수 있다.

## Backstage 프록시로 API 호출하기

앞 단계를 따랐다면 이제 `${backend-url}/api/proxy/<your-proxy-uri>`를 호출해 API에 접근할 수 있다.
`backend-url`을 참조하는 이유는 Backstage 백엔드가 프록시를 만들고 실행하기 때문이다.
Backstage는 프론트엔드를 백엔드와 독립적으로 실행할 수 있는 구조다. 그래서 API를 호출할 때는
HTTP 호출 앞에 백엔드 URL을 붙여야 한다.

서비스를 호출하는 권장 패턴은 두 가지다. 프론트엔드 플러그인에서
`discoveryApi`와 `fetchApi`를 직접 쓰는 방법과, 호출을 [유틸리티 API](../api/utility-apis.md)로 감싸는 방법이다.

## 옵션 1: 프론트엔드 플러그인에서 프록시 직접 호출하기

프론트엔드 플러그인에서 `fetchApi`와 `discoveryApi`를 사용해 알맞은
프록시 엔드포인트를 호출한다.

```tsx title="plugins/my-awesome-plugin/src/components/AwesomeUsersTable.tsx"
import {
  useApi,
  discoveryApiRef,
  fetchApiRef,
} from '@backstage/core-plugin-api';
import { Progress, Alert } from '@backstage/core-components';
import { useAsync, useMountEffect } from '@react-hookz/web';
import { myAwesomeApiRef } from '../../api';

export const AwesomeUsersTable = () => {
  const fetchApi = useApi(fetchApiRef);
  const discoveryApi = useApi(discoveryApiRef);

  const [{ status, result, error }, { execute }] = useAsync(async () => {
    const baseUrl = await discoveryApi.getBaseUrl('proxy');
    // 앞서 백엔드 프록시에 설정한 대로
    const resp = await fetchApi.fetch(`${baseUrl}/<your-proxy-uri>`);
    if (!resp.ok) throw new Error(resp.statusText);
    return resp.json();
  });

  useMountEffect(execute);

  // ...
};
```

## 옵션 2: API 클라이언트 인터페이스 정의하기

이 절에서는 API 클라이언트를 [유틸리티 API](../api/utility-apis.md)로 감싸는 단계를 설명한다.

- [`createApiRef`](https://backstage.io/api/stable/functions/_backstage_frontend-plugin-api.index.createApiRef.html)로
  새 [`ApiRef`](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.ApiRef.html)를 만든다.
- [`createApiFactory`](https://backstage.io/api/stable/functions/_backstage_frontend-plugin-api.index.createApiFactory.html)로
  플러그인에 [`ApiFactory`](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.ApiFactory.html)를 등록한다.
  이 팩토리는 API 구현을 감싸고, `ApiRef`를 그 구현에 연결하며,
  Backstage에 인스턴스를 만드는 방법을 알려 준다.
- 마지막으로 [`useApi`](https://backstage.io/api/stable/functions/_backstage_frontend-plugin-api.index.useApi.html)를 호출해
  컴포넌트에서 API를 사용한다.

### API 클라이언트 인터페이스 정의하기

앞의 예제에 이어, _<https://api.myawesomeservice.com/v1>_ 에 다음 엔드포인트가 있다고 가정한다.

| 메서드                   | 설명                    |
| :----------------------- | :---------------------- |
| `GET /users`             | 사용자 목록을 반환한다  |
| `GET /users/{userId}`    | 사용자 한 명을 반환한다 |
| `DELETE /users/{userId}` | 사용자를 삭제한다       |

다음은 Backstage의 `apiRef` 스타일에 맞춘 이 API의 정의 예제다.

```ts
/* src/api.ts */
import { createApiRef } from '@backstage/core-plugin-api';

export interface User {
  name: string;
  email: string;
}

export interface MyAwesomeApi {
  url: string;
  listUsers: () => Promise<List<User>>;
  getUser: (userId: string) => Promise<User>;
  deleteUser: (userId: string) => Promise<boolean>;
}

export const myAwesomeApiRef = createApiRef<MyAwesomeApi>({
  id: 'plugin.my-awesome-api.service',
});
```

### API 클라이언트 만들기

`myAwesomeApiRef`는 Backstage 안에서 플러그인의 API 클라이언트를 참조할 때 쓰는 값이다.
API 참조 자체는 전역 싱글턴 객체이며, 인스턴스화된 API를 참조할 수 있게 해 준다.
실제 구현은 다음과 비슷하다.

```ts
/* src/api.ts */

/* ... */

import { DiscoveryApi, FetchApi } from '@backstage/core-plugin-api';

export class MyAwesomeApiClient implements MyAwesomeApi {
  discoveryApi: DiscoveryApi;
  fetchApi: FetchApi;

  constructor({discoveryApi, fetchApi}: {discoveryApi: DiscoveryApi, fetchApi: FetchApi}) {
    this.discoveryApi = discoveryApi;
    this.fetchApi = FetchApi;
  }

  private async fetch<T = any>(input: string, init?: RequestInit): Promise<T> {
    // 앞서 백엔드 프록시에 설정한 대로
    const proxyUri = `${await this.discoveryApi.getBaseUrl('proxy')}/<your-proxy-uri>`;

    const resp = await this.fetchApi.fetch(`${proxyUri}${input}`, init);
    if (!resp.ok) throw new Error(resp.statusText);
    return await resp.json();
  }

  async listUsers(): Promise<List<User>> {
    return await this.fetch<List<User>>('/users');
  }

  async getUser(userId: string): Promise<User> {
    return await this.fetch<User>(`/users/${userId}`);
  }

  async deleteUser(userId: string): Promise<boolean> {
    return await this.fetch<boolean>(
      `/users/${userId}`,
      { method: 'DELETE' }
    );
  }
```

> 자세한 내용은 [DiscoveryApi](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.DiscoveryApi.html)
> 또는 [FetchApi](https://backstage.io/api/stable/types/_backstage_frontend-plugin-api.index.FetchApi.html) 문서를 참고한다.

### 플러그인에 ApiRef 함께 묶기

마지막 조각은 `myAwesomeApiRef`를 `MyAwesomeApiClient` 객체의 팩토리와 함께 묶는 것이다.
보통 플러그인의 `src` 디렉터리 안에 있는 `plugin.ts` 파일에서 한다. 앞의 코드를
`api.ts` 파일에 추가했다고 가정하면 다음과 같다.

```ts
/* src/plugin.ts */
import { myAwesomeApiRef, MyAwesomeApiClient } from './api';
import {
  createPlugin,
  createRouteRef,
  createApiFactory,
  createRoutableExtension,
  createComponentExtension,
  discoveryApiRef,
  fetchApiRef,
} from '@backstage/core-plugin-api';

//...

export const myCustomPlugin = createPlugin({
  id: '<your-plugin-name>',

  // myAwesomeApiRef용 팩토리를 설정한다
  apis: [
    createApiFactory({
      api: myAwesomeApiRef,
      deps: {
        discoveryApi: discoveryApiRef,
        fetchApi: fetchApiRef,
      },
      factory: ({ discoveryApi, fetchApi }) =>
        new MyAwesomeApiClient({ discoveryApi, fetchApi }),
    }),
  ],
});
```

### 컴포넌트에서 API 사용하기

이제 플러그인 코드 안에서 Backstage 훅
[`useApi`](https://backstage.io/api/stable/functions/_backstage_frontend-plugin-api.index.useApi.html)로 API에 접근할 수 있다.

```ts title="plugins/my-awesome-plugin/src/components/AwesomeUsersTable.tsx"
import { useApi } from '@backstage/core-plugin-api';
import { myAwesomeApiRef } from '../../api';
import { useAsync, useMountEffect } from '@react-hookz/web';

export const AwesomeUsersTable = () => {
  const apiClient = useApi(myAwesomeApiRef);

  const [{ status, result, error }, { execute }] = useAsync(async () => {
    const users = await apiClient.listUsers();
    return users;
  }, [apiClient]);

  useMountEffect(execute);

  // ...
};
```
