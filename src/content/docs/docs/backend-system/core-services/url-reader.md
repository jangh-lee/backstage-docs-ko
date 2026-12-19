---
title: URL 리더
description: URL 리더(Url Reader) 서비스 문서
sidebar:
  label: URL 리더
---

플러그인은 사용자가 설정한 특정 통합과 통신해야 한다. 흔히 쓰는 통합으로는 GitHub, BitBucket, GitLab 같은 버전 관리 시스템(VCS)이 있다. 이런 통합은 `app-config.yaml` 파일의 `integrations` 섹션에서 설정한다.

URL 리더는 기본적으로 이런 VCS 리포지터리에 저장된 파일과 폴더를 인증과 함께 읽는 래퍼다.

## 서비스 사용하기

다음 예제는 `example` 백엔드 플러그인에서 URL 리더 서비스를 받아 GitHub 리포지터리의 파일과 디렉터리를 읽는 방법을 보여 준다.

```ts
import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import os from 'os';

createBackendPlugin({
  pluginId: 'example',
  register(env) {
    env.registerInit({
      deps: {
        urlReader: coreServices.urlReader,
      },
      async init({ urlReader }) {
        const buffer = await urlReader
          .read('https://github.com/backstage/backstage/blob/master/README.md')
          .then(r => r.buffer());

        const tmpDir = os.tmpdir();
        const directory = await urlReader
          .readTree(
            'https://github.com/backstage/backstage/tree/master/packages/backend',
          )
          .then(tree => tree.dir({ targetDir: tmpDir }));
      },
    });
  },
});
```

### GitHub 요청 사용자 정의하기

GitHub 리더가 리소스를 가져오는 방식을 사용자 정의하려면 `GithubUrlReader.createFactory`에
Fetch API 구현을 넘긴다. 예를 들어 glob 검색이 보내는 요청을 로그로 남길 수 있다.
나중에 일치하는 파일을 읽을 때 보내는 개별 blob 요청도 포함된다.

```ts
import {
  GithubUrlReader,
  UrlReaders,
} from '@backstage/backend-defaults/urlReader';

const reader = UrlReaders.create({
  config,
  logger,
  factories: [
    GithubUrlReader.createFactory({
      fetch: (input, init) => {
        logger.debug('Fetching a GitHub resource');
        return fetch(input, init);
      },
    }),
  ],
});
```

이 리더는 GitHub URL만 처리한다. 다른 리더는 각자의 fetch 구현을 그대로 쓴다.
자격 증명 프로바이더는 요청을 따로 보낸다.

## 사용자 정의 URL 리더 제공하기

내부용 리더나 직접 만든 리더를 서비스 팩토리로 백엔드에 제공할 수도 있다. 다음 예제는 사용자 정의 URL 리더를 만들어 백엔드에 제공하는 방법을 보여 준다.

```ts title="packages/backend/src/index.ts"
import { createBackend } from '@backstage/backend-defaults';
import {
  ReaderFactory,
  urlReaderFactoriesServiceRef,
} from '@backstage/backend-defaults/urlReader';
import {
  createServiceFactory,
  UrlReaderService,
} from '@backstage/backend-plugin-api';
import { Config } from '@backstage/config';

class CustomUrlReader implements UrlReaderService {
  static factory: ReaderFactory = ({ config, treeResponseFactory }) => {
    const reader = new CustomUrlReader(config);
    const predicate = (url: URL) => url.host === 'myCustomDomain';
    return [{ reader, predicate }];
  };

  constructor(private readonly config: Config) {}
  // 이 예제에서는 read, readTree, search 메서드 구현을 생략한다
}

const customReader = createServiceFactory({
  service: urlReaderFactoriesServiceRef,
  deps: {},
  async factory() {
    return CustomUrlReader.factory;
  },
});

const backend = createBackend();
// 다른 플러그인과 모듈의 backend.add()는 생략한다
backend.add(customReader);
```

## URL 리더 작성하기

