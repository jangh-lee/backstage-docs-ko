---
title: Backstage 프로파일링
description: Backstage 애플리케이션의 성능 병목 찾기
---

프로파일링은 코드의 성능 병목을 찾는 데 도움이 된다. 이 가이드는 Backstage 애플리케이션의 백엔드와 프론트엔드를 모두 프로파일링하는 방법을 설명한다.

## 백엔드

백엔드를 프로파일링하려면 `--inspect` 플래그를 붙여 백엔드를 시작한다.

```shell
yarn workspace backend start --inspect
# 이 리포지터리에서는 `yarn workspace example-backend start --inspect`
```

그다음 Chrome DevTools로 `chrome://inspect`에 접속해 `Open dedicated DevTools for Node` 링크를 클릭하면 백엔드를 프로파일링할 수 있다.

`Performance` 탭에서 `Start` 버튼을 눌러 새 녹화를 시작한다. 데이터를 어느 정도 기록한 뒤 `Stop` 버튼을 눌러 녹화를 멈춘다. 녹화 결과로 백엔드 실행의 플레임 그래프가 나타나며, 성능 문제를 찾는 데 도움이 된다.

`Memory` 탭으로 백엔드의 메모리 사용량을 프로파일링하고 메모리 누수 가능성을 찾을 수도 있다.

데이터가 너무 많이 쌓이지 않도록 짧은 시간 동안 프로파일링하는 것부터 시작하기를 권장한다.

### 스트레스 테스트

프로파일링 효과를 높이려면 도구로 애플리케이션에 부하를 더 줄 수 있다. [AutoCannon](https://www.npmjs.com/package/autocannon)이 그런 도구이며, 애플리케이션의 API 엔드포인트에 스트레스 테스트를 할 수 있다. `npm install -g autocannon`으로 전역 설치한다.

API 엔드포인트에 접근하려면 백엔드에 정적 토큰을 설정해야 한다. `app-config.yaml` 파일에 다음 설정을 추가한다.

```yaml
backend:
  auth:
    externalAccess:
      - type: static
        options:
          token: autocannon12345
          subject: autocannon
```

자세한 내용은 [서비스 간 인증](../../auth/service-to-service-auth.md) 문서를 참고한다. 스트레스 테스트는 다음 명령으로 실행한다.

```shell
autocannon -H "Authorization=Bearer autocannon12345" http://localhost:7007/api/catalog/entities
```

더 많은 명령 옵션은 AutoCannon 문서를 참고한다.

## 프론트엔드

프론트엔드는 Chrome이나 Firefox용 `React DevTools` 확장 프로그램으로 프로파일링할 수 있다. 확장 프로그램은 Chrome 웹 스토어나 Firefox 부가 기능 웹 사이트에서 내려받을 수 있다.

프로파일링을 시작하려면 `yarn start`로 애플리케이션을 시작하고 브라우저에서 인스펙터를 연다. `Profiler` 탭(맨 오른쪽)에서 `Start profiling` 버튼을 눌러 녹화를 시작한다. 페이지를 이동하며 데이터를 기록한 뒤 `Stop profiling` 버튼을 눌러 녹화를 멈춘다.
