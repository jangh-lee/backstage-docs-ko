---
title: Codemod 활용
description: 업그레이드와 대규모 마이그레이션 때 Backstage Codemod 레지스트리의 레시피를 적용한다.
---

대상 독자: 개발자와 관리자

패키지 버전을 올리고 create-app / Upgrade Helper의 diff를 검토한 뒤에는 [Backstage codemods](https://github.com/backstage/codemods) 리포지터리의 <em>레시피</em>를 실행한다. 레시피는 [Codemod 레지스트리](https://go.codemod.com/backstage)에 있는, 순서가 정해진 소스 변환 모음이다. 레시피는 [Codemod CLI](https://docs.codemod.com/cli)로 실행한다.

예전의 `@backstage/codemods` npm 패키지는 이것과 다르다. 그 패키지는 이 리포지터리에서 없어졌다.

레시피는 두 종류가 있다.

1. <em>버전별 마이그레이션 레시피</em>는 특정 Backstage 릴리스에서 생긴 기계적인 깨짐(이름 변경, 그 릴리스에 포함된 API 변경 등)을 고친다.
2. <em>기타 레시피</em>는 원하는 시점에 따로 일정을 잡아 진행하는 더 큰 마이그레이션(예: Material-UI에서 Backstage UI로)을 다룬다.

## 버전별 마이그레이션 레시피

업그레이드할 때 대상 릴리스에 맞는 버전별 레시피를 포함한다. 릴리스 `<major>.<minor>.0`의 패키지 이름은 `@backstage/v<major>-<minor>-0-migration-recipe`다. 먼저 드라이 런으로 실행한 뒤 적용한다.

```shell
# 예: Backstage 1.52.0으로 업그레이드
yarn dlx codemod run @backstage/v1-52-0-migration-recipe \
  --target . \
  --dry-run

yarn dlx codemod run @backstage/v1-52-0-migration-recipe \
  --target .
```

대상 버전의 레시피가 없으면 이 단계를 건너뛴다. 게시된 레시피는 [codemods README](https://github.com/backstage/codemods)에 나열되어 있다.

## 레시피를 실행한 뒤

리포지터리에서 `TODO(backstage-codemod)`를 검색해 표시된 곳을 각각 해결한다. 레시피 범위에 들지 않아 직접 바꿔야 하는 부분은 해당 레시피의 README에서 확인한다.

## 기타 레시피

기타 레시피는 특정 릴리스 하나에 속하지 않는 마이그레이션용이다. 해당 마이그레이션을 하려는 것이 아니면 일상적인 버전 업그레이드에서는 건너뛴다.

### Material-UI 4에서 Backstage UI로

[`mui-to-bui-migration` 스킬](../ai/skills.md)은 이 레시피를 실행하고 남은 부분을 마무리하는 작업을 지원한다. 독립 가이드를 따라 직접 마이그레이션하는 것도 지원한다. 기계적인 변경에는 레시피를 권장하지만, 어느 쪽을 쓸지는 사용자의 선택을 따른다. 독립 가이드 방식은 codemod 실행이 필요 없다.

레시피를 사용하려면 [mui4-to-bui-migration-recipe README](https://github.com/backstage/codemods/tree/main/codemods/misc/mui4-to-bui-migration-recipe)를 읽은 뒤 드라이 런으로 실행하고 적용한다.

```shell
yarn dlx codemod run @backstage/mui4-to-bui-migration-recipe \
  --target . \
  --dry-run

yarn dlx codemod run @backstage/mui4-to-bui-migration-recipe \
  --target .
```

## 다음 단계

- 레시피 색인: [github.com/backstage/codemods](https://github.com/backstage/codemods)
- 레지스트리: [go.codemod.com/backstage](https://go.codemod.com/backstage)
- 업그레이드 절차: [Backstage를 최신으로 유지하기](../getting-started/keeping-backstage-updated.md)
