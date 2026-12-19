---
title: 쿠버네티스 리소스 감시하기
description: Backstage 플러그인에서 쿠버네티스 리소스 변경을 실시간으로 스트리밍하기
sidebar:
  label: 감시(watch)
---

Kubernetes 백엔드 플러그인은 `KubernetesWatcher` 인터페이스에 `watchResource()`
메서드를 제공한다. 플러그인 작성자는 이 메서드로 쿠버네티스 API의 리소스 변경을
실시간으로 스트리밍할 수 있다. 기존 `get`, `list` 작업에 대응하는 watch 작업이며,
오류 처리 패턴도 같다.

## 동작 방식

이 메서드는 `?watch=true`로 쿠버네티스 API에 오래 유지되는 HTTP 커넥션을 열고
이벤트를
[비동기 이터레이터](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/for-await...of)로
내보낸다. 각 이벤트는 클러스터 안 리소스의 변경(생성, 수정, 삭제) 하나를
나타낸다.

스트림 처리 파이프라인은 다음과 같다.

1. `?watch=true`를 붙인 HTTP GET이 스트리밍 커넥션을 연다.
2. 응답 본문을 줄 단위로 구분된 JSON 파서로 흘려보낸다.
3. 각 줄을 파싱해 `KubernetesWatchEvent`로 변환한다.
4. 비동기 제너레이터가 이벤트를 호출자에게 내보낸다.

## 사용법

```typescript
// watcher는 @backstage/plugin-kubernetes-node의
// KubernetesWatcher 인터페이스로 사용할 수 있다

for await (const event of watcher.watchResource(
  {
    clusterDetails,
    credential,
    group: '', // 코어 API 그룹은 빈 문자열
    apiVersion: 'v1',
    plural: 'pods',
  },
  { namespace: 'default', labelSelector: 'app=myapp' },
)) {
  if (event.type === 'ERROR') {
    logger.error(`Watch error: ${event.error.errorType}`);
    break;
  }

  const obj = event.object as any;
  logger.info(`${event.type}: ${obj.metadata.name}`);
}
```

## 이벤트 유형

쿠버네티스 API는 다음 이벤트 유형을 보내며, 모두 지원한다.

| 이벤트 유형 | 설명                                                     |
| ---------- | --------------------------------------------------------------- |
| `ADDED`    | 리소스가 생성되었거나 감시 시작 시점에 이미 존재한다.        |
| `MODIFIED` | 리소스가 업데이트되었다.                                         |
| `DELETED`  | 리소스가 제거되었다.                                         |
| `BOOKMARK` | 현재 리소스 버전의 체크포인트(최소한의 오브젝트). |
| `ERROR`    | 만료된 리소스 버전 같은 오류가 발생했다.         |

`ADDED`, `MODIFIED`, `DELETED` 이벤트는 `object` 필드에 쿠버네티스 오브젝트 전체를,
`resourceVersion` 필드에 리소스 버전을 담는다. `BOOKMARK` 이벤트는 최소한의
오브젝트(보통 `metadata.resourceVersion`만)를 담는다. `ERROR` 이벤트에는
`errorType`과 `statusCode`가 있는 구조화된 `KubernetesFetchError`가 들어 있다.

## 감시 옵션

`KubernetesWatchOptions` 인터페이스는 다음 파라미터를 지원한다.

| 옵션                 | 타입                        | 설명                                                                                                                                                       |
| ---------------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `namespace`            | `string`                    | 감시할 네임스페이스(클러스터 범위 리소스는 생략한다).                                                                                                           |
| `labelSelector`        | `string`                    | 리소스를 거르는 레이블 셀렉터.                                                                                                                               |
| `resourceVersion`      | `string`                    | 감시를 시작할 리소스 버전.                                                                                                                          |
| `timeoutSeconds`       | `number`                    | 감시 커넥션의 서버 측 타임아웃.                                                                                                                     |
| `allowWatchBookmarks`  | `boolean`                   | 효율적인 버전 추적을 위해 북마크 이벤트를 켠다.                                                                                                            |
| `sendInitialEvents`    | `boolean`                   | 현재 상태를 재현하는 합성 이벤트로 스트림을 시작하고, `k8s.io/initial-events-end` 어노테이션이 붙은 북마크로 끝낸다. Kubernetes 1.32+(베타)가 필요하다. |
| `resourceVersionMatch` | `'NotOlderThan' \| 'Exact'` | 리소스 버전 제약을 적용하는 방식. `sendInitialEvents`를 쓸 때는 서버가 감시 캐시에서 응답할 수 있도록 `NotOlderThan`으로 설정한다.                |
| `signal`               | `AbortSignal`               | 반복 루프 밖에서 감시를 취소하는 abort 시그널.                                                                                                 |

