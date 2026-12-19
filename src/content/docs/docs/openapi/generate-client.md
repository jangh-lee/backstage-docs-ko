---
title: OpenAPI 스펙으로 클라이언트 생성
description: 주어진 OpenAPI 스펙의 클라이언트를 만드는 방법
---

## `repo-tools package schema openapi generate client`로 클라이언트를 생성하려면?

### 사전 준비

1. OpenAPI 파일의 `info.title`을 다음과 같이 플러그인 ID로 설정한다.

```yaml
info:
  # your pluginId
  title: catalog
```

2. 새로 생성한 클라이언트를 담을 플러그인을 찾거나 새로 만든다. 현재는 완전히 새로운 플러그인을 생성하는 기능은 지원하지 않고 클라이언트 파일만 생성한다.

3. 생성된 디렉터리를 루트 `.prettierignore` 파일에 추가한다.

```text
**/src/schema/openapi/generated/**
```

생성된 코드는 Prettier로 포맷하지 않으므로 생성기가 내보낸 모습 그대로 유지된다. 생성할 때는 ESLint 자동 수정이 계속 적용된다. 이 항목이 없으면 리포지터리 전체에 Prettier를 실행할 때 생성된 파일이 다시 쓰여, 생성기가 만든 결과와 달라진다.

### 클라이언트 생성

1. `yarn backstage-repo-tools package schema openapi generate --client-package <directory>`를 실행한다. 그러면 `<directory>/src/schema/openapi/generated`에 생성된 내용을 담는 새 폴더가 만들어진다.
2. `src/schema/openapi/generated` 상위 폴더의 하위 폴더에서는 아무것도 import할 필요가 없다. 필요한 것은 모두 `src/schema/openapi/generated/index.ts` 파일에서 접근할 수 있다. 주요 항목은 다음과 같다.
3. `DefaultApiClient` - 해당 스펙에 접근하는 데 사용하는 클라이언트다.
4. 요청·응답 타입 - 인덱스에서 가져올 수 있으며 스펙의 이름과 일치한다.

### 요청 취소

생성된 모든 클라이언트 메서드는 요청 옵션에서 선택 사항인 `signal`을 받는다. 호출자가 소유한 `AbortSignal`을 전달하면 같은 클라이언트로 보낸 다른 호출에 영향을 주지 않고 개별 요청을 취소할 수 있다.

```ts
const controller = new AbortController();
const request = client.getEntityByUid(
  { path: { uid } },
  { token, signal: controller.signal },
);

controller.abort();
await request;
```

기본 fetch 전송 방식에서는 `controller.abort()`를 호출하면 요청이 `AbortError`로 거부된다. 타임아웃이 필요한 호출자는 호출마다 새 `AbortSignal.timeout(10_000)`을 전달하면 된다.
