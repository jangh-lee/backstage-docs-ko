---
title: 사용자 정의 콜레이터 작성하기
description: Backstage용 검색 콜레이터를 직접 만드는 방법
---

콜레이터(collator)를 직접 만들어 어떤 데이터 소스든 인덱싱하고 Backstage에서
검색할 수 있게 만들 수 있다. 권장하는 방법은 내장 템플릿으로 콜레이터 모듈의
뼈대를 만든 다음 데이터를 가져오는 로직을 구현하는 것이다.

## 콜레이터 모듈 뼈대 만들기

Backstage 루트 디렉터리에서 다음 명령을 실행한다.

```bash title="From your Backstage root directory"
yarn new --select search-collator-module
```

모듈 ID를 묻는 프롬프트가 나온다. 이 ID는 패키지와 생성되는 콜레이터 클래스의
이름에 쓰인다. 이 예시에서는 `blog-posts`를 입력한다.

템플릿은 `plugins/search-backend-module-blog-posts/`에 다음 구조로 새 패키지를
만들고, 백엔드에 모듈을 자동으로 추가한다.

```ts title="packages/backend/src/index.ts"
backend.add(import('@internal/plugin-search-backend-module-blog-posts'));
```

생성된 패키지에는 다음 파일이 들어 있다.

```text
plugins/search-backend-module-blog-posts/
├── config.d.ts
├── package.json
└── src/
    ├── collator/
    │   ├── BlogPostsCollatorFactory.test.ts
    │   └── BlogPostsCollatorFactory.ts
    ├── index.ts
    └── module.ts
```

## 생성된 코드 이해하기

템플릿이 생성하는 파일 중 눈여겨볼 것은 두 가지다. 콜레이터를 검색 시스템에
연결하는 백엔드 모듈과, 문서를 가져와 내보내는 콜레이터 팩토리다.

### 백엔드 모듈

`src/module.ts` 파일은 콜레이터를 검색 인덱스에 등록하는 백엔드 모듈을 만든다.
설정에서 선택 사항인 일정을 읽고, 없으면 10분마다 실행하는 기본 일정을 쓴다.

```ts title="plugins/search-backend-module-blog-posts/src/module.ts"
import {
  coreServices,
  createBackendModule,
  readSchedulerServiceTaskScheduleDefinitionFromConfig,
} from '@backstage/backend-plugin-api';
import { searchIndexRegistryExtensionPoint } from '@backstage/plugin-search-backend-node/alpha';
import { BlogPostsCollatorFactory } from './collator/BlogPostsCollatorFactory';

const DEFAULT_SCHEDULE = {
  frequency: { minutes: 10 },
  timeout: { minutes: 15 },
  initialDelay: { seconds: 3 },
};

export const searchModuleBlogPosts = createBackendModule({
  pluginId: 'search',
  moduleId: 'blog-posts-collator',
  register({ registerInit }) {
    registerInit({
      deps: {
        config: coreServices.rootConfig,
        logger: coreServices.logger,
        scheduler: coreServices.scheduler,
        indexRegistry: searchIndexRegistryExtensionPoint,
      },
      async init({ config, logger, scheduler, indexRegistry }) {
        const scheduleConfig = config
          .getOptionalConfig('search.collators.blogPosts')
          ?.getOptionalConfig('schedule');

        const schedule = scheduleConfig
          ? readSchedulerServiceTaskScheduleDefinitionFromConfig(scheduleConfig)
          : DEFAULT_SCHEDULE;

        indexRegistry.addCollator({
          schedule: scheduler.createScheduledTaskRunner(schedule),
          factory: BlogPostsCollatorFactory.fromConfig(config, { logger }),
        });
      },
    });
  },
});
```

### 콜레이터 팩토리

`src/collator/BlogPostsCollatorFactory.ts` 파일은 `DocumentCollatorFactory`
인터페이스를 구현한다. `execute()` 메서드는 `IndexableDocument` 오브젝트를
내보내는 비동기 제너레이터다. 각 문서에는 `title`, `text`, `location` 필드가
반드시 있어야 한다.

```ts title="plugins/search-backend-module-blog-posts/src/collator/BlogPostsCollatorFactory.ts"
import { LoggerService } from '@backstage/backend-plugin-api';
import { Config } from '@backstage/config';
import {
  DocumentCollatorFactory,
  IndexableDocument,
} from '@backstage/plugin-search-common';
import { Readable } from 'node:stream';

export type BlogPostsCollatorFactoryOptions = {
  logger: LoggerService;
};

export class BlogPostsCollatorFactory implements DocumentCollatorFactory {
  public readonly type = 'blog-posts';

  private readonly logger: LoggerService;

  static fromConfig(
    _config: Config,
    options: BlogPostsCollatorFactoryOptions,
  ): BlogPostsCollatorFactory {
    return new BlogPostsCollatorFactory(options);
  }

  private constructor(options: BlogPostsCollatorFactoryOptions) {
    this.logger = options.logger;
  }

  async getCollator(): Promise<Readable> {
    return Readable.from(this.execute());
  }

  private async *execute(): AsyncGenerator<IndexableDocument> {
    this.logger.info('Collating documents for blog-posts');

    // TODO: 데이터를 가져오는 로직으로 바꾼다
    yield* [];
  }
}
```

