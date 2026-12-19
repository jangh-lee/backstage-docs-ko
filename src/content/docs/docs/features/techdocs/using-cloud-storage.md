---
title: TechDocs 생성 파일에 클라우드 스토리지 사용하기
description: TechDocs 생성 파일에 클라우드 스토리지 사용하기
---

[TechDocs 아키텍처](./architecture.md)에서는 TechDocs가 문서를 렌더링할 때 쓰는
생성된 정적 파일을 어디에 저장할지 고를 수 있다. "기본" 설정과 "권장" 설정 모두
Google GCS, Amazon AWS S3 같은 클라우드 스토리지 프로바이더를 추가할 수 있다. "기본"
설정에서 TechDocs는 기본값으로 `techdocs-backend` 플러그인의 로컬 파일 시스템을
사용한다. 권장 설정에서는 클라우드 스토리지 중 하나가 있어야 한다. 자세한 내용은
TechDocs 아키텍처 문서 페이지를 참고한다.

이 페이지에서는 클라우드 스토리지를 활성화하는 방법을 설명한다.

<a id="configuring-google-gcs-bucket-with-techdocs"></a>

## TechDocs에 Google GCS 버킷 설정하기

GCP와 관련된 다음 단계의 최신 안내는
[Google Cloud 공식 문서](https://googleapis.dev/nodejs/storage/latest/index.html#quickstart)를
따른다.

**1. `app-config.yaml`에 `techdocs.publisher.type` 설정하기**

`techdocs.publisher.type`을 `'googleGcs'`로 설정한다.

```yaml
techdocs:
  publisher:
    type: 'googleGcs'
```

**2. GCS 버킷 만들기**

TechDocs 사이트 전용 Google Cloud Storage 버킷을 만든다.
techdocs-backend가 이 버킷에 문서를 퍼블리시한다. TechDocs는 여기서 파일을 가져와
Backstage에서 문서를 제공한다. 버킷 이름은 전역에서 고유하다는 점에 유의한다.

`app-config.yaml`의 `techdocs.publisher.googleGcs.bucketName` 설정을 방금 만든
버킷 이름으로 지정한다. `techdocs.publisher.googleGcs.projectId`는 버킷이 속한
Google Cloud 프로젝트의 ID로 지정한다.

```yaml
techdocs:
  publisher:
    type: 'googleGcs'
    googleGcs:
      bucketName: 'name-of-techdocs-storage-bucket'
      projectId: 'name-of-project'
```

**3a. (권장) 환경 변수로 인증하기**

GCS Node.js 클라이언트는 Google Cloud 인증에 `GOOGLE_APPLICATION_CREDENTIALS` 환경
변수를 자동으로 사용한다. Compute Engine, Google Kubernetes Engine 등에서는 이미
설정되어 있을 수 있다. 자세한 내용은
<https://cloud.google.com/docs/authentication/production>을 참고한다.

**3b. app-config.yaml로 인증하기**

(3a)를 원하지 않고 서비스 계정을 쓰고 싶다면 다음 단계를 따른다.

새 서비스 계정과 그에 연결된 키를 만든다. 서비스 계정의 역할에는
"Storage Object Admin"을 사용한다.

사용자 정의 역할을 만들려면 "Objects"와 "Buckets" 모두에 `get`과 `create` 권한을
넣어야 한다.
<https://cloud.google.com/storage/docs/access-control/iam-permissions>를 참고한다.

서비스 계정 하나에 키를 여러 개 둘 수 있다. (IAM & Admin 콘솔에서) 새로 만든 계정의
페이지를 열고 새 키를 만든다. 키 형식은 JSON을 사용한다.

`<GCP-PROJECT-ID-random-uid>.json` 파일이 다운로드된다. 이 파일은 TechDocs가 API를
호출할 때 쓰는 비밀 키다. 이 파일을 Backstage 서버나 로컬 개발 서버, 또는 둘 다에서
쓸 수 있게 두고 앱 설정 `techdocs.publisher.googleGcs.credentials`에 지정한다.

```yaml
techdocs:
  publisher:
    type: 'googleGcs'
    googleGcs:
      bucketName: 'name-of-techdocs-storage-bucket'
      credentials:
        $file: '/path/to/google_application_credentials.json'
```

참고: `google_application_credentials.json` 파일을 서버에 두기 어렵다면 파일 내용을
환경 변수로 설정할 수 있다. 그런 다음 아래처럼 사용한다.

```yaml
techdocs:
  publisher:
    type: 'googleGcs'
    googleGcs:
      bucketName: 'name-of-techdocs-storage-bucket'
      credentials: ${GOOGLE_APPLICATION_CREDENTIALS}
```

사용하는 서비스 계정을 버킷과 같은 프로젝트에서 만들었다면 `projectId` 필드를
설정하지 않아도 된다. 그렇지 않다면 기본 자격 증명을 쓸 때처럼 값을 재정의해야
한다.

```yaml
techdocs:
  publisher:
    type: 'googleGcs'
    googleGcs:
      bucketName: 'name-of-techdocs-storage-bucket'
      credentials: ${GOOGLE_APPLICATION_CREDENTIALS}
      projectId: 'name-of-project'
```

**4. 끝!**

이제 Backstage 앱에서 Google Cloud Storage에 TechDocs의 정적 생성 문서 파일을
저장하고 읽을 수 있다.

<a id="extending-default-storage-configuration"></a>

### 기본 스토리지 설정 확장하기

Google Cloud Storage 클라이언트에 표준이 아닌 설정이 필요하다면
`TechdocsPublisherExtensionPoint`를 살펴보는 것이 좋다.
클라이언트 설정에 쓸 사용자 정의 `StorageOptions`를 등록할 수 있다. 그러려면 다음
예시처럼 모듈 init 안에서 퍼블리셔 설정을 등록해야 한다.

```typescript
export const gcsPublisherCustomizer = createBackendModule({
  pluginId: 'techdocs',
  moduleId: 'gcs-publisher-customizer',
  register(reg) {
    reg.registerInit({
      deps: {
        techdocsExtensionPoint: techdocsPublisherExtensionPoint,
      },
      async init({ techdocsExtensionPoint }) {
        const customOptions: StorageOptions = {
          userAgent: 'my-custom-user-agent',
        };
        techdocsExtensionPoint.registerPublisherSettings(
          'googleGcs',
          customOptions,
        );
      },
    });
  },
});
```

<a id="configuring-aws-s3-bucket-with-techdocs"></a>

## TechDocs에 AWS S3 버킷 설정하기

**1. `app-config.yaml`에 `techdocs.publisher.type` 설정하기**

`techdocs.publisher.type`을 `'awsS3'`로 설정한다.

```yaml
techdocs:
  publisher:
    type: 'awsS3'
```

**2. S3 버킷 만들기**

TechDocs 사이트를 저장할 전용 AWS S3 버킷을 만든다.
[공식 문서를 참고한다](https://docs.aws.amazon.com/AmazonS3/latest/user-guide/create-bucket.html).
[Terraform 예시](https://github.com/backstage/backstage/blob/master/contrib/terraform/techdocs-s3-storage/terraform.tf).

TechDocs는 이 버킷에 문서를 퍼블리시하고, 여기서 파일을 가져와 Backstage에서
문서를 제공한다. 버킷 이름은 전역에서 고유하다는 점에 유의한다.

`app-config.yaml`에 방금 만든 버킷의 이름과 리전을 설정한다.

```yaml
techdocs:
  publisher:
    type: 'awsS3'
/* highlight-add-start */
    awsS3:
      bucketName: 'name-of-techdocs-storage-bucket'
      region: 'us-east-1'
/* highlight-add-end */
```

**3. TechDocs를 관리할 최소한의 AWS IAM 정책 만들기**

S3 버킷에 TechDocs를 _쓰려면_ IAM 정책에 최소한 다음 권한이 있어야 한다.

- `s3:ListBucket`: 버킷 메타데이터 조회
- `s3:PutObject`: 버킷에 파일 업로드
- `s3:DeleteObject`, `s3:DeleteObjectVersion`: 다시 퍼블리시할 때 오래된 콘텐츠
  삭제

S3 버킷에서 TechDocs를 _읽으려면_ IAM 정책에 최소한 다음 권한이 있어야 한다.

- `s3:ListBucket` - 버킷 메타데이터 조회
- `s3:GetObject` - 버킷에서 파일 조회

:::note

대소문자를 구분하는 엔티티 메타데이터가 들어간 예전 경로 형식에서 문서 오브젝트를
마이그레이션해야 한다면, 마이그레이션을 수행하기 위해 다음과 같은 권한을 더 추가해야
한다.

- `s3:PutObjectAcl` (파일 복사용,
  [자세한 정보](https://docs.aws.amazon.com/AmazonS3/latest/API/API_PutObjectAcl.html))
- `s3:DeleteObject`, `s3:DeleteObjectVersion` (마이그레이션한 파일 삭제용,
  [자세한 정보](https://docs.aws.amazon.com/AmazonS3/latest/API/API_DeleteObject.html))

...또한 이 권한이 버킷 자체뿐 아니라 버킷 아래의 모든 리소스에도 적용되게 해야 한다.
아래 정책 예시를 참고한다.

:::

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "TechDocsWithMigration",
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObjectVersion",
        "s3:ListBucket",
        "s3:DeleteObject",
        "s3:PutObjectAcl"
      ],
      "Resource": ["arn:aws:s3:::your-bucket", "arn:aws:s3:::your-bucket/*"]
    }
  ]
}
```

**4a. (권장) 환경 변수를 사용해 AWS 방식으로 인증 설정하기**

[AWS 인증 보안 모범 사례 가이드](https://docs.aws.amazon.com/general/latest/gr/aws-access-keys-best-practices.html)를
따라야 한다.

TechDocs는 S3 버킷의 파일과 메타데이터를 읽을 수 있어야 한다. 따라서 사용자에게
정책을 만들어 준다면 ListBucket, GetObject, PutObject 접근 권한이 부여되었는지
확인해야 한다.

다음 환경 변수

- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`
- `AWS_REGION`

가 설정되어 있고 2단계에서 만든 버킷에 접근할 수 있다면, AWS SDK V3 Node.js
클라이언트가 인증에 이 값을 사용한다.
[Node.js에서 환경 변수로 자격 증명을 불러오는 방법은 공식 문서를 참고한다](https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/loading-node-credentials-environment.html).

환경 변수가 없으면 AWS SDK는 `~/.aws/credentials` 파일에서 자격 증명을 읽으려고
시도한다.
[공식 문서를 참고한다.](https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/loading-node-credentials-shared.html)

Backstage를 Amazon EC2, Amazon ECS, Amazon EKS에 배포한다면 액세스 키를 따로
발급받지 않아도 된다. 버킷에 접근할 수 있는 적절한 IAM 역할을 정의하면 환경에서
자동으로 쓸 수 있다. 자세한 내용은
[IAM 역할 사용에 관한 AWS 공식 문서](https://docs.aws.amazon.com/general/latest/gr/aws-access-keys-best-practices.html#use-roles)를
참고한다.

**4b. aws.accounts를 통해 app-config.yaml로 인증하기**

AWS 자격 증명과 리전은 `app-config.yaml`로 AWS SDK에 넘길 수 있다. 아래 설정이
있으면 기존 `AWS_*` 환경 변수와 `~/.aws/credentials` 설정 파일보다 우선해서
사용된다.

```yaml
techdocs:
  publisher:
    type: 'awsS3'
    awsS3:
      bucketName: 'name-of-techdocs-storage-bucket'
      accountId: '123456789012'
      region: ${AWS_REGION}
aws:
  accounts:
    - accountId: '123456789012'
      accessKeyId: ${AWS_ACCESS_KEY_ID}
      secretAccessKey: ${AWS_SECRET_ACCESS_KEY}
```

[자격 증명 발급에 관한 AWS 공식 문서](https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/setting-credentials-node.html)를
참고한다.

**4c. integrations.awsS3를 통해 app-config.yaml로 인증하기**

이미 [AWS S3 통합](../../integrations/aws-s3/locations.md)이 있다면 그것으로 AWS S3에
인증할 수 있다.

```yaml
techdocs:
  publisher:
    type: 'awsS3'
    awsS3:
      bucketName: 'name-of-techdocs-storage-bucket'
      region: 'eu-west-1'
integrations:
  awsS3:
    - accessKeyId: ${AWS_ACCESS_KEY_ID}
      secretAccessKey: ${AWS_SECRET_ACCESS_KEY}
```

이렇게 하면 통합의 자격 증명으로 AWS S3에 인증하며, `app-config.yaml`에 추가 설정이
필요 없다. 하지만 **S3 통합이 여러 개라면**
`techdocs.publisher.awsS3.credentials` 설정에 `accessKeyId`를 지정해 대상 통합을
**반드시** 정해야 한다.

```yaml
techdocs:
  publisher:
    type: 'awsS3'
    awsS3:
      bucketName: 'name-of-techdocs-storage-bucket'
      region: 'eu-west-1'
/* highlight-add-start */
      credentials:
        accessKeyId: ${AWS_ACCESS_KEY_ID_1}
/* highlight-add-end */
integrations:
  awsS3:
    - accessKeyId: ${AWS_ACCESS_KEY_ID_1}
      secretAccessKey: ${AWS_SECRET_ACCESS_KEY_1}
    - accessKeyId: ${AWS_ACCESS_KEY_ID_2}
      secretAccessKey: ${AWS_SECRET_ACCESS_KEY_2}
```

**4d. 역할 위임(assumed role)으로 인증하기** AWS 계정이 여러 개인 사용자는 다른 AWS
계정에 있는 역할을 S3 스토리지에 쓰고 싶을 수 있다. 아래처럼 `roleArn` 파라미터를
사용하면 TechDocs 퍼블리셔가 S3에 접근하기 전에 역할을 위임받게 할 수 있다.

```yaml
techdocs:
  publisher:
    type: 'awsS3'
    awsS3:
      bucketName: 'name-of-techdocs-storage-bucket'
      region: ${AWS_REGION}
      credentials:
        roleArn: arn:aws:iam::123456789012:role/my-backstage-role
```

참고: 역할을 위임받으려면 `AWS.config.credentials`에 기본 자격 증명이 이미 설정되어
있어야 한다. 자세한 내용은
[AWS의 역할 위임](https://docs.aws.amazon.com/STS/latest/APIReference/API_AssumeRole.html)을
참고한다.

**5. 끝!**

이제 Backstage 앱에서 AWS S3에 TechDocs의 정적 생성 문서 파일을 저장하고 읽을 수
있다. 앱의 백엔드를 시작하면 로그에서
`techdocs info Successfully connected to the AWS S3 bucket`을 볼 수 있다.

<a id="configuring-azure-blob-storage-container-with-techdocs"></a>

## TechDocs에 Azure Blob Storage 컨테이너 설정하기

Azure Blob Storage와 관련된 다음 단계의 최신 안내는
[Azure Blob Storage 공식 문서](https://docs.microsoft.com/en-us/azure/storage/common/storage-auth?toc=/azure/storage/blobs/toc.json)를
따른다.

**1. `app-config.yaml`에 `techdocs.publisher.type` 설정하기**

`techdocs.publisher.type`을 `'azureBlobStorage'`로 설정한다.

```yaml
techdocs:
  publisher:
    type: 'azureBlobStorage'
```

**2. Azure Blob Storage 컨테이너 만들기**

TechDocs 사이트 전용 컨테이너를 만든다.
[공식 문서를 참고한다](https://docs.microsoft.com/en-us/azure/storage/blobs/storage-quickstart-blobs-portal).

TechDocs는 이 컨테이너에 문서를 퍼블리시하고, 여기서 파일을 가져와 Backstage에서
문서를 제공한다. 컨테이너 이름은 전역에서 고유하다는 점에 유의한다.

`app-config.yaml`의 `techdocs.publisher.azureBlobStorage.containerName` 설정을
방금 만든 컨테이너 이름으로 지정한다.

```yaml
techdocs:
  publisher:
    type: 'azureBlobStorage'
    azureBlobStorage:
      containerName: 'name-of-techdocs-storage-container'
```

**3a. (권장) 환경 변수로 인증하기**

Backstage의 Azure Blob Storage 클라이언트는
[DefaultAzureCredential](https://azuresdkdocs.z19.web.core.windows.net/javascript/azure-identity/4.10.1/classes/DefaultAzureCredential.html)이
제공하는 모든 자격 증명 유형을 지원한다.
즉 서비스 주체용 환경 변수, 관리 ID를 비롯해 기본 자격 증명 체인의 여러 방법으로
인증할 수 있다.

쿠버네티스에 배포한다면
[Azure 워크로드 ID 페더레이션](https://learn.microsoft.com/en-us/azure/active-directory/workload-identities/workload-identity-federation-overview)을
사용해 시크릿을 관리하지 않고도 Backstage 워크로드에 스토리지 계정 접근 권한을 줄 수
있다.
관리 ID를 쓰는 Azure Virtual Machines나 Azure Kubernetes Service(AKS)에서 실행한다면
`accountName`과 `containerName` 외에는 추가 설정이 필요 없을 수 있다.
그 밖의 경우에는 다음 값을 설정해
[서비스 주체](https://docs.microsoft.com/en-us/azure/active-directory/develop/howto-create-service-principal-portal)를
사용할 수 있다.

- `AZURE_CLIENT_ID`
- `AZURE_TENANT_ID`
- `AZURE_CLIENT_SECRET`

`app-config.yaml` 설정 예시는 다음과 같다.

```yaml
techdocs:
  publisher:
    type: 'azureBlobStorage'
    azureBlobStorage:
      containerName: 'name-of-techdocs-storage-container'
      credentials:
        accountName: ${TECHDOCS_AZURE_BLOB_STORAGE_ACCOUNT_NAME}
```

> **참고:** 사용하는 계정이나 자격 증명은 필요에 따라 오브젝트를 읽고 쓰고 삭제할 수
> 있도록 컨테이너에 `Storage Blob Data Owner` 역할이 있어야 한다. 외부 퍼블리셔를
> 사용한다면 `Storage Blob Data Reader` 역할로 충분하다.

자세한 내용은
[Azure Identity 문서](https://azuresdkdocs.z19.web.core.windows.net/javascript/azure-identity/4.10.1/classes/DefaultAzureCredential.html)와
[쿠버네티스용 워크로드 ID 페더레이션](https://learn.microsoft.com/en-us/azure/active-directory/workload-identities/workload-identity-federation-overview)을
참고한다.

**3b. app-config.yaml로 인증하기**

(3a)를 원하지 않고 키 기반 접근을 쓰고 싶다면 다음 단계를 따른다.

자격 증명을 얻으려면 Azure Portal에서 "Settings > Access Keys"로 이동해 스토리지
계정 이름과 기본 키(Primary Key)를 확인한다. 자세한 내용은
<https://docs.microsoft.com/en-us/rest/api/storageservices/authorize-with-shared-key>를
참고한다.

```yaml
techdocs:
  publisher:
    type: 'azureBlobStorage'
    azureBlobStorage:
      containerName: 'name-of-techdocs-storage-bucket'
      credentials:
        accountName: ${TECHDOCS_AZURE_BLOB_STORAGE_ACCOUNT_NAME}
        accountKey: ${TECHDOCS_AZURE_BLOB_STORAGE_ACCOUNT_KEY}
```

어느 경우든 컨테이너와 그 아래 모든 TechDocs 오브젝트에 접근하는 계정이나 자격
증명에는 필요에 따라 오브젝트를 읽고 쓰고 삭제할 수 있도록 `Storage Blog Data Owner`
역할이 적용되어 있어야 한다. 단, 외부 퍼블리셔를 사용한다면
`Storage Blob Data Reader` 역할로 충분하다.

**4. 끝!**

이제 Backstage 앱에서 Azure Blob Storage에 TechDocs의 정적 생성 문서 파일을 저장하고
읽을 수 있다. 앱의 백엔드를 시작하면 로그에서
`techdocs info Successfully connected to the Azure Blob Storage container`를 볼 수
있다.

<a id="configuring-openstack-swift-container-with-techdocs"></a>

## TechDocs에 OpenStack Swift 컨테이너 설정하기

OpenStack Storage와 관련된 다음 단계의 최신 안내는
[OpenStack API 공식 문서](https://docs.openstack.org/api-ref/identity/v3/)를
따른다.

**1. `app-config.yaml`에 `techdocs.publisher.type` 설정하기**

`techdocs.publisher.type`을 `'openStackSwift'`로 설정한다.

```yaml
techdocs:
  publisher:
    type: 'openStackSwift'
```

**2. OpenStack Swift Storage 컨테이너 만들기**

TechDocs 사이트 전용 컨테이너를 만든다.
[공식 문서를 참고한다](https://docs.openstack.org/mitaka/user-guide/dashboard_manage_containers.html).

TechDocs는 이 컨테이너에 문서를 퍼블리시하고, 여기서 파일을 가져와 Backstage에서
문서를 제공한다. 컨테이너 이름은 전역에서 고유하다는 점에 유의한다.

`app-config.yaml`의 `techdocs.publisher.openStackSwift.containerName` 설정을 방금
만든 컨테이너 이름으로 지정한다.

```yaml
techdocs:
  publisher:
    type: 'openStackSwift'
    openStackSwift:
      containerName: 'name-of-techdocs-storage-container'
```

**3. app-config.yaml로 인증하기**

`app-config.yaml`의 설정이 컨테이너 이름을 가리키도록 지정한다.

자세한 내용은
<https://docs.openstack.org/api-ref/identity/v3/?expanded=password-authentication-with-unscoped-authorization-detail,authenticating-with-an-application-credential-detail#authenticating-with-an-application-credential>을
참고한다.

```yaml
techdocs:
  publisher:
    type: 'openStackSwift'
    openStackSwift:
      containerName: 'name-of-techdocs-storage-bucket'
      credentials:
        id: ${OPENSTACK_SWIFT_STORAGE_APPLICATION_CREDENTIALS_ID}
        secret: ${OPENSTACK_SWIFT_STORAGE_APPLICATION_CREDENTIALS_SECRET}
      authUrl: ${OPENSTACK_SWIFT_STORAGE_AUTH_URL}
      swiftUrl: ${OPENSTACK_SWIFT_STORAGE_SWIFT_URL}
```

**4. 끝!**

이제 Backstage 앱에서 OpenStack Swift Storage에 TechDocs의 정적 생성 문서 파일을
저장하고 읽을 수 있다. 앱의 백엔드를 시작하면 로그에서
`techdocs info Successfully connected to the OpenStack Swift Storage container`를
볼 수 있다.

<a id="bonus-migration-from-old-openstack-swift-configuration"></a>

## 보너스: 예전 OpenStack Swift 설정에서 마이그레이션하기

예전 OpenStack Swift 설정이 다음과 같다고 하자.

```yaml
techdocs:
  publisher:
    type: 'openStackSwift'
    openStackSwift:
      containerName: 'name-of-techdocs-storage-bucket'
      credentials:
        username: ${OPENSTACK_SWIFT_STORAGE_USERNAME}
        password: ${OPENSTACK_SWIFT_STORAGE_PASSWORD}
      authUrl: ${OPENSTACK_SWIFT_STORAGE_AUTH_URL}
      keystoneAuthVersion: ${OPENSTACK_SWIFT_STORAGE_AUTH_VERSION}
      domainId: ${OPENSTACK_SWIFT_STORAGE_DOMAIN_ID}
      domainName: ${OPENSTACK_SWIFT_STORAGE_DOMAIN_NAME}
      region: ${OPENSTACK_SWIFT_STORAGE_REGION}
```

##### 1단계: 자격 증명 키 바꾸기

새 SDK는 OpenStack 인증에 _애플리케이션 자격 증명(Application Credentials)_ 을
사용하므로 `credentials.username` 키를 `credentials.id`로, `credentials.password`
키를 `credentials.secret`으로 바꾸고, 여기에 애플리케이션 자격 증명 ID와 시크릿을
넣어야 한다. 자격 증명에 관한 자세한 내용은
[여기](https://docs.openstack.org/api-ref/identity/v3/?expanded=password-authentication-with-unscoped-authorization-detail,authenticating-with-an-application-credential-detail#authenticating-with-an-application-credential)를
참고한다.

##### 2단계: 사용하지 않는 키 제거하기

새 SDK는 예전 인증 방식을 쓰지 않으므로 `openStackSwift.keystoneAuthVersion`,
`openStackSwift.domainId`, `openStackSwift.domainName`, `openStackSwift.region` 키가
필요 없다. 따라서 이 키를 제거해도 된다.

##### 3단계: Swift URL 추가하기

새 SDK가 Swift에 연결하려면 OpenStack Swift 커넥션 URL이 필요하다.
따라서 `openStackSwift.swiftUrl`이라는 새 키를 추가하고 여기에 OpenStack Swift URL을
넣어야 한다. URL 예시는 다음과 같다.
`https://example.com:6780/swift/v1`

##### 끝!

새 설정은 다음과 같다.

```yaml
techdocs:
  publisher:
    type: 'openStackSwift'
    openStackSwift:
      containerName: 'name-of-techdocs-storage-bucket'
      credentials:
        id: ${OPENSTACK_SWIFT_STORAGE_APPLICATION_CREDENTIALS_ID}
        secret: ${OPENSTACK_SWIFT_STORAGE_APPLICATION_CREDENTIALS_SECRET}
      authUrl: ${OPENSTACK_SWIFT_STORAGE_AUTH_URL}
      swiftUrl: ${OPENSTACK_SWIFT_STORAGE_SWIFT_URL}
```
