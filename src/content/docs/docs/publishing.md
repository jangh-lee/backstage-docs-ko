---
title: 릴리스 배포
---

<!-- This is intentionally left out of the microsite, since it only applies to the main repo -->

## npm

npm 패키지는 [`.github/workflows/deploy_packages.yml`](https://github.com/backstage/backstage/blob/master/.github/workflows/deploy_packages.yml) 워크플로의 CI/CD로 배포한다. master에 머지된 모든 커밋에서 공개 패키지의 새 버전을 확인하고, 새 버전은 자동으로 npm에 배포한다.

### 새 릴리스 만들기

릴리스는 체인지셋(changeset)이 처리하며, "Version Packages" PR이 머지될 때마다 시작된다. 보통 매주 화요일 CET 정오쯤에 한다.

## 넥스트 라인 릴리스 절차

- PR 확인: 팀에 알리고, 이 버전에 머지하려고 대기 중인 PR이 남아 있지 않은지 확인한다. 릴리스 당일이 원활하도록 시간 여유를 두고 해야 한다. 남은 PR이 있으면 메인테이너와 해당 코드의 담당자에게 릴리스 마감 기한을 알린다.
- main 브랜치 잠금
  - 다른 메인테이너가 새로 머지하지 못하도록 main 브랜치를 잠근다. 릴리스가 성공적으로 게시될 때까지 main 브랜치의 잠금을 풀지 않는다.
  - 코어 메인테이너는 관리자 오버라이드로 Version Packages PR을 포함한 마지막 PR을 머지할 수 있다.
  - 참고: 브랜치를 잠그려면 관리자 권한이 필요하다. 권한이 없으면 코어 메인테이너에게 대신 처리해 달라고 요청한다.
- [`Version Packages (next)` 풀 리퀘스트](https://github.com/backstage/backstage/pulls?q=is%3Aopen+is%3Apr+in%3Atitle+%22Version+Packages+%28next%29%22) 확인
  - Version Packages PR 제목을 보고 배포할 버전이 올바른지 확인한다. "Version Packages (next)"여야 한다.
  - [`.changeset` 폴더](https://github.com/backstage/backstage/blob/master/.changeset)의 `pre.json`을 확인한다. 위쪽 근처에 `"mode": "pre"`가 있어야 한다. `"mode": "exit"`가 있거나 파일이 없으면 메인라인 릴리스라는 뜻이다.
- 실행 중이거나 끝나지 않은 `sync_version-packages` 액션이 없는지 확인한다(<https://github.com/backstage/backstage/actions/workflows/sync_version-packages.yml>).
  - main 브랜치를 잠그면 새 액션이 만들어지지 않는다. 하지만 잠금을 푼 뒤에는 대기 중인 자동 머지 PR이 머지되면서 액션이 생길 수 있으므로 실행 중인 액션이 있는지 다시 확인한다.
- [`Version Packages (next)` 풀 리퀘스트](https://github.com/backstage/backstage/pulls?q=is%3Aopen+is%3Apr+in%3Atitle+%22Version+Packages+%28next%29%22)가 머지에 충분한 승인을 받았는지 확인한다.
  - 풀 리퀘스트의 변경 파일 중 `docs/releases` 아래에 생성된 `changelog`에서, 예상치 못한 메이저 버전 상승이 없는지 파일을 검색해 확인한다.
  - 변경 사항을 검토하고 승인한다.
  - 코어 메인테이너에게 풀 리퀘스트를 머지해 달라고 요청한다.
  - 참고: `prettier` 태스크가 통과하고 나머지가 모두 정상이면 마이크로사이트 빌드 단계는 건너뛸 수 있다.

`Version Packages (next)` 풀 리퀘스트를 머지하면 배포 워크플로가 시작된다. [배포 워크플로](https://github.com/backstage/backstage/actions/workflows/deploy_packages.yml)를 따라가며 지켜본다. 빌드가 불안정하거나 릴리스 단계에서 npm 배포 중 오류가 나는 등 불안정한 증상이 보이면 워크플로를 다시 시작하면 된다.

릴리스를 게시할 준비가 되면 Backstage Discord 서버의 비공개 `#maintainers` 채널에서 메인테이너에게 알림이 간다. 메인테이너는 알림 메시지에 링크된 게시 워크플로 페이지에서 게시 워크플로를 시작한다. 게시 워크플로 페이지에 "Run workflow"라는 드롭다운 메뉴가 있다. 이 메뉴를 열면 양식이 나타나고, 릴리스 담당자는 Discord 알림으로 받은 SHA를 붙여 넣고 워크플로를 실행한다.

릴리스를 축하한다. 이제 Discord의 [`#announcements` 채널](https://discord.com/channels/687207715902193673/705123584468582400)에 릴리스 태그를 링크한 게시물이 올라와 있어야 한다. 링크와 태그가 기대한 대로인지 확인한다. Discord에 알림이 나갔다면 main 브랜치의 잠금을 풀 수 있고, 릴리스가 끝난다.

## 메인라인 릴리스 절차

메인라인 릴리스에서 추가로 하는 단계는 다음과 같다.

- 프리 릴리스 모드를 끝내도록 [릴리스 모드를 전환](#릴리스-모드-전환)한다. 마지막 넥스트 라인 릴리스 이후에는 언제든 할 수 있다.
  - `.changeset/pre.json` <!-- do not link to pre.json, it breaks the build when it doesn't exist -->의 `mode`가 `exit`인지 확인한다. `mode: "pre"`가 있으면 넥스트 라인 릴리스라는 뜻이다.
- [`Version Packages` 풀 리퀘스트](https://github.com/backstage/backstage/pulls?q=is%3Aopen+is%3Apr+in%3Atitle+%22Version+Packages)를 확인한다.
  - "major"와 "breaking"이 언급되었는지, 이번 릴리스에서 예상한 것인지 확인한다.
  - 배포할 버전이 올바른지 확인한다.
- 릴리스 노트 작성
  - 릴리스 노트를 쓰는 템플릿(`.release-notes-template.md`)이 있다. 한 달 동안의 주요 변경 사항을 놓치지 않도록 마지막 메인라인 릴리스 직후에 미리 만들어 둘 수 있다.
  - 릴리스 달의 커뮤니티 작업을 보여 주도록 관련성이 높은 내용을 골라 싣는다.
  - 새로 추가된 패키지나 기능을 언급한다.
  - 보안 수정이 있으면 언급한다.
- 릴리스 노트 PR 작성
  - 릴리스 노트 파일을 [`/docs/releases/vx.y.0.md`](https://backstage.io/docs/releases/)로 추가한다.
  - 마지막으로 메타데이터 헤더를 뺀 내용을 복사해 [`Version Packages` 풀 리퀘스트](https://github.com/backstage/backstage/pulls?q=is%3Aopen+is%3Apr+in%3Atitle+%22Version+Packages)의 설명에 붙여 넣는다.

릴리스가 게시되면 [GitHub 리포지터리](https://github.com/backstage/backstage/releases)에서 새로 만들어진 릴리스를 편집해 텍스트 내용을 릴리스 노트로 바꾼다.

## 릴리스 모드 전환

- 프리 릴리스 모드에 들어가기: `yarn changeset pre enter next`를 실행하고 PR을 만들어 변경 사항을 머지한다.
- 프리 릴리스 모드에서 나오기: `yarn changeset pre exit`를 실행하고 PR을 만들어 변경 사항을 머지한다.
  - 메인라인 릴리스 전에 해야 한다.
- 시간이 촉박한 작업은 아니며, 다음에 나오는 릴리스에 영향을 준다.

## 긴급 릴리스 절차

**이 긴급 릴리스 절차는 Backstage 메인테이너만을 위한 것이다.**

master에 대한 PR이 하나 이상 있고 이를 패치 릴리스로 만들려면, 각 PR마다 다음 명령을 실행해 패치 릴리스 대기열에 추가한다.

```bash
yarn patch-pr <pr-number> <description>
```

이 명령은 수정 사항의 설명이 담긴 패치 파일을 `.patches/` 디렉터리에 만든다(예: `.patches/pr-12345.txt`). [sync_patch-release.yml](https://github.com/backstage/backstage/blob/master/.github/workflows/sync_patch-release.yml) 워크플로가 이 패치 파일을 자동으로 감지해 "Patch Release" PR을 만들거나 갱신한다.

워크플로는 다음을 수행한다.

- "Patch Release" PR이 없으면 자동으로 만든다.
- 패치 파일이 추가·수정·삭제되면 기존 PR을 갱신한다.
- 패치 파일이 모두 삭제되면 PR을 닫고 PR 브랜치를 삭제한다.

"Patch Release" PR이 승인되어 머지되면 패치 릴리스가 자동으로 만들어진다. 패치 릴리스가 머지된 뒤에는 패치 파일이 master 브랜치에서 자동으로 삭제된다. 이후 패치 릴리스 절차는 Discord `#maintainers` 채널의 알림부터 시작하는 일반 릴리스 절차와 같다.

위 절차가 실패하면 아래에 문서화된 수동 절차로 돌아가거나, `./scripts/patch-release-for-pr.js <pr-number> <pr-number-2> ...` 스크립트를 실행해 패치 릴리스 PR을 수동으로 만들 수 있다.

### 기존 절차

패치 스크립트가 생기기 전에 쓰던 기존의 수동 절차이며, 참고용으로 둔다.

이 예시에서는 `@backstage/plugin-foo` 패키지를 예로 들고, master 브랜치에서 현재 버전이 `6.5.0`이라고 가정한다.

Backstage `v1.18.0` 릴리스에 포함된 `@backstage/plugin-foo` 버전 `6.5.0`에 심각한 버그가 생겼다면, 다음 절차로 긴급 수정을 버전 `6.5.1`, 패치 릴리스 `v1.18.1`로 릴리스한다.

- [ ] 패치해야 하는 릴리스를 파악한다. 필요하면 항상 가장 최근의 메이저 또는 마이너 메인라인 릴리스를 패치해야 하며, 이 예시에서는 `v1.18.0`이다. 이전 메이저 버전에도 수정을 백포트해야 할 수 있다. 그 경우에는 패키지를 새 메이저 버전으로 올린 릴리스 바로 이전의 메인라인 릴리스를 패치한다.
- [ ] 패치해야 하는 릴리스마다 다음 단계를 반복한다.

  - [ ] 패치하려는 릴리스에 대한 패치 브랜치가 있는지 확인한다. 이미 패치가 있으면 기존 브랜치를 재사용한다. 브랜치 이름은 **항상** 정확히 `patch/<release>`여야 한다.

    ```bash
    git checkout v1.18.0
    git checkout -b patch/v1.18.0
    git push --set-upstream origin patch/v1.18.0
    ```

  - [ ] `patch/v1.18.0` 브랜치를 기준으로 수정용 새 브랜치를 만든다. 이름은 자유롭게 지을 수 있지만 다음 이름 패턴이 적합할 수 있다.

    ```bash
    git checkout -b ${USER}/plugin-foo-v1.18.0-fix
    ```

  - [ ] 수정을 적용하는 커밋을 하나만 만든다. 다른 내용은 넣지 않는다.
  - [ ] 영향받는 패키지의 changeset을 만든 다음, 리포지터리 루트에서 `yarn release`를 실행해 changeset을 패키지 버전 상승과 변경 로그 항목으로 변환한다. 이 변경 사항을 두 번째 `"Generated release"` 커밋으로 커밋한다.
  - [ ] 두 커밋이 담긴 기본 브랜치(`patch/v1.18.0`)로 향하는 PR을 만든다.
    - [ ] PR 본문을 추가한다. 릴리스 설명으로 쓰인다. 보통 "This release fixes ..." 같은 문장이다.
  - [ ] PR을 검토하고 `patch/v1.18.0`에 머지한다. 그러면 릴리스가 자동으로 시작된다.

- [ ] 패치 PR에서 패키지의 새 버전과 새 릴리스 버전을 찾는다. 이 값은 패키지의 `package.json`과 루트 `package.json`에 있으며, 이 예시에서는 `6.5.1`과 `v1.18.1`이다. 이 버전은 나중에 필요하다.
- [ ] PR을 머지한 뒤 `git fetch`로 패치 브랜치의 최신 버전을 받았는지 확인한다.
- [ ] 각 릴리스에 수정을 만들었으면 master 브랜치에도 수정을 적용해야 한다. 다음을 포함하는 PR을 만든다.

  - [ ] 수정 사항. 패치 브랜치에서 `git cherry-pick origin/patch/v1.18.0^`로 가져올 수 있다.
  - [ ] 패치 브랜치 끝에서 가져온, 패치된 모든 패키지의 갱신된 `CHANGELOG.md`: `git checkout origin/patch/v1.18.0 -- {packages,plugins}/*/CHANGELOG.md`. 넥스트 라인 릴리스 이후에 패치가 이루어졌다면 변경 로그에서 그 항목을 복원하고, 패치 릴리스 항목을 넥스트 라인 릴리스 항목 아래에 둬야 한다.
  - [ ] "Applied the fix from version `6.5.1` of this package, which is part of the `v1.18.1` release of Backstage." 메시지가 있는 changeset.

## 문제 해결

### GitHub 장애 등으로 릴리스 워크플로가 시작되지 않을 때

메인테이너 중 한 명에게 `master` 브랜치에서 "Unconditionally trigger the release job to run" 체크박스를 켜고 [Deploy packages](https://github.com/backstage/backstage/actions/workflows/deploy_packages.yml) 워크플로를 실행해 달라고 요청한다. 먼저 처음 실패한 릴리스 시도 이후 master에 의미 있는 변경이 푸시되지 않았는지 확인해야 한다. 이런 이유로 릴리스가 끝날 때까지 master 브랜치를 잠가 두는 것이 좋다.

### 릴리스에서 패키지는 성공적으로 게시했지만 마무리 단계에서 실패했을 때

일시적인 실패라면 릴리스 워크플로를 다시 실행해도 안전하다.

다시 실행해도 도움이 되지 않거나 도움이 되지 않을 것 같으면, 다음 단계로 릴리스를 마무리할 수 있다.

- 릴리스용 git 태그가 아직 없으면 수동으로 만든다.
- [새 GitHub 릴리스](https://github.com/backstage/backstage/releases/new)를 수동으로 만든다.
- 다음 요청으로 리포지터리 디스패치 워크플로를 실행한다. `<VERSION>`은 `v` 접두사를 **뺀** 릴리스 버전으로 바꾼다.

  ```shell
  curl -L \
    -X POST \
    -H "Accept: application/vnd.github+json" \
    -H "Authorization: Bearer $(gh auth token)" \
    -H "X-GitHub-Api-Version: 2022-11-28" \
    https://api.github.com/repos/backstage/backstage/dispatches \
    -d '{"event_type":"release-published","client_payload":{"version":"<VERSION>"}}'
  ```

- Discord의 #announcements 채널에 메시지를 수동으로 올린다.