## 콜레이터 구현하기

콜레이터가 실제로 쓸모 있으려면 자리표시자인 `execute()` 메서드를 데이터를
가져오는 로직으로 바꾼다. 내보내는 각 오브젝트에는 최소한 `title`, `text`,
`location`이 있어야 한다.

다음 예시는 내부 API에서 블로그 게시물을 가져온다.

```ts title="plugins/search-backend-module-blog-posts/src/collator/BlogPostsCollatorFactory.ts"
import { LoggerService } from '@backstage/backend-plugin-api';
import { Config } from '@backstage/config';
import {
  DocumentCollatorFactory,
  IndexableDocument,
} from '@backstage/plugin-search-common';
import { Readable } from 'node:stream';

type BlogPost = {
  id: string;
  title: string;
  body: string;
  author: string;
};

export type BlogPostsCollatorFactoryOptions = {
  logger: LoggerService;
};

export class BlogPostsCollatorFactory implements DocumentCollatorFactory {
  public readonly type = 'blog-posts';

  private readonly baseUrl: string;
  private readonly logger: LoggerService;

  static fromConfig(
    config: Config,
    options: BlogPostsCollatorFactoryOptions,
  ): BlogPostsCollatorFactory {
    const baseUrl = config.getString('blogPosts.baseUrl');
    return new BlogPostsCollatorFactory(baseUrl, options);
  }

  private constructor(
    baseUrl: string,
    options: BlogPostsCollatorFactoryOptions,
  ) {
    this.baseUrl = baseUrl;
    this.logger = options.logger;
  }

  async getCollator(): Promise<Readable> {
    return Readable.from(this.execute());
  }

  private async *execute(): AsyncGenerator<IndexableDocument> {
    this.logger.info('Collating documents for blog-posts');

    const response = await fetch(`${this.baseUrl}/blog-posts`);
    const posts: BlogPost[] = await response.json();

    for (const post of posts) {
      yield {
        title: post.title,
        text: post.body,
        location: `/blog-posts/${post.id}`,
      };
    }
  }
}
```

:::tip

데이터가 많다면 모든 레코드를 한꺼번에 메모리에 올리지 않도록 `execute()`
메서드에서 커서 기반 페이지네이션을 사용한다.

```ts
private async *execute(): AsyncGenerator<IndexableDocument> {
  let cursor: string | undefined = undefined;

  do {
    const url = cursor
      ? `${this.baseUrl}/blog-posts?cursor=${cursor}`
      : `${this.baseUrl}/blog-posts`;
    const response = await fetch(url);
    const { items, nextCursor } = await response.json();

    for (const item of items) {
      yield {
        title: item.title,
        text: item.body,
        location: `/blog-posts/${item.id}`,
      };
    }

    cursor = nextCursor;
  } while (cursor);
}
```

:::

## 콜레이터 테스트하기

생성된 테스트 파일 `src/collator/BlogPostsCollatorFactory.test.ts`는
`@backstage/plugin-search-backend-node`의 `TestPipeline`으로 콜레이터를 실행하고
출력을 검증한다. 구현에 맞게 테스트를 고친다.

```ts title="plugins/search-backend-module-blog-posts/src/collator/BlogPostsCollatorFactory.test.ts"
import { BlogPostsCollatorFactory } from './BlogPostsCollatorFactory';
import { mockServices } from '@backstage/backend-test-utils';
import { TestPipeline } from '@backstage/plugin-search-backend-node';

const mockPosts = [
  {
    id: '1',
    title: 'Getting Started',
    body: 'Welcome to our engineering blog',
    author: 'Alice',
  },
  {
    id: '2',
    title: 'Best Practices',
    body: 'Tips for writing great code',
    author: 'Bob',
  },
];

describe('BlogPostsCollatorFactory', () => {
  beforeEach(() => {
    global.fetch = jest.fn().mockResolvedValue({
      json: async () => mockPosts,
    });
  });

  it('returns a collator with the correct type', async () => {
    const factory = BlogPostsCollatorFactory.fromConfig(
      mockServices.rootConfig({
        data: { blogPosts: { baseUrl: 'http://localhost' } },
      }),
      { logger: mockServices.logger.mock() },
    );

    expect(factory.type).toBe('blog-posts');
  });

  it('runs the collator and returns documents', async () => {
    const factory = BlogPostsCollatorFactory.fromConfig(
      mockServices.rootConfig({
        data: { blogPosts: { baseUrl: 'http://localhost' } },
      }),
      { logger: mockServices.logger.mock() },
    );

    const collator = await factory.getCollator();
    const { error, documents } = await TestPipeline.fromCollator(
      collator,
    ).execute();

    expect(error).toBeUndefined();
    expect(documents).toHaveLength(2);
    expect(documents[0]).toMatchObject({
      title: 'Getting Started',
      text: 'Welcome to our engineering blog',
      location: '/blog-posts/1',
    });
  });
});
```

