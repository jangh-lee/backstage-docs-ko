---
title: 사용자 정의 액션 단위 테스트
description: 액션 테스트를 작성하는 방법
sidebar:
  label: 액션 테스트 작성하기
---

단위 테스트는 사용자 정의 액션 기능의 회귀를 막는 데 도움이 된다. 사용자 정의 액션의 핵심인 `createTemplateAction` 함수는 목(mock)으로 만들기 어려울 수 있다. 이를 도와주는 헬퍼 메서드가 있다.

## 컨텍스트 목 만들기

`createTemplateAction` 입력 객체의 `handler` 속성은 컨텍스트를 받는다. 아래 코드로 목 컨텍스트를 만들 수 있다.

```typescript
import { createMockActionContext } from '@backstage/plugin-scaffolder-node-test-utils';

const mockContext = createMockActionContext({
  input: { repoUrl: 'dev.azure.com?repo=repo&owner=owner&organization=org' },
});

await action.handler(mockContext);

expect(mockContext.output).toHaveBeenCalledWith(
  'remoteUrl',
  'https://dev.azure.com/organization/project/_git/repo',
);
```

### 컨텍스트 객체 안의 워크스페이스 목 만들기

주의할 점이 하나 있다. `it` 안에서 `createMockActionContext`를 호출하려면
`workspacePath`를 제공해야 한다. 기본적으로 `createMockActionContext`는
`import { createMockDirectory } from '@backstage/backend-test-utils';`를 사용해 워크스페이스를 만들어 준다. 아래 코드를 사용하면 `createMockActionContext` 함수의 기본 워크스페이스를 쓰지 않고 `workspacePath`를 직접 지정할 수 있다.

```typescript
describe('github:autolinks:create', async () => {
  const workspacePath = createMockDirectory().resolve('workspace');
  // ...

  it('should call the githubApis for creating alphanumeric autolink reference', async () => {
    // ...
    await action.handler(
      createMockActionContext({
        input: {
          repoUrl: 'github.com?repo=repo&owner=owner',
          keyPrefix: 'TICKET-',
          urlTemplate: 'https://example.com/TICKET?query=<num>',
        },
        workspacePath,
      }),
    );
    //...
  });
});
```

## Config 코어 서비스 목 만들기

아래 사용자 정의 액션처럼 `handler(ctx)` 실행 중에 Config 코어 서비스가 필요하다면, `@backstage/config` 패키지의 `ConfigReader` 함수로 `mockContext`를 만들어 컨텍스트 객체를 목으로 대신할 수 있다.

```typescript
// custom-action.ts
import { Config } from '@backstage/config';

export const customActionRequiringConfigCoreService = (config: Config) => {
  const fieldRequiringValueFromConfig = config.getString('app.service.url');
  return createTemplateAction({
    ...
    async handler(ctx) {
      // config 상수가 필요한 코드
      ctx.logger.info(fieldRequiringValueFromConfig);
    }
  })
}
```

```typescript
// custom-action.test.ts
import { ConfigReader } from '@backstage/config';
import { customActionRequiringConfigCoreService } from './custom-action.ts';
...
const mockConfig = new ConfigReader({
  app: {
    service: {
      url: 'https://api.service.io/graphql',
      apiKeyId: '123',
      apiKeySecret: '123abc',
    },
  },
});
...
const action = customActionRequiringConfigCoreService(mockConfig);
await action.handler({
  ...mockContext
})
```

## Cache 코어 서비스 목 만들기

위의 `Config 코어 서비스 목 만들기` 절과 비슷하게, 사용자 정의 액션이 함수 입력으로 Cache 코어 서비스 객체를 받는다면 다음과 같이 목으로 대신할 수 있다.

```typescript
import { CacheService } from '@backstage/backend-plugin-api';

const mockCacheServiceMethods = {
  get: jest.fn(),
  set: jest.fn(),
  delete: jest.fn(),
};

const mockCacheService = mockCacheServiceMethods as unknown as CacheService;

const action = customActionRequiringCacheCoreService(mockCacheService);
...
```
