---
title: 시작하기
description: 시작하기 문서
---

::::note
이 문서는 새 Backstage 앱의 기본값인 새 프론트엔드 시스템을 기준으로 쓰였다. Backstage 앱이 아직 기존 프론트엔드 시스템을 쓴다면 대신 [이 가이드의 기존 프론트엔드 시스템 버전](./getting-started--old.md)을 읽는다.
::::

아직 Backstage를 설정하지 않았다면 [여기](../../getting-started/index.md)에서 시작한다.

TechDocs는 Backstage에서 플러그인으로 동작하므로 TechDocs를 쓰려면 Backstage를 사용해야 한다. 기본 `@backstage/create-app@latest` 템플릿으로 새로 스캐폴딩한 Backstage 앱에는 TechDocs가 처음부터 설치되어 프론트엔드와 백엔드 양쪽에 연결되어 있다.

이제 필요에 맞게 설정을 조정해 보자.

## 설정하기

TechDocs 설정은 세 가지 주요 설정을 바탕으로 한다.

- `builder` - 문서를 TechDocs 백엔드로 로컬에서 생성할지, Backstage 밖에서 빌드·게시한 뒤 설정된 퍼블리셔에서 가져와 표시할지 정한다.
- `generator` - 문서를 `mkdocs`를 실행하는 Docker 이미지로 생성할지, 로컬에 설치한 `mkdocs`로 생성할지 정한다.
- `publisher` - 생성된 문서를 저장할 위치를 지정한다. 로컬 서버나 Google Cloud Storage 버킷 같은 다른 위치를 쓸 수 있다.

기본적으로 TechDocs는 `app-config.yaml`에 다음과 같이 설정되어 있다.

```yaml
techdocs:
  builder: 'local' # Alternatives - 'external'
  generator:
    runIn: 'docker' # Alternatives - 'local'
  publisher:
    type: 'local' # 'googleGcs', 'awsS3' 등 지원하는 다른 퍼블리셔도 쓸 수 있다. 전체 목록은 설정 문서를 본다.
```

이 기본 설정으로 빠르게 시작할 수 있다. 컴포넌트 문서는 다음과 같이 처리된다.

- **builder = local** - TechDocs 백엔드가 문서를 생성하고 스토리지에 게시한 뒤 생성된 문서를 보여 준다.
- **generator.runIn = docker** - `mkdocs`가 들어 있는 techdocs-container Docker 이미지를 띄워 문서를 처리한다. Docker 이미지는 TechDocs가 자동으로 받아 온다.
- **publisher.type = local** - 생성된 문서 파일을 로컬에 저장한다. 기본 위치는 `@backstage/plugin-techdocs-backend/static/docs`이며, `techdocs.publisher.local.publishDirectory`로 경로를 바꿀 수 있다.

`generator`와 `publisher` 설정은 더 세밀하게 조정할 수 있다. **전체 설정 참조는 [TechDocs 설정 옵션](configuration.md)을 참고한다.**

### TechDocs 백엔드가 문서를 생성해야 할까?

```yaml
techdocs:
  builder: 'local'
```

문서는 CI/CD에서 생성하기를 권장한다. 자세한 내용은 [TechDocs 아키텍처](architecture.md)의 "기본(Basic)"과 "권장(Recommended)" 절을 읽는다. 하지만 빠르게 시작하고 싶다면 `techdocs.builder`를 `'local'`로 설정해 TechDocs 백엔드가 문서 사이트를 생성하게 한다. `'external'`로 설정하면 Backstage는 각 엔티티의 CI/CD 파이프라인에서 사이트를 생성해 어딘가의 스토리지에 저장한다고 가정한다.

`techdocs.builder`가 `'external'`이면 TechDocs는 생성된 모든 문서가 담긴 스토리지에서 정적 파일을 제공하는, 사실상 읽기 전용에 가까운 방식으로 동작한다.

### 스토리지(퍼블리셔) 선택하기

