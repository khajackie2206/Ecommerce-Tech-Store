# Học kiến trúc serverless trên AWS + tech stack đi kèm

Bộ tài liệu tự học cho một kiến trúc web **serverless trên AWS**, kèm tech stack FE và BE hay gặp ở các dự án TypeScript hiện nay. Viết ngày 09/12/2026.

Người đọc: đã làm TechStore (NestJS + React + SQL Server) và muốn chuyển sang kiểu React SPA + Lambda.

## Tech stack

- **FE:** React 19 + Vite, TypeScript, pnpm workspaces + Turborepo, TanStack Router, TanStack Query, Radix UI, Tailwind CSS 4, React Hook Form + Zod 4, openapi-fetch, oidc-client-ts, AG Grid, Uppy, date-fns, sonner, lucide-react, Vitest, Playwright, Storybook
- **BE:** Node.js 26 trên AWS Lambda, TypeScript, Hono 4, API Gateway REST, Zod, SQL Server + Kysely, Flyway, EventBridge + SQS, Step Functions, S3, Cognito

## Kiến trúc tham khảo

```
 Trình duyệt ──HTTPS──► CloudFront ──OAC──► S3 (file build của React)
     │                     ▲ WAF
     │ đăng nhập (OIDC)    │
     ├──────────► Cognito ◄─┼── SSO ──► Identity provider của công ty (vd Entra ID)
 App mobile ─(SMS OTP)─┘    │
     │                      │
     └──HTTPS api.──► API Gateway (REST) ── kiểm JWT với Cognito
                          ▲ WAF       │
                                      ▼ invoke
                             Lambda (Hono, trong VPC, subnet private)
                               │        │         │             │
                        port 1433   S3 docs   Secrets/Logs   Internet (443)
                               │   (gateway   /SQS... qua    qua NAT ► IGW
                               │   endpoint)  interface
                               ▼              endpoint
                     Transit Gateway ──► VPC ở tài khoản khác ──► SQL Server có sẵn (Dev / Prod)

 Chạy nền: API ──► EventBridge ──► SQS ──► Worker Lambda   ·   quy trình nhiều bước: Step Functions
```

Đặc điểm:
- Dev và Prod là **2 tài khoản AWS riêng**.
- Mạng dùng **1 AZ, 1 NAT** để tiết kiệm.
- Database là **SQL Server có sẵn** nằm ở **tài khoản AWS khác**, nối tới qua **Transit Gateway**.
- Có 2 WAF web ACL: một cho CloudFront, một cho API Gateway.
- Lambda gọi các dịch vụ AWS qua **VPC endpoints**.

### Các luồng chính

1. **Mở web:** DNS → CloudFront (WAF) → S3 private qua OAC → React chạy, TanStack Router điều hướng.
2. **Đăng nhập:** oidc-client-ts → trang đăng nhập Cognito (Authorization Code + PKCE). Nhân viên đi tiếp sang SSO công ty. App mobile dùng SMS OTP.
3. **Gọi API:** TanStack Query → openapi-fetch (gắn `Bearer token`) → API Gateway (WAF, kiểm JWT) → Lambda → Hono → Zod → Kysely → SQL Server.
4. **Upload:** Uppy xin presigned URL từ API → PUT thẳng lên S3 → báo API lưu thông tin file.
5. **Việc chạy nền:** API bắn event lên EventBridge → SQS → worker Lambda (lỗi nhiều lần thì vào DLQ). Quy trình nhiều bước thì dùng Step Functions.

### Kiểu dữ liệu chạy một mạch từ DB tới UI

```
SQL Server ──kysely-codegen──► Kysely types ──► Hono handler ──Zod──► OpenAPI ──openapi-typescript──► openapi-fetch ──► React
```

## Đọc theo thứ tự này

