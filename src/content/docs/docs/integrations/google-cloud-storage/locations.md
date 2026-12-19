---
title: Google Cloud Storage 로케이션
description: Google Cloud Storage와의 통합을 설정한다
sidebar:
  label: 로케이션
---

Backstage 카탈로그는 GCS(Google Cloud Storage) 버킷에 저장된 yaml 파일에서
엔티티를 가져올 수 있다. 이런 엔티티를 수집하려면 먼저
`GoogleGcs` 통합을 활성화해야 한다.

## 설정

통합을 설정하려면 Backstage 백엔드에 적절한 자격 증명을 추가한다. 방법은 크게
두 가지다. `clientEmail`과 `privateKey`를 명시적으로 지정하거나, Google Storage
SDK가 자격 증명을 자동으로 찾게 하는 것이다.

### 명시적 자격 증명

명시적 자격 증명은 다음 형식으로 지정한다.

```yaml
integrations:
  googleGcs:
    clientEmail: ${GCS_CLIENT_EMAIL}
    privateKey: ${GCS_PRIVATE_KEY}
```

그런 다음 Backstage를 실행할 때 환경 변수 `GCS_CLIENT_EMAIL`과
`GCS_PRIVATE_KEY`가 설정되어 있는지 확인한다.

### Google 자격 증명 자동 탐색

이 통합은 Google Storage SDK를 사용하므로, 명시적 자격 증명을 제공하지 않고
SDK가 자동으로 찾게 할 수도 있다.

이 방법을 쓰려면 `app-config.yaml`의 `integrations` 섹션에 빈 `googleGcs` 오브젝트를 반드시 추가해야 한다.

```yaml
integrations:
  googleGcs: {}
```

탐색 방법 중 하나는 `GOOGLE_APPLICATION_CREDENTIALS`라는 환경 변수를 두고
JSON 서비스 계정 키의 파일 경로를 값으로 지정하는 것이다.

Google Storage SDK에 자격 증명을 제공하는 다른 방법과 자세한 내용은
[이 문서 페이지][google gcs docs]를 참고한다.

## 사용법

이 통합으로 GCS 버킷에서 엔티티를 가져오려면 Google 콘솔에서 가져올 파일을
찾는다. 그런 다음 `Authenticated URL`을 복사해 `register component` 양식의
텍스트 상자에 붙여 넣는다. 이 URL은
`https://storage.cloud.google.com/<bucket>/<path>/catalog-info.yaml` 형태다.

[google gcs docs]: https://cloud.google.com/docs/authentication/production#auth-cloud-implicit-nodejs