## 일정 설정하기

생성된 모듈은 `app-config.yaml`에서 선택 사항인 일정을 읽는다. 설정이 없으면
콜레이터는 10분마다 실행된다. 일정을 바꾸려면 다음과 같이 한다.

```yaml title="app-config.yaml"
search:
  collators:
    blogPosts:
      schedule: # SchedulerServiceTaskScheduleDefinition과 같은 옵션
        # 코드에서 쓰는 것처럼 cron, ISO 기간, "사람이 읽는 기간"을 지원한다
        initialDelay: { seconds: 90 }
        # 코드에서 쓰는 것처럼 cron, ISO 기간, "사람이 읽는 기간"을 지원한다
        frequency: { hours: 6 }
        # 코드에서 쓰는 것처럼 ISO 기간, "사람이 읽는 기간"을 지원한다
        timeout: { minutes: 3 }
```

## 검색 결과 표시 방식 바꾸기

사용자 정의 콜레이터의 검색 결과는 기본 결과 목록 항목으로 자동으로 나타난다.
결과를 표시하는 방식을 바꾸려면 사용자 정의 결과 목록 항목으로 검색 플러그인을
확장하는 프론트엔드 모듈을 만든다.

### 프론트엔드 모듈 뼈대 만들기

Backstage 루트 디렉터리에서 다음 명령을 실행한다.

```bash title="From your Backstage root directory"
yarn new --select frontend-plugin-module
```

프롬프트가 나오면 플러그인 ID에 `search`, 모듈 ID에 `blog-posts`를 입력한다.
템플릿은 `plugins/search-module-blog-posts/`에 새 패키지를 만들고
`packages/app/package.json`에 의존성으로 추가한다. 새 프론트엔드 시스템은 거기서
모듈을 자동으로 찾는다.

### 결과 목록 항목 컴포넌트 만들기

검색 결과 하나를 렌더링하는 컴포넌트를 추가한다. 각 결과에는 콜레이터가 채운
`title`, `text`, `location` 필드가 있다.

```tsx title="plugins/search-module-blog-posts/src/components/BlogPostSearchResultListItem.tsx"
import { Link } from '@backstage/core-components';
import ListItemIcon from '@material-ui/core/ListItemIcon';
import ListItemText from '@material-ui/core/ListItemText';
import { SearchDocument } from '@backstage/plugin-search-common';
import { ReactNode } from 'react';

export interface BlogPostSearchResultListItemProps {
  icon?: ReactNode;
  result?: SearchDocument;
  rank?: number;
}

export function BlogPostSearchResultListItem(
  props: BlogPostSearchResultListItemProps,
) {
  const { icon, result } = props;

  if (!result) return null;

  return (
    <>
      {icon && <ListItemIcon>{icon}</ListItemIcon>}
      <ListItemText
        primaryTypographyProps={{ variant: 'h6' }}
        primary={
          <Link noTrack to={result.location}>
            {result.title}
          </Link>
        }
        secondary={result.text}
      />
    </>
  );
}
```

### 결과 목록 항목 등록하기

생성된 `src/module.tsx`를 고쳐, 콜레이터의 결과와 일치하는 `predicate`를 가진
`SearchResultListItemBlueprint`를 등록한다. `predicate`는 결과의 `type` 필드를
확인하며, 이 값은 콜레이터 팩토리에 설정한 `type` 속성과 같아야 한다. 이
예시에서는 `blog-posts`다.

```tsx title="plugins/search-module-blog-posts/src/module.tsx"
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { SearchResultListItemBlueprint } from '@backstage/plugin-search-react/alpha';

const blogPostSearchResultListItem = SearchResultListItemBlueprint.make({
  name: 'blog-posts',
  params: {
    predicate: result => result.type === 'blog-posts',
    component: () =>
      import('./components/BlogPostSearchResultListItem').then(
        m => m.BlogPostSearchResultListItem,
      ),
  },
});

export const searchModuleBlogPosts = createFrontendModule({
  pluginId: 'search',
  extensions: [blogPostSearchResultListItem],
});
```