TechDocs는 생성된 문서 사이트를 어디에 저장하고 어디에서 가져올지 알아야 한다. 이는 [퍼블리셔](./concepts.md#techdocs-publisher)가 관리한다. 예: Google Cloud Storage, Amazon S3, Backstage 서버의 로컬 파일 시스템.

Backstage를 처음 써 보는 "기본" 구성에서는 로컬 파일 시스템을 써도 괜찮다. 나중에 [클라우드 스토리지 사용하기](./using-cloud-storage.md)를 검토한다.

```yaml
techdocs:
  builder: 'local'
  publisher:
    type: 'local'
```

<a id="disabling-docker-in-docker-situation-optional"></a>

### Docker in Docker 상황 피하기(선택)

`techdocs.builder`가 `'external'`이면 이 단계를 건너뛰어도 된다.

TechDocs 백엔드 플러그인은 mkdocs가 설치된 Docker 컨테이너를 실행해 소스 파일(마크다운)에서 문서 프론트엔드를 생성한다. Docker로 Backstage를 배포한다면 Backstage Docker 컨테이너가 TechDocs 백엔드를 위해 또 다른 Docker 컨테이너를 실행하려 한다는 뜻이다.

이 문제를 피할 수 있는 설정이 있다. `app-config.yaml`에 값을 설정해 TechDocs 제너레이터가 mkdocs를 `local`로 실행할지 `docker`로 실행할지 알려 줄 수 있다. 설정이 없으면 기본값은 `docker`로 실행하는 것이다.

```yaml
techdocs:
  builder: 'local'
  publisher:
    type: 'local'
  generator:
    runIn: local
```

`generator.runIn`을 `local`로 설정하면 환경이 TechDocs와 호환되는지 직접 확인해야 한다.

pip로 `mkdocs`와 `mkdocs-techdocs-core` 패키지를 설치해야 하며, 필요하면 OS 패키지 관리자(예: apt)로 `graphviz`와 `plantuml`도 설치한다.

`Dockerfile`의 `USER node` 바로 위에 다음 줄을 넣으면 된다.

```dockerfile
RUN apt-get update && \
    apt-get install -y python3 python3-pip python3-venv && \
    rm -rf /var/lib/apt/lists/*

ENV VIRTUAL_ENV=/opt/venv
RUN python3 -m venv $VIRTUAL_ENV
ENV PATH="$VIRTUAL_ENV/bin:$PATH"

RUN pip3 install mkdocs-techdocs-core
```

요구 버전은 바뀔 수 있으므로 [`Dockerfile`](https://github.com/backstage/techdocs-container/blob/main/Dockerfile)을 확인해 버전을 맞춰야 한다.

Debian 기반 Docker 컨테이너에서는 Python 패키지를 OS 패키지 관리자로 설치하거나 가상 환경 안에 설치해야 한다([관련 PEP](https://peps.python.org/pep-0668/) 참고). 대안으로 [pipx](https://pypa.github.io/pipx/) 같은 도구로 격리된 환경에 Python 패키지를 설치할 수 있다.

위 Dockerfile 스니펫은 최신 `mkdocs-techdocs-core` 패키지를 설치한다. 버전 번호는 해당 [변경 로그](https://github.com/backstage/mkdocs-techdocs-core#changelog)에서 찾을 수 있다. 버전을 고정하려면 아래 예를 참고한다.

```dockerfile
RUN pip3 install mkdocs-techdocs-core==1.2.3
```

참고: Python 3.11 이상을 권장한다.

> 주의: `mkdocs-techdocs-core` 패키지는 다른 모든 Python 패키지를 설치한 뒤에 설치한다. 일부 의존성의 올바른 버전을 받으려면 순서가 중요하다.

## TechDocs 애드온 사용하기

TechDocs 애드온 프레임워크를 쓰면 문서 페이지에 React 컴포넌트를 렌더링할 수 있다. 설치 방법, 사용할 수 있는 애드온 모듈, 사용 예는 별도의 [TechDocs 애드온 가이드](./addons.md)를 참고한다.

## 더 읽을거리

- [문서 만들고 게시하기](creating-and-publishing.md)
- [README로 돌아가기](README.md)
