---
title: Backstage 디버깅
description: 로깅이 동작하는 방식과 설정 방법
---

Backstage를 처음 로컬에서 설정하거나 코드 변경에 기여할 때는 로그 레벨을 바꾸면 시스템이 어떻게 동작하는지 파악하는 데 도움이 된다.

Backstage는 [Winston 로깅 라이브러리](https://github.com/winstonjs/winston)를 사용하며 `warn`, `info`(기본값), `debug` 같은 [`npm` 로그 레벨](https://github.com/winstonjs/winston#logging-levels)을 지원한다.

로거 인스턴스는 플러그인에도 전달되므로 플러그인도 처리 과정에 관한 정보를 남길 수 있다.

레벨은 `LOG_LEVEL` 환경 변수로 바꾼다.

예를 들어 앱을 로컬에서 실행할 때 디버그 로그를 켜려면 다음과 같이 실행한다.

```shell
LOG_LEVEL=debug yarn start
```

이제 로그에 디버깅에 쓸 수 있는 정보가 더 많이 나온다.

```text
[1] 2023-04-12T00:51:42.468Z catalog debug Skipped stitching of domain:default/artists, no changes type=plugin
[1] 2023-04-12T00:51:42.469Z catalog debug Skipped stitching of domain:default/playback, no changes type=plugin
[1] 2023-04-12T00:51:42.470Z catalog debug Processing system:default/podcast type=plugin
[1] 2023-04-12T00:51:42.470Z catalog debug Processing group:default/infrastructure type=plugin
[1] 2023-04-12T00:51:42.470Z catalog debug Processing group:default/boxoffice type=plugin
[1] 2023-04-12T00:51:42.470Z catalog debug Processing group:default/backstage type=plugin
[1] 2023-04-12T00:51:42.470Z catalog debug Processing group:default/team-a type=plugin
[1] 2023-04-12T00:51:42.519Z catalog debug Skipped stitching of group:default/acme-corp, no changes type=plugin
[1] 2023-04-12T00:51:42.520Z catalog debug Skipped stitching of group:default/backstage, no changes type=plugin
[1] 2023-04-12T00:51:42.521Z catalog debug Skipped stitching of group:default/boxoffice, no changes type=plugin
[1] 2023-04-12T00:51:42.523Z catalog debug Processing user:default/breanna.davison type=plugin
[1] 2023-04-12T00:51:42.524Z catalog debug Processing user:default/janelle.dawe type=plugin
[1] 2023-04-12T00:51:42.524Z catalog debug Processing user:default/nigel.manning type=plugin
[1] 2023-04-12T00:51:42.524Z catalog debug Processing user:default/guest type=plugin
[1] 2023-04-12T00:51:42.525Z catalog debug Processing group:default/team-b type=plugin
[1] 2023-04-12T00:51:44.057Z search info Starting collation of explore tools type=plugin
[1] 2023-04-12T00:51:44.095Z backstage info ::1 - - [12/Apr/2023:00:51:44 +0000] "GET /api/explore/tools HTTP/1.1" 200 - "-" "node-fetch/1.0 (+https://github.com/bitinn/node-fetch)" type=incomingRequest
[1] 2023-04-12T00:51:44.100Z backstage info ::1 - - [12/Apr/2023:00:51:44 +0000] "GET /api/catalog/entities?filter=metadata.annotations.backstage.io%2Ftechdocs-ref&fields=kind,namespace,metadata.annotations,metadata.name,metadata.title,metadata.namespace,spec.type,spec.lifecycle,relations&offset=0&limit=500 HTTP/1.1" 200 - "-" "node-fetch/1.0 (+https://github.com/bitinn/node-fetch)" type=incomingRequest
[1] 2023-04-12T00:51:44.104Z search info Finished collation of explore tools type=plugin
[1] 2023-04-12T00:51:44.118Z search info Collating documents for tools succeeded type=plugin documentType=tools
[1] 2023-04-12T00:51:44.119Z backstage debug task: search_index_tools will next occur around 2023-04-11T21:01:44.118-04:00 type=taskManager task=search_index_tools
```

## 디버거

### VSCode

`.vscode/launch.json`에 다음 항목을 새로 추가한다.

```json
{
  "configurations": [
    {
      "name": "Start Backstage", // 이 설정의 이름. 실행 및 디버그 패널에 표시된다.
      "type": "node", // Node.js 디버깅 설정임을 지정한다.
      "request": "launch", // 디버거가 애플리케이션을 직접 실행한다(이미 실행 중인 프로세스에 붙는 것이 아니라).
      "cwd": "${workspaceFolder}", // 현재 작업 디렉터리를 워크스페이스 루트로 정한다.
      "runtimeExecutable": "yarn", // 애플리케이션을 실행할 런타임을 지정한다. 여기서는 `yarn`으로 스크립트를 실행한다.
      "args": ["start", "--inspect"], // `yarn` 명령에 넘기는 인자. 여기서는 디버깅을 켜는 `--inspect` 플래그와 함께 `yarn start`를 실행한다.
      "skipFiles": ["<node_internals>/**"], // 디버깅 중 Node.js 내부 파일로 들어가지 않게 한다.
      "console": "integratedTerminal", // 디버거가 입출력에 통합 터미널을 쓰도록 지정한다.
      "experimentalNetworking": "off" // Node.js 22.15.0부터 --experimental-network-inspection 파라미터가 추가되지만 지금은 Yarn이 지원하지 않는다
    }
  ]
}
```

용도에 따라 설정을 여러 개 추가할 수 있다.

자세한 내용은 [VSCode 문서](https://code.visualstudio.com/docs/debugtest/debugging-configuration)를 참고한다.

### WebStorm

이 절은 WebStorm에서 Backstage용 실행 설정을 켜는 방법을 설명한다. 실행 설정을 쓰면 스테퍼와 브레이크포인트 같은 디버깅 기능을 사용할 수 있다.

1. `Run` 드롭다운 메뉴에서 `Edit Configurations`를 선택한다. 더하기 기호를 눌러 새 설정을 추가하고 `Node.js`를 선택한다.
2. `Working directory`에 `{PROJECT_DIR}/packages/backend`를 입력한다. `{PROJECT_DIR}`는 Backstage 리포지터리 경로로 바꾼다.
3. `JavaScript file`에 `{PROJECT_DIR}/node_modules/@backstage/cli/bin/backstage-cli`를 입력한다. `{PROJECT_DIR}`는 Backstage 리포지터리 경로로 바꾼다.
4. `Application parameters`에 `package start`를 입력한다.
5. 필요하면 `Environment Variables`에 `LOG_LEVEL=debug`를 입력한다.
6. `Apply`를 눌러 변경 사항을 저장한다.
7. 새로 만든 설정을 선택한 상태에서 도구 모음의 `Run` 또는 `Debug` 아이콘으로 실행한다.