## 그룹이 있는 API 리소스 감시하기

이름이 있는 API 그룹의 리소스를 감시하려면 그룹, 버전, 복수형 이름을
지정한다.

```typescript
for await (const event of watcher.watchResource(
  {
    clusterDetails,
    credential,
    group: 'stable.example.com',
    apiVersion: 'v1',
    plural: 'crontabs',
  },
  { namespace: 'production' },
)) {
  // 이벤트를 처리한다
}
```

## 오류 처리

watch 메서드는 기존 `get`, `list` 작업과 같은 '오류를 데이터로' 패턴을 따른다.
오류를 예외로 던지지 않고 이벤트로 내보내므로, 사용하는 쪽에서는 같은
`for await` 루프에서 오류를 처리한다.

오류는 세 가지로 나뉜다.

- **HTTP 오류**(예: 401 Unauthorized, 404 Not Found): 메서드가 `ERROR` 이벤트
  하나를 내보내고 멈춘다. 오류 유형은 `get`/`list` 작업과 같은 상태 코드
  매핑으로 정한다.
- 쿠버네티스 API의 **스트림 오류**(예: 만료된 리소스 버전일 때의 410 Gone):
  스트림 안에서 `ERROR` 유형 이벤트로 도착하며, 사용하는 쪽에 그대로 전달된다.
- **잘못된 형식의 JSON**: 유효하지 않은 줄은 로그로 남기고 건너뛰며, 스트림은
  중단되지 않는다.

## 인증

watch 메서드는 Kubernetes 백엔드 플러그인의 나머지 부분과 같은 인증 방식을
재사용한다. 서버 측 인증 프로바이더(`serviceAccount`,
`googleServiceAccount`, `aws`, `azure`, `localKubectlProxy`)는 감시 커넥션에서
동작한다. 클라이언트 측 인증 프로바이더(`google`, `oidc`, `aks`)는 지원하지
않는다. watcher가 오래 유지되는 백엔드 커넥션으로 실행되어 브라우저를 거치는
자격 증명을 갱신할 수 없기 때문이다.

## 취소

반복 루프 밖에서 감시를 멈추려면 `AbortSignal`을 전달한다.

```typescript
const controller = new AbortController();

// 30초 뒤에 감시를 취소한다
setTimeout(() => controller.abort(), 30_000);

for await (const event of watcher.watchResource(
  {
    clusterDetails,
    credential,
    group: '',
    apiVersion: 'v1',
    plural: 'pods',
  },
  { namespace: 'default', signal: controller.signal },
)) {
  // 이벤트를 처리한다. 시그널이 발생하면 루프가 깔끔하게 끝난다
}
```

`for await` 루프를 빠져나와도 감시가 멈추고 내부 HTTP 커넥션이 정리된다.

## 제약 사항

- **자동 재연결이 없다.** 감시 커넥션이 끝나면(타임아웃, 네트워크 오류, 서버 측
  연결 끊김 등) 사용하는 쪽에서 다시 연결해야 한다. 마지막으로 받은 이벤트의
  `resourceVersion`을 사용하면 변경을 놓치지 않고 이어서 감시할 수 있다.
- **인포머 동작이 없다.** 이 메서드는 저수준 감시 기본 요소다. 로컬 캐시를
  유지하거나, list-watch 초기화를 자동으로 하거나, 주기적인 재동기화를 처리하지
  않는다. 이런 상위 수준 패턴은 watch API 위에 직접 만들 수 있다.
- **호출 한 번에 리소스 유형 하나.** `watchResource()`를 한 번 호출하면 리소스
  유형 하나를 감시한다. 여러 리소스 유형을 감시하려면 따로따로 호출한다.
