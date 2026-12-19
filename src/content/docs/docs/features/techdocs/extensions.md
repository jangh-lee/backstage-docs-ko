---
title: TechDocs 백엔드 익스텐션
description: 내장 TechDocs 익스텐션 포인트를 사용하는 방법
sidebar:
  label: TechDocs 익스텐션 사용하기
---

TechDocs 백엔드 플러그인은 다음 익스텐션 포인트를 제공한다.

- `techdocsPreparerExtensionPoint`
  - 사용자 정의 문서 [PreparerBase 익스텐션](https://backstage.io/api/stable/types/_backstage_plugin-techdocs-node.PreparerBase.html)을 등록한다
  - 특정 엔티티 유형에 맞는 사용자 정의 문서 유형을 만들고 싶을 때 적합하다
- `techdocsBuildsExtensionPoint`
  - 빌드 단계의 Winston 로그 트랜스포트를 오버라이드할 수 있다(기본적으로 콘솔에는 로그를 남기지 않는다)
  - [DocsBuildStrategy](https://backstage.io/api/stable/interfaces/_backstage_plugin-techdocs-node.DocsBuildStrategy.html)를 오버라이드할 수 있다
- `techdocsPublisherExtensionPoint`
  - 사용자 정의 문서 퍼블리셔를 등록한다
- `techdocsGeneratorExtensionPoint`
  - 사용자 정의 [TechdocsGenerator](https://backstage.io/api/stable/classes/_backstage_plugin-techdocs-node.TechdocsGenerator.html)를 등록한다

익스텐션 포인트는 `@backstage/plugin-techdocs-backend`에서 내보낸다.

## 예제

### TechDocs 빌드 단계 세부 정보를 콘솔에 기록하기

기본적으로 TechDocs 빌드 단계는 UI에 로그를 남기지만 콘솔에는 남기지 않는다. 하지만
`techdocsBuildsExtensionPoint`로 TechDocs 빌드 로그용 사용자 정의 Winston
트랜스포트를 설정할 수 있다.

다음은 콘솔에 로그를 남기는 예다.

```typescript jsx title="packages/backend/src/extensions/techDocsExtension.ts"
import { techdocsBuildsExtensionPoint } from '@backstage/plugin-techdocs-backend';
import { createBackendModule } from '@backstage/backend-plugin-api';
import { transports } from 'winston';

export const techDocsExtension = createBackendModule({
  pluginId: 'techdocs',
  moduleId: 'techdocs-build-log-transport-extension',
  register(env) {
    env.registerInit({
      deps: {
        build: techdocsBuildsExtensionPoint,
      },
      async init({ build }) {
        // 물론 여기에는 어떤 사용자 정의 트랜스포트든 쓸 수 있다...
        build.setBuildLogTransport(new transports.Console());
      },
    });
  },
});
```

그런 다음 이 익스텐션을 백엔드에 등록한다.

```typescript jsx title="packages/backend/src/index.ts"
import {techDocsExtension} from "./extensions/techDocsExtension";
...
backend.add(techDocsExtension);
```
