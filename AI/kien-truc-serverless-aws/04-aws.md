# 04. Lý thuyết AWS (hạ tầng của kiến trúc tham khảo)

Dev không nhất thiết phải tự dựng hạ tầng. Nhưng phải **đọc hiểu** để debug: "vì sao Lambda timeout khi gọi DB?", "vì sao F5 thì 403?", "vì sao upload bị CORS?".

Mục lục:
1. [Account, Region, AZ](#1-account-region-az)
2. [VPC, subnet, route table](#2-vpc-subnet-route-table)
3. [Internet Gateway và NAT Gateway](#3-internet-gateway-và-nat-gateway)
4. [Security Group](#4-security-group)
5. [VPC Endpoints](#5-vpc-endpoints)
6. [Transit Gateway + RAM](#6-transit-gateway--ram)
7. [CloudFront + OAC](#cloudfront)
8. [AWS WAF](#8-aws-waf)
9. [DNS và ACM](#9-dns-và-acm)
10. [Cognito (hạ tầng)](#cognito)
11. [Secrets Manager](#11-secrets-manager)
12. [CloudWatch](#12-cloudwatch)
13. [IAM](#13-iam)
14. [Infrastructure as Code](#14-infrastructure-as-code)
15. [Bảng debug nhanh](#15-bảng-debug-nhanh)

---

## 1. Account, Region, AZ

| Khái niệm | Giải thích | Trong kiến trúc tham khảo |
|---|---|---|
| **Account** | Một "ngôi nhà" độc lập: tài nguyên, hoá đơn, quyền riêng | `myapp-dev`, `myapp-prod`; DB nằm ở một tài khoản khác (của hệ thống cũ) |
| **Region** | Một vùng địa lý gồm nhiều data center | `ap-southeast-1` (Singapore), chỉ là ví dụ |
| **Availability Zone (AZ)** | Một (cụm) data center trong region, tách biệt điện và mạng | Chỉ dùng `ap-southeast-1a` |
| **Global service** | Dịch vụ không thuộc region nào | CloudFront, WAF cho CloudFront, IAM |

**Tại sao tách Dev và Prod thành 2 account:** quyền IAM, hoá đơn và giới hạn (quota) tách hẳn ra. Dev làm hỏng gì cũng không đụng tới Prod.

---

## 2. VPC, subnet, route table

| Khái niệm | Giải thích |
|---|---|
| **VPC** | Mạng riêng ảo của mình trên AWS, có dải IP riêng (CIDR, ví dụ `10.20.0.0/16` = 65.536 địa chỉ) |
| **CIDR** | Cách viết dải IP. `/16` là lớn, `/24` = 256 địa chỉ |
| **Subnet** | Một phần nhỏ của VPC, **nằm trong đúng 1 AZ** |
| **Public subnet** | Route table có đường `0.0.0.0/0 → Internet Gateway` |
| **Private subnet** | **Không** có đường thẳng ra IGW. Muốn ra Internet thì đi `0.0.0.0/0 → NAT Gateway` |
| **Route table** | "Bảng chỉ đường": gói tin tới địa chỉ X thì đi qua đâu |

Ví dụ route table của **private subnet – app (Lambda)** có thể như sau (ví dụ):

| Destination | Target | Nghĩa |
|---|---|---|
| `10.20.0.0/16` | local | Trong VPC thì đi thẳng |
| `10.50.0.0/16` (CIDR của VPC chứa DB) | Transit Gateway | Tới DB thì đi qua TGW |
| `pl-xxxx` (prefix list S3) | S3 gateway endpoint | Tới S3 thì đi đường tắt |
| `0.0.0.0/0` | NAT Gateway | Còn lại (Internet) đi qua NAT |

**Vì sao CIDR của hai VPC "không được trùng nhau":** nếu cả hai cùng là `10.0.0.0/16` thì gói tin tới `10.0.1.5` không biết thuộc VPC nào. Route table không phân biệt được, và Transit Gateway không định tuyến được.

---

## 3. Internet Gateway và NAT Gateway

| | Internet Gateway (IGW) | NAT Gateway |
|---|---|---|
| Đặt ở | Gắn vào VPC | Nằm trong **public subnet** |
| Chiều | Ra **và vào** (cho tài nguyên có IP public) | Chỉ **ra**: private subnet đi Internet, Internet không gọi vào được |
| Giá | Miễn phí | **Tính tiền theo giờ + theo GB dữ liệu**. Là món tốn kém hay bị quên |

Luồng: `Lambda (private) → NAT (public subnet) → IGW → Internet`.

> **Single NAT, single AZ:** rẻ, nhưng NAT hoặc AZ hỏng thì Lambda mất đường ra Internet. Đây là đánh đổi chi phí có chủ ý, hợp với hệ thống không cần sẵn sàng cao.

---

## 4. Security Group

**Security Group (SG)** là **tường lửa gắn vào từng tài nguyên** (ENI của Lambda, EC2 SQL Server...).
- **Stateful:** cho phép chiều đi thì chiều về tự được cho phép.
- Chỉ có luật **cho phép**, không có luật chặn.
- Có thể tham chiếu SG khác thay vì IP.

Ví dụ:
- **SG của Lambda:** outbound `1433 → CIDR của VPC DB`, outbound `443 → 0.0.0.0/0` (NAT, endpoints).
- **SG của SQL Server** (bên tài khoản DB): inbound `1433` **từ CIDR của VPC app** (DB Dev chỉ mở cho môi trường Dev).

**NACL** (Network ACL) là tường lửa ở mức subnet: stateless, có luật chặn. Ít khi phải đụng tới.

> Lambda gọi DB bị **timeout** (chứ không phải bị từ chối) thì gần như chắc là do **SG, route table hoặc TGW** chặn đường. Nếu là sai mật khẩu thì sẽ có lỗi đăng nhập rõ ràng.

---

## 5. VPC Endpoints

Cho tài nguyên trong VPC gọi dịch vụ AWS **mà không ra Internet**.

| | Gateway endpoint | Interface endpoint (PrivateLink) |
|---|---|---|
| Dịch vụ | **Chỉ S3 và DynamoDB** | Hầu hết dịch vụ: Secrets Manager, CloudWatch Logs, SQS, EventBridge, STS... |
| Cách hoạt động | Thêm một dòng vào **route table** | Tạo **ENI** (card mạng có IP private) trong subnet, kèm DNS private |
| Giá | **Miễn phí** | Tính theo giờ × số AZ × số endpoint + theo GB |

Vì sao kiến trúc dùng cả hai: S3 dùng gateway vì miễn phí. Secrets, Logs và SQS dùng interface để không phải đi qua NAT (vừa an toàn, vừa giảm tiền dữ liệu qua NAT).

> Danh sách endpoint (Secrets Manager, Logs, SQS…) cần đủ cho mọi dịch vụ Lambda gọi. Lambda gọi một dịch vụ AWS **không có** endpoint thì traffic sẽ đi qua NAT. Vẫn chạy được, nhưng tốn tiền hơn.

---

## 6. Transit Gateway + RAM

**Transit Gateway (TGW):** "trạm trung chuyển" nối nhiều VPC (và mạng công ty qua VPN hoặc Direct Connect) theo hình **hub-and-spoke**. Không phải nối từng cặp VPC như VPC Peering.

| Khái niệm | Ý nghĩa |
|---|---|
| **TGW attachment** | "Phích cắm" của một VPC vào TGW. Nằm trong một subnet riêng (ở đây là *Private subnet – TGW attachment*) |
| **TGW route table** | TGW có bảng định tuyến riêng. Nhờ đó **Dev chỉ thấy Dev SQL, Prod chỉ thấy Prod SQL** |
| **RAM** (Resource Access Manager) | Chia sẻ TGW giữa các account. Một bên sở hữu TGW ("owner TBD"), bên kia nhận share |

Luồng tới DB: `Lambda → (route 10.50.x.x → TGW) → TGW attachment (VPC app) → TGW → TGW attachment (VPC DB) → SQL Server EC2 :1433`.

---

<a id="cloudfront"></a>

## 7. CloudFront + OAC

**CloudFront:** CDN của AWS. Lưu cache file ở **edge location** gần người dùng, lo HTTPS, nén file, HTTP/2 và HTTP/3.

| Khái niệm | Ý nghĩa |
|---|---|
| **Distribution** | Một cấu hình CloudFront, có domain `dxxxx.cloudfront.net` và các *alternate domain* (`app.<domain>`) |
| **Origin** | Nơi lấy file gốc: S3 bucket frontend |
| **OAC** (Origin Access Control) | CloudFront ký request tới S3. Bucket policy chỉ cho phép CloudFront đọc, nên **truy cập thẳng S3 sẽ bị từ chối** |
| **Cache behavior / Cache policy** | Path nào được cache, cache bao lâu |
| **Invalidation** | Xoá cache sau khi deploy bản mới |

### Hai cấu hình **bắt buộc** cho SPA

1. **Fallback về `index.html`:** người dùng F5 ở `/orders/42` thì S3 không có object đó, trả **403** (bucket private trả 403, không phải 404). Cần *custom error response* `403/404 → /index.html, status 200`, hoặc dùng CloudFront Function viết lại URL.
2. **Chính sách cache khi deploy:**
   - `index.html`: **không cache** hoặc cache rất ngắn (`Cache-Control: no-cache`), để người dùng luôn nhận bản mới.
   - `assets/*.js`, `*.css`: Vite gắn **hash vào tên file** (`index-a1b2c3.js`), nên cache được **1 năm** (`immutable`).
   - Quy trình deploy: `vite build` → upload `dist/` lên S3 → invalidate `/index.html` (hoặc `/*`).

Nhiều SPA (ví dụ `app.`, `admin.`) có thể là nhiều distribution riêng, hoặc 1 distribution nhiều origin. Hỏi team.

---

## 8. AWS WAF

**WAF** (Web Application Firewall): lọc request HTTP **trước khi** chúng vào ứng dụng.

| Khái niệm | Ý nghĩa |
|---|---|
| **Web ACL** | Bộ luật, gắn vào CloudFront, API Gateway, ALB... |
| **Managed rule groups** | Bộ luật có sẵn của AWS: Core rule set (OWASP), SQL injection, Known bad inputs, IP reputation |
| **Rate-based rule** | Chặn IP gửi quá N request trong 5 phút (chống brute force, spam) |
| **Geo match** | Chặn hoặc cho phép theo quốc gia |
| **Action** | Allow / Block / Count (chỉ đếm, dùng để thử luật trước khi bật chặn) / CAPTCHA |

**Vì sao có "2 web ACLs":** web ACL cho CloudFront phải tạo ở phạm vi **CLOUDFRONT** (us-east-1). Web ACL cho API Gateway regional thì ở phạm vi **REGIONAL** (ap-southeast-1). Không dùng chung một ACL được.

> Dev hay gặp: request hợp lệ bị **403 do WAF** (ví dụ body có chuỗi giống SQL như `SELECT ... FROM`, hoặc file quá lớn). Xem **WAF logs / sampled requests** để biết luật nào chặn.

---

## 9. DNS và ACM

**DNS:** dịch tên miền thành địa chỉ.
- `app.<domain>` → record trỏ (CNAME hoặc ALIAS) tới CloudFront.
- `api.<domain>` → trỏ tới custom domain của API Gateway.

Nếu zone DNS do **bên khác quản lý** (khách hàng, công ty mẹ) thì mỗi lần thêm record phải nhờ họ, nên tính thêm thời gian chờ.

**ACM** (AWS Certificate Manager): cấp chứng chỉ HTTPS miễn phí, tự gia hạn.
- Xác thực quyền sở hữu domain bằng một **record DNS (CNAME)**. Zone do bên khác quản lý thì lại phải nhờ họ thêm.
- **Cert cho CloudFront bắt buộc nằm ở `us-east-1`** (dù app chạy ở region khác). Vì vậy kiến trúc kiểu này thường có cert ở 2 region.
- Cert cho API Gateway regional thì ở **cùng region** với API (`ap-southeast-1`).

---

<a id="cognito"></a>

## 10. Cognito (hạ tầng)

| Khái niệm | Ý nghĩa |
|---|---|
| **User pool** | "Danh bạ" người dùng + máy chủ OIDC. Cấp JWT |
| **App client** | Mỗi ứng dụng (SPA khách hàng, SPA quản trị, app mobile) là một client. SPA là *public client*: **không có client secret**, dùng PKCE |
| **Managed login / Hosted UI** | Trang đăng nhập do Cognito host (`<prefix>.auth.ap-southeast-1.amazoncognito.com` hoặc custom domain) |
| **Callback / Sign-out URLs** | Danh sách URL được phép redirect về. **Phải khai báo đủ**, kể cả `http://localhost:5173/auth/callback` cho dev |
| **Groups** | Nhóm người dùng, xuất hiện trong token ở claim `cognito:groups` |
| **Identity provider (federation)** | Liên kết với **Entra ID** (Microsoft) qua SAML hoặc OIDC. Nhân viên đăng nhập bằng tài khoản công ty, Cognito tạo user "liên kết" tương ứng |
| **SMS OTP** | Gửi mã qua SMS (dùng Amazon SNS, **tốn tiền theo tin nhắn**; tài khoản mới bị giới hạn ở *SMS sandbox*) |
| **Token lifetime** | Access/ID token thường là 1 giờ, refresh token tính theo ngày (cấu hình được) |
| **Lambda triggers** | Hook vào các bước: trước khi đăng ký, sau khi xác nhận, trước khi tạo token, tuỳ biến nội dung tin nhắn... |

Luồng SSO của nhân viên:

```
SPA quản trị ──signinRedirect──► Cognito managed login
   ──(identity_provider=EntraID hoặc chọn nút "Staff login")──► Microsoft login
   ──SAML/OIDC response──► Cognito (tạo/cập nhật user liên kết, gán group)
   ──code──► SPA /auth/callback ──► đổi code lấy token
```

---

## 11. Secrets Manager

**Là gì:** kho lưu bí mật (mật khẩu DB, API key), mã hoá bằng KMS, có **rotation** (tự đổi mật khẩu định kỳ bằng một Lambda rotation).

```ts
import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager'
const sm = new SecretsManagerClient({})

export async function loadDbSecret() {
  const res = await sm.send(new GetSecretValueCommand({ SecretId: env.DB_SECRET_ARN }))
  return DbSecret.parse(JSON.parse(res.SecretString!))   // validate with Zod
}
```

**Nguyên tắc:**
- Code chỉ biết **ARN** của secret, qua biến môi trường. **Không bao giờ** biết mật khẩu.
- Cache secret trong biến toàn cục (init phase) để không gọi API mỗi request. Có rotation thì làm thêm "lỗi đăng nhập → đọc lại secret".
- Lambda đọc secret qua **interface endpoint**, không qua Internet.
- Có thể dùng **Parameters and Secrets Lambda Extension** (một extension cache sẵn). Hỏi team.

**So với TechStore:** `.env` trên máy. Trên AWS thì **không có file `.env`**: cấu hình thường nằm ở biến môi trường của Lambda, còn bí mật nằm trong Secrets Manager.

---

## 12. CloudWatch

| Thành phần | Dùng để |
|---|---|
| **Logs** | Mọi `console.log` của Lambda vào *log group* `/aws/lambda/<tên-function>` |
| **Logs Insights** | Truy vấn log như SQL (xem ví dụ bên dưới) |
| **Metrics** | Số liệu: Invocations, Errors, Duration, Throttles (Lambda); 4XXError, 5XXError, Latency (API Gateway); ApproximateNumberOfMessagesVisible (SQS) |
| **Alarms** | Cảnh báo khi metric vượt ngưỡng (ví dụ DLQ có message > 0, Lambda errors > 5 trong 5 phút) → gửi email hoặc Slack qua SNS |
| **X-Ray / tracing** | Xem một request đi qua những dịch vụ nào, mất bao lâu ở mỗi chặng (nếu bật) |

```
# Logs Insights: the 20 most recent errors with their request id
fields @timestamp, @requestId, level, msg
| filter level = "error"
| sort @timestamp desc
| limit 20
```

Mẹo: log dạng **JSON** có `requestId`, `userSub`, `orderId`. Khi có sự cố, lọc theo một trường là thấy cả chuỗi sự kiện.

---

## 13. IAM

Không vẽ trong sơ đồ nhưng **có mặt ở mọi nơi**.

| Khái niệm | Ý nghĩa |
|---|---|
| **IAM role** | Một "danh tính" mà dịch vụ (Lambda) hoặc người dùng **nhận tạm** để có quyền |
| **Policy** | JSON liệt kê `Effect` / `Action` / `Resource`: được làm gì, trên tài nguyên nào |
| **Least privilege** | Chỉ cấp đúng quyền cần dùng. Ví dụ `s3:PutObject` cho `arn:...:documents-bucket/orders/*`, không phải `s3:*` |
| **Execution role** | Role của Lambda. Thiếu quyền thì gặp lỗi `AccessDenied ... is not authorized to perform ...` |
| **SSO / Identity Center** | Cách dev đăng nhập console và CLI (thường dùng `aws sso login --profile myapp-dev`) |

```json
{
  "Effect": "Allow",
  "Action": ["s3:PutObject", "s3:GetObject"],
  "Resource": "arn:aws:s3:::myapp-dev-documents/orders/*"
}
```

---

## 14. Infrastructure as Code

Tất cả những gì ở trên **không được tạo bằng tay trên console**, mà khai báo bằng code để tạo lại được và review được. Dự án dùng công cụ nào thì **chưa biết** (hỏi team). Ba lựa chọn phổ biến với stack TypeScript:

| Công cụ | Ngôn ngữ | Ghi chú |
|---|---|---|
| **AWS CDK** | TypeScript | Phổ biến nhất trong team TypeScript, sinh ra CloudFormation |
| **Terraform / OpenTofu** | HCL | Đa cloud, rất phổ biến ở team hạ tầng |
| **SST** | TypeScript | Thiên về serverless, chạy dev "live" trên AWS |

Ví dụ nhỏ bằng CDK, chỉ để hình dung:

```ts
const fn = new NodejsFunction(this, 'ApiFn', {
  entry: 'apps/api/src/lambda.ts',
  runtime: lambda.Runtime.NODEJS_26_X,      // check the constant name in your CDK version
  vpc,
  vpcSubnets: { subnets: [appSubnet] },
  securityGroups: [lambdaSg],
  environment: { DB_SECRET_ARN: dbSecret.secretArn, DOCS_BUCKET: docsBucket.bucketName },
})
dbSecret.grantRead(fn)                     // CDK writes the IAM policy for you
docsBucket.grantReadWrite(fn, 'orders/*')
```

---

## 15. Bảng debug nhanh

| Triệu chứng | Nghĩ tới đầu tiên |
|---|---|
| F5 ở trang con thì **403 / AccessDenied XML** | CloudFront chưa có fallback `index.html` |
| Deploy rồi mà người dùng vẫn thấy bản cũ | Cache `index.html`, cần invalidation |
| Trình duyệt báo **CORS error** khi gọi API | Thiếu CORS ở Hono hoặc API Gateway; hoặc thực chất là 401/403 từ API Gateway thiếu header CORS |
| **401** trước khi vào Lambda (không có log Lambda) | Token hết hạn hoặc gửi nhầm loại token (ID hay access), sai user pool |
| **403** có chữ "WAF" hoặc không rõ nguồn gốc | WAF chặn: xem sampled requests |
| **502** từ API Gateway | Lambda crash hoặc trả sai định dạng |
| **504** từ API Gateway | Lambda chạy quá 29 giây |
| Lambda **timeout** khi kết nối DB | SG, route table hoặc TGW chặn đường (không phải lỗi code) |
| Lambda **timeout** khi gọi API bên ngoài | Thiếu route qua NAT |
| Lỗi **Login failed** với SQL Server sau một thời gian chạy tốt | Secret đã rotation, cần đọc lại |
| `AccessDenied ... not authorized to perform` | Execution role thiếu quyền |
| Upload S3 bị **403** | Presigned URL hết hạn, Content-Type lệch lúc ký và lúc PUT, role thiếu quyền, hoặc bucket policy chặn |
| SQS message chạy **lặp lại** | Visibility timeout ngắn hơn thời gian xử lý, hoặc handler không idempotent |
| DLQ có message | Worker lỗi quá `maxReceiveCount`: đọc message để biết lý do |