모든 URL 리더가 같은 방식으로 동작하도록 하려고 한다. 따라서 가능하면
`UrlReaderService` 인터페이스의 모든 메서드를 구현하는 것이 좋다. 다만 그중 하나만
먼저 구현하고 나머지는 이슈로 만들어 두어도 괜찮다.

유스케이스가 다른 사용자에게도 도움이 된다면 새 URL 리더를 오픈 소스로 공개할 수 있다. 별도 패키지로 내거나 URL 리더의
[`default` 팩토리](https://github.com/backstage/backstage/blob/ce2ca68f07ad3334401d3277b989bf145b728a64/packages/backend-defaults/src/entrypoints/urlReader/lib/UrlReaders.ts#L82-L102)
메서드를 고치면 된다. 새 코어 URL 리더를 구현하기 전에 Backstage 리포지터리에 이슈를 만들어 유스케이스를 논의하고 피드백을 받는 것을 권장한다.

URL 리더 작성의 일반 지침은 다음과 같다.

#### `readUrl`

`readUrl` 메서드는 사용자 친화적인 URL을 받는다. 사람이 브라우저에서 프로바이더를
둘러보다가 자연스럽게 복사할 수 있는 URL이다.

- ✅ 올바른 URL:
  `https://github.com/backstage/backstage/blob/master/ADOPTERS.md`
- ❌ 올바르지 않은 URL:
  `https://raw.githubusercontent.com/backstage/backstage/master/ADOPTERS.md`
- ❌ 올바르지 않은 URL: `https://github.com/backstage/backstage/ADOPTERS.md`

URL을 받으면 `readUrl`은 사용자 친화적인 URL을 프로바이더 API 요청에 쓸 수 있는
API URL로 바꾼다.

그런 다음 `readUrl`은 프로바이더 API에 인증된 요청을 보내고, 파일 내용과 `ETag`(프로바이더가 지원하는 경우)가 담긴 응답을 반환한다.

#### `readTree`

`readTree` 메서드도 `read`처럼 사용자 친화적인 URL을 받지만, URL은 트리를
가리켜야 한다(리포지터리의 루트일 수도 있고 하위 디렉터리일 수도
있다).

- ✅ 올바른 URL: `https://github.com/backstage/backstage`
- ✅ 올바른 URL: `https://github.com/backstage/backstage/blob/master`
- ✅ 올바른 URL: `https://github.com/backstage/backstage/blob/master/docs`

프로바이더의 API 문서에서 zip이나 tarball을 내려받을 수 있는 API 엔드포인트를
찾는다. 트리 전체(예: 리포지터리)를 내려받은 뒤, 사용자가 하위 트리만 원하면
걸러 낼 수 있다. 일부 API는 경로를 받아 내려받는 아카이브에 하위 트리만 담아
주기도 한다.

#### `search`

`search` 메서드는 URL의 glob 패턴을 받아 쿼리와 일치하는 파일 목록을
반환한다.

- ✅ 올바른 URL:
  `https://github.com/backstage/backstage/blob/master/**/catalog-info.yaml`
- ✅ 올바른 URL: `https://github.com/backstage/backstage/blob/master/**/*.md`
- ✅ 올바른 URL:
  `https://github.com/backstage/backstage/blob/master/*/package.json`
- ✅ 올바른 URL: `https://github.com/backstage/backstage/blob/master/README`

여기서는 `readTree`의 핵심 로직으로 트리 안의 모든 파일을 추출하고 `url`의 패턴과
일치하는 파일을 반환하면 된다.

### 캐싱

위의 모든 메서드는 ETag 기반 캐싱을 지원한다. ETag 없이 메서드를 호출하면 응답에
리소스의 ETag가 담긴다(이상적으로는 프로바이더가 반환한 ETag를 그대로 전달하는 것이
좋다). ETag와 함께 호출하면 먼저 ETag를 비교하고, 리소스가 바뀌지 않았으면
`NotModifiedError`를 반환한다. 이 방식은 실제 HTTP 헤더인
[`ETag`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/ETag)와
[`If-None-Match`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/If-None-Match)와
매우 비슷하다.