| # | File | Nội dung |
|---|---|---|
| 1 | README (file này) | Kiến trúc tổng quan + kế hoạch học |
| 2 | [04-aws.md](04-aws.md) | VPC, NAT, endpoints, Transit Gateway, CloudFront, WAF, Cognito, IAM, IaC, **bảng debug nhanh** |
| 3 | [02-frontend.md](02-frontend.md) | 16 công nghệ FE: khái niệm, code mẫu, bẫy hay gặp |
| 4 | [03-backend.md](03-backend.md) | Lambda, Hono, API Gateway, Zod, Kysely, Flyway, EventBridge/SQS, Step Functions, S3, Cognito |

## Phân loại theo độ quen thuộc

| Đã biết từ TechStore (chỉ ôn) | Mới nhưng dễ | Mới và cần đầu tư |
|---|---|---|
| React 19, Vite, TypeScript, TanStack Query, Tailwind 4, sonner, lucide-react, SQL Server, Playwright (cơ bản) | Zod 4, React Hook Form, date-fns, Radix UI, Vitest, Storybook, pnpm | TanStack Router, Turborepo, openapi-fetch + OpenAPI, oidc-client-ts/OIDC, AG Grid, Uppy + S3 presigned, **Hono + Lambda**, **Kysely**, **Flyway**, **EventBridge/SQS**, **Step Functions**, **Cognito**, **mạng AWS** (VPC, NAT, TGW) |

## Kế hoạch 5 tuần (09/12/2026 → khoảng 12/01/2027)

Mỗi tuần: đọc lý thuyết rồi **làm thử trên TechStore** (mỗi bài một branch và một issue riêng). Bài nào đụng tới phần code của người kia thì bàn với nhau trước.

### Tuần 1 (09–15/12): bức tranh + form
- Đọc: README, `04` mục 1–7, `02` mục 3 và 9.
- Làm: chuyển form đăng ký hoặc checkout của TechStore sang **React Hook Form + Zod 4**.
- Tự kiểm: vẽ lại kiến trúc tham khảo bằng tay và giải thích 5 luồng chính cho người còn lại nghe.

### Tuần 2 (16–22/12): monorepo + UI
- Đọc: `02` mục 2, 7, 8, 12, 14, 16.
- Làm:
  - Một branch thử chuyển TechStore sang **pnpm workspaces + Turborepo** (`apps/web`, `apps/server`, `packages/shared`).
  - Modal huỷ đơn bằng **Radix Dialog**.
  - **Storybook** cho `StatusBadge`.
  - **Vitest** cho schema Zod.

### Tuần 3 (23–29/12): backend kiểu mới
- Đọc: `03` mục 2, 4, 5, 6.
- Làm: một module nhỏ (ví dụ "đánh giá sản phẩm") viết bằng **Hono + Zod + Kysely** trên **SQL Server Docker**, chạy song song với NestJS. Tạo bảng bằng **Flyway** (`flyway/flyway` Docker image), có `baseline` cho DB đang có.

### Tuần 4 (30/12–05/01): nối FE ↔ BE bằng kiểu
- Đọc: `02` mục 3, 4, 5, 10, 15; `03` mục 3.
- Làm:
  - Sinh `openapi.json` từ Hono (`@hono/zod-openapi`), rồi **openapi-typescript** và **openapi-fetch** ở web.
  - Thử **TanStack Router** cho 1–2 trang.
  - Trang admin đơn hàng bằng **AG Grid**, filter lưu trên search params.
  - Viết 1 test **Playwright** end-to-end.

### Tuần 5 (06–12/01): AWS và chạy nền
- Đọc: `03` mục 1, 7, 8, 9, 10; `04` mục 8–15.
- Làm. Không cần tài khoản AWS trả phí; có thể chạy hoàn toàn local:
  - **LocalStack** (Docker) giả lập S3, SQS, EventBridge: upload ảnh bằng **Uppy** qua presigned URL; gửi "email xác nhận đơn" qua SQS + worker.
  - **Keycloak** (Docker) làm máy chủ OIDC thay Cognito, để tập **oidc-client-ts** (cùng chuẩn OIDC, khác giao diện cấu hình).
  - Nếu có tài khoản AWS free tier: deploy Hono lên Lambda + API Gateway để thấy cold start, CloudWatch Logs.

