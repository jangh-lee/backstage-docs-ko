---
title: 드라이 런 테스트
description: 액션에서 드라이 런 테스트를 활성화하고 구현하는 방법
---

스캐폴더(Scaffolder) 템플릿은 스캐폴더 액션의 드라이 런(dry run) 기능으로 테스트할 수 있다. 이 기능을 쓰면 GitHub에 웹훅을 만드는 것 같은 실제 변경을 환경에 가하지 않고 스캐폴더 액션 실행 결과를 시뮬레이션할 수 있다. 스캐폴더 액션에서 드라이 런을 활성화하면, 스캐폴더 템플릿에서 쓰는 액션에 처리 로직을 추가해 드라이 런 상황에서 액션이 어떻게 동작할지 정의할 수 있다.

<a id="enabling-dry-run-testing"></a>

## 드라이 런 테스트 활성화하기

스캐폴더 액션에서 드라이 런을 활성화하려면, 액션 동작을 정의하는 함수에서 `createTemplateAction`의 설정 오브젝트에 `supportsDryRun: true`를 추가해야 한다.

```typescript
export function exampleAction() {
  return createTemplateAction<{
    example: string;
  }>({
    id: 'action:example',
    description: 'Example action',
    schema: {
      input: {
        type: 'object',
        properties: {
          example: {
            title: 'example',
            type: 'string',
          },
        },
      },
    },
    supportsDryRun: true,
    async handler(ctx) {
      ...
    },
  });
}
```

<a id="adding-handling-for-dry-run"></a>

## 드라이 런 처리 추가하기

드라이 런 처리를 추가하려면, 액션 동작을 정의하는 함수에서 `createTemplateAction`에 전달하는 설정 오브젝트의 핸들러 안에 `ctx.isDryRun` 검사를 추가해야 한다. 검사를 통과하면 민감하지 않은 입력을 출력하는 것처럼 드라이 런에서 기대하는 작업을 수행할 수 있다.

```typescript
async handler(ctx) {
      ...

      // 드라이 런이면 로그를 남기고 반환한다
      if (ctx.isDryRun) {
        ctx.logger.info(`Dry run complete`);
        return;
      }

      ...
    },
```

<a id="testing-dry-run-handling"></a>

## 드라이 런 처리 테스트하기

드라이 런 처리에 대한 테스트도 추가해야 한다. 예를 들면 다음과 같다.

```typescript
  it('should not perform action during dry run', async () => {
    ...

    // 드라이 런에 필요한 속성을 담은 컨텍스트 오브젝트를 만든다
    const ctx = {
      ...mockContext,
      isDryRun: true,
      input: {
        ...
      },
    };

    // 컨텍스트로 핸들러를 호출한다
    await action.handler(ctx);

    expect(...);
  });
```
