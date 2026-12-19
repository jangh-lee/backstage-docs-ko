---
title: Knex로 수동 롤백하기
description: Knex 마이그레이션을 롤백하는 방법을 안내하는 가이드
---

Knex를 직접 사용하는 가장 흔한 경우는 Backstage 인스턴스를 업그레이드할 때 적용된 **마이그레이션을 롤백**하려는 때다. 문제가 생겨 다운그레이드하려는 경우가 여기에 해당한다. `migrate:down` 명령으로 특정 마이그레이션을 롤백할 수 있다. `migrate:rollback` 명령으로는 마지막 배치(batch)의 마이그레이션을 롤백할 수 있다. 롤백하지 않고 Backstage 인스턴스를 다운그레이드하면 Knex가 마이그레이션을 손상된 것으로 표시하므로 롤백이 필요하다. 이 명령은 새 버전의 Backstage 인스턴스에서 실행해야 한다. 그래야 낮은 버전에서 마이그레이션이 손상되는 일을 피할 수 있다.

롤백하지 않고 다운그레이드하면 다음과 같은 메시지가 나올 가능성이 높다.

```sh
Backend failed to start up Error: The migration directory is corrupt, the following files are missing: 20230428155633_sessions.js
```

현재는 데이터베이스에 어떤 마이그레이션과 어떤 플러그인이 적용되었는지 확인하는 간단한 방법이 없다. 이에 관한 자세한 내용은 이 [이슈](https://github.com/backstage/backstage/issues/22439)에서 볼 수 있다.
이 가이드는 Knex로 마이그레이션을 롤백하는 간단한 방법을 다룬다. Backstage CLI에서 이를 지원할 계획이 있지만([이슈](https://github.com/backstage/backstage/issues/6366)), 지금은 필요한 경우 Knex CLI로 마이그레이션을 관리할 수 있다.

먼저 데이터베이스 접근 권한과 다루려는 플러그인의 마이그레이션 디렉터리, 두 가지가 필요하다. 데이터베이스에는 환경 변수로 접근하며, `@backstage/plugin-catalog-backend` 플러그인을 예로 든다. 대부분 플러그인 패키지 루트에 `migrations` 디렉터리가 있지만, `package.json` 파일에서 디렉터리를 확인할 수 있다.
Backstage가 데이터베이스를 다루는 방식은 [플러그인 데이터베이스 설정하기](./configuring-plugin-databases.md)에서 자세히 볼 수 있다. 이 튜토리얼은 [Knex 마이그레이션 가이드](https://knexjs.org/guide/migrations.html)를 따르므로, 명령에 관한 자세한 내용은 그곳에서 확인할 수 있다.

프로젝트 루트에서 아래 명령을 실행해 Knex를 사용할 수 있다.

먼저 마이그레이션 상태를 확인한다.

```sh
$ node_modules/.bin/knex migrate:status --connection "postgresql://$POSTGRES_USER:$POSTGRES_PASSWORD@$POSTGRES_HOST/backstage_plugin_catalog" --client pg --migrations-directory node_modules/@backstage/plugin-catalog-backend/migrations/
Using environment: production
Found 2 Completed Migration file/files.
20211229105307_init.js
20240113144027_assets-namespace.js
No Pending Migration files Found.
```

이제 `20240113144027_assets-namespace.js`라는 특정 마이그레이션을 롤백한다.

```sh
$ node_modules/.bin/knex migrate:down 20240113144027_assets-namespace.js --connection "postgresql://$POSTGRES_USER:$POSTGRES_PASSWORD@$POSTGRES_HOST/backstage_plugin_catalog" --client pg --migrations-directory node_modules/@backstage/plugin-catalog-backend/migrations/
Using environment: production
Batch 2 rolled back the following migrations:
20240113144027_assets-namespace.js
```

마이그레이션 상태를 다시 확인해 롤백됐는지 확인한다.

```sh
$ node_modules/.bin/knex migrate:status --connection "postgresql://$POSTGRES_USER:$POSTGRES_PASSWORD@$POSTGRES_HOST/backstage_plugin_catalog" --client pg --migrations-directory node_modules/@backstage/plugin-catalog-backend/migrations/
Using environment: production
Found 1 Completed Migration file/files.
20211229105307_init.js
Found 1 Pending Migration file/files.
20240113144027_assets-namespace.js
```

이번에는 현재 마이그레이션 버전을 가져오는 `migrate:currentVersion`을 사용한다. 아직 실행된 마이그레이션이 없으면 "none"을 반환한다.

```sh
$ node_modules/.bin/knex migrate:currentVersion --connection "postgresql://$POSTGRES_USER:$POSTGRES_PASSWORD@$POSTGRES_HOST/backstage_plugin_catalog" --client pg
Using environment: production
Current Version: 20240113144027
```
