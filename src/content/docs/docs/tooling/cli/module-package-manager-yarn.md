---
title: Yarn 패키지 매니저 모듈
description: Yarn 패치 참조를 검증하는 CLI 명령.
---

Yarn 패키지 매니저 모듈(`@backstage/cli-module-package-manager-yarn`)은 Yarn 패치 참조, 로컬 패치 파일, `yarn.lock`이 서로 맞는지 검증한다. 프로젝트가 Backstage 패키지에 패치를 적용했다면, 패키지 버전이 `backstage.json`에서 선택한 Backstage 릴리스와 맞는지도 확인한다.

로컬에서 수정한 Backstage 패키지의 Yarn 패치를 만드는 방법은 [임시 패치 생성](../local-dev/linking-local-packages.md#generating-temporary-patches)을 참고한다.

이 명령은 Yarn 2 이상에서 쓸 수 있는 Yarn 고유의 `patch:` 프로토콜을 검증한다. Yarn Classic 리포지터리에서 `patch-package` 같은 도구로 관리하는 패치는 검사하지 않는다.

## pm verify-patches

Yarn 리포지터리의 루트에서 이 명령을 실행한다.

```shell
yarn backstage-cli pm verify-patches
```

이 명령은 루트와 워크스페이스의 `package.json` 파일에서 `resolutions`, `dependencies`, `devDependencies`, `optionalDependencies`, `peerDependencies`에 있는 `patch:` 참조를 검사한다. 다음 문제를 모두 모아서 보고한 뒤 실패로 종료한다.

- 로컬 패치 파일이 없거나 어디에서도 참조하지 않는 경우.
- 패치 참조가 `yarn.lock`과 일치하지 않는 경우.
- 패치한 `@backstage/*` 패키지가 선택한 Backstage 릴리스에 없거나 맞지 않는 경우.

기본적으로 이 명령은 읽기 전용이다. Yarn을 실행하거나 의존성을 설치하거나 프로젝트 파일을 쓰지 않는다. `yarn install --immutable`과 함께 사용한다. immutable 설치는 해석된 의존성 상태를 보호하고, 이 명령은 패치 선언과 선택한 Backstage 릴리스가 서로 맞는지 검증한다.

릴리스를 업그레이드한 뒤에도 프로젝트가 관리하는 Backstage 패치가 이전 패키지 버전에 고정되어 있다면 `--fix`로 보수적인 수정을 시도할 수 있다.

```shell
yarn backstage-cli pm verify-patches --fix
```

수정 대상은 루트 `resolutions`에 있는, 정확한 버전을 지정한 `@backstage/*` 패치로 한정한다. 이 명령은 오래된 패치 중 수정할 수 있는 것을 모두 선택한 Backstage 릴리스의 버전으로 갱신하고, 락 파일만 갱신하는 Yarn 설치를 한 번 실행한다. 패치한 패키지의 버전을 낮추지는 않는다. 그 뒤 결과에 일반 검증을 실행한다. 설치 중에는 의존성 빌드 스크립트를 비활성화하며, 리포지터리에 설정된 Yarn 바이너리, 플러그인, 레지스트리 설정을 사용한다. `--fix` 모드는 Yarn 3 이상이 필요하다.

수정은 작업 중인 체크아웃에서 직접 이루어진다. 설치나 최종 검증이 실패하면 `package.json`과 `yarn.lock`을 원래대로 복원한다. 깨끗한 단독 체크아웃에서 실행한다. 갑자기 중단되면 일부 변경이 남을 수 있다. 선언이 모호하거나 패치가 더 이상 깔끔하게 적용되지 않으면, 이 명령은 원래의 검증 실패를 그대로 내고 종료한다. 이 경우 직접 고쳐야 한다.

Backstage 버전을 자동으로 올릴 때는 이 명령을 다음 순서로 실행할 수 있다.

```shell
yarn backstage-cli versions:bump
yarn backstage-cli pm verify-patches --fix
```

오프라인이나 미러 환경에서는 `BACKSTAGE_MANIFEST_FILE`을 로컬 릴리스 매니페스트로, 또는 `BACKSTAGE_VERSIONS_BASE_URL`을 릴리스 매니페스트를 가져올 기본 URL로 설정한다.
