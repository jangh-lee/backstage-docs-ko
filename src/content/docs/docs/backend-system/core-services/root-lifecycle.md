---
title: 루트 라이프사이클 서비스
description: 루트 라이프사이클(Root Lifecycle) 서비스 문서
sidebar:
  label: 루트 라이프사이클
---

이 서비스는 라이프사이클 서비스와 같지만 루트 서비스에서만 사용해야 한다(should). 실제 라이프사이클 훅을 모아 실행하는 구현도 이 서비스에 있다. 따라서 훅을 처리하는 방식을 재정의하려면 이 서비스를 재정의해야 한다.

## 서비스 설정하기

다음 예시는 라이프사이클 서비스의 기본 구현을 원래와 다른 프로세스 이벤트를 수신하는 구현으로 재정의하는 방법을 보여 준다.

```ts
class MyCustomLifecycleService implements RootLifecycleService {
  constructor(private readonly logger: LoggerService) {}

  #isCalled = false;
  #shutdownTasks: Array<{
    hook: LifecycleServiceShutdownHook;
    options?: LifecycleServiceShutdownOptions;
  }> = [];

  addShutdownHook(
    hook: LifecycleServiceShutdownHook,
    options?: LifecycleServiceShutdownOptions,
  ): void {
    this.#shutdownTasks.push({ hook, options });
  }

  async shutdown(): Promise<void> {
    if (this.#isCalled) {
      return;
    }
    this.#isCalled = true;

    this.logger.info(`Running ${this.#shutdownTasks.length} shutdown tasks...`);
    await Promise.all(
      this.#shutdownTasks.map(async ({ hook, options }) => {
        const logger = options?.logger ?? this.logger;
        try {
          await hook();
          logger.info(`Shutdown hook succeeded`);
        } catch (error) {
          logger.error(`Shutdown hook failed, ${error}`);
        }
      }),
    );
  }
}

const backend = createBackend();

backend.add(
  createServiceFactory({
    service: coreServices.rootLifecycle,
    deps: {
      logger: coreServices.rootLogger,
    },
    async factory({ logger }) {
      return new MyCustomLifecycleService(logger);
    },
  }),
);
```