> Xem thêm [AI/lo-trinh-tech-stack.md](../lo-trinh-tech-stack.md): danh sách 21 hạng mục làm trên TechStore và quy ước làm việc. Lộ trình đó là "làm gì trên TechStore", còn thư mục này là "lý thuyết và kiến trúc".

## Thuật ngữ nhanh

| Thuật ngữ | Nghĩa ngắn |
|---|---|
| SPA | Single Page App: React build ra file tĩnh, điều hướng ở phía client |
| Monorepo | Một repo chứa nhiều app và package |
| Serverless | Không quản lý server; trả tiền theo lần chạy |
| Cold start | Lần gọi đầu của Lambda chậm do phải khởi tạo môi trường |
| JWT | Token dạng `header.payload.signature`, tự chứa thông tin người dùng |
| OIDC | Chuẩn đăng nhập dựa trên OAuth 2.0 |
| PKCE | Cơ chế bảo vệ luồng đổi code lấy token cho app không giữ được secret |
| SSO / Federation | Đăng nhập một lần bằng tài khoản công ty |
| VPC / Subnet | Mạng riêng ảo / một phần của mạng đó trong 1 AZ |
| NAT | Cho máy trong mạng private đi ra Internet |
| Endpoint (VPC) | Đường riêng từ VPC tới dịch vụ AWS, không qua Internet |
| TGW | Transit Gateway: trạm nối nhiều VPC hoặc tài khoản |
| OAC | Cho phép chỉ CloudFront đọc bucket S3 |
| WAF | Tường lửa ứng dụng web |
| Presigned URL | URL S3 có chữ ký, hết hạn sau ít phút |
| DLQ | Hàng đợi chứa message xử lý lỗi nhiều lần |
| Idempotent | Chạy nhiều lần cho kết quả như chạy một lần |
| Migration | File thay đổi schema DB theo phiên bản |
| IaC | Hạ tầng khai báo bằng code (CDK, Terraform...) |

## Nguồn chính thức nên bookmark

- React: https://react.dev · Vite: https://vite.dev
- pnpm workspaces: https://pnpm.io/workspaces · Turborepo: https://turborepo.com/docs
- TanStack Router: https://tanstack.com/router · TanStack Query: https://tanstack.com/query
- Radix: https://www.radix-ui.com/primitives · Tailwind 4: https://tailwindcss.com/docs
- React Hook Form: https://react-hook-form.com · Zod 4: https://zod.dev (mục "Migration guide" từ v3)
- openapi-fetch / openapi-typescript: https://openapi-ts.dev
- oidc-client-ts: https://github.com/authts/oidc-client-ts
- AG Grid React: https://www.ag-grid.com/react-data-grid/ · Uppy: https://uppy.io/docs
- date-fns: https://date-fns.org · Vitest: https://vitest.dev · Playwright: https://playwright.dev · Storybook: https://storybook.js.org/docs
- Hono: https://hono.dev (mục "AWS Lambda", "Zod OpenAPI") · Kysely: https://kysely.dev · Flyway: https://documentation.red-gate.com/flyway
- AWS Lambda Node.js: https://docs.aws.amazon.com/lambda/latest/dg/lambda-nodejs.html
- Lambda runtimes (`nodejs26.x`): https://docs.aws.amazon.com/lambda/latest/dg/lambda-runtimes.html
- API Gateway REST + Cognito authorizer, EventBridge, SQS, Step Functions, S3, Cognito, VPC, Transit Gateway, CloudFront, WAF: tài liệu chính thức trên https://docs.aws.amazon.com
