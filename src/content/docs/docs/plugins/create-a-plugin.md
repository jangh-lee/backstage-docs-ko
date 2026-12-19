---
title: Backstage 플러그인 생성
description: Backstage 플러그인을 만드는 방법
---

:::caution[레거시 문서]

이 페이지는 **기존 프론트엔드 시스템**용 플러그인을 만드는 방법을 설명한다. 새 프론트엔드 시스템으로 플러그인을 만들려면 [프론트엔드 플러그인 만들기](../frontend-system/building-plugins/01-index.md)를 참고한다. 백엔드 플러그인은 [백엔드 플러그인과 모듈 만들기](../backend-system/building-plugins-and-modules/01-index.md)를 참고한다.

:::

Backstage 플러그인은 Backstage에 기능을 추가한다.

## 플러그인 생성

새 프론트엔드 플러그인을 만들려면 먼저 `yarn install`을 실행해 의존성을 설치했는지 확인한다. 그런 다음 프로젝트 루트에서 다음 명령을 실행한다. 이 명령은 [`backstage-cli new --select plugin`](../tooling/cli/module-new.md#new)을 실행하는 단축 명령이다.

```bash
yarn new
```

그런 다음 `frontend-plugin`을 선택한다.

![새 플러그인을 만들 때의 출력 예시](../assets/getting-started/create-plugin_output.png)

입력한 ID를 바탕으로 새 Backstage 플러그인이 만들어진다. 플러그인은 자동으로 빌드되어 Backstage 앱에 추가된다.

> Backstage 앱이 이미 실행 중이라면(`yarn start`) `http://localhost:3000/my-plugin`으로 이동해 새 플러그인의 기본 페이지를 바로 볼 수 있다.

![브라우저에서 실행 중인 새 플러그인 예시](../assets/plugins/my-plugin_screenshot.png)

플러그인 디렉터리에서 `yarn start`를 실행해 플러그인만 따로 띄울 수도 있다. yarn 워크스페이스 명령을 쓰는 방법도 있다. 예를 들면 다음과 같다.

```bash
yarn workspace @backstage/plugin-my-plugin start # --check도 지원한다
```

이렇게 플러그인을 띄우면 반복 개발 속도가 빠르고, 시작과 핫 리로드도 빠르다. 로컬 개발 용도로만 쓰며, 설정은 플러그인의 `dev/` 디렉터리 안에 있다.

### 다른 플러그인 라이브러리 패키지 유형

선택할 수 있는 다른 플러그인 라이브러리 패키지 유형도 있다. 새 플러그인을 만들 때 유형을 선택하려면 `yarn new`를 실행한다. 그러면 다음과 같이 만들려는 플러그인의 유형을 묻는다.

![선택할 수 있는 플러그인 유형 목록](../assets/plugins/create-plugin_types.png)
