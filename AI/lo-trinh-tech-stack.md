# Lộ trình học tech stack qua TechStore

Dự án sắp tham gia dùng stack dưới đây. Thay vì học từng thư viện riêng lẻ, mình áp dụng chúng vào TechStore theo từng feature nhỏ, mỗi feature là một PR.

- **FE:** React 19 + Vite, TypeScript, pnpm workspaces + Turborepo, TanStack Router, TanStack Query, Radix UI, Tailwind CSS 4, React Hook Form + Zod 4, openapi-fetch, oidc-client-ts, AG Grid, Uppy, date-fns, sonner, lucide-react, Vitest, Playwright, Storybook
- **BE:** Node.js 26 trên AWS Lambda, TypeScript, Hono 4, API Gateway REST, Zod, SQL Server + Kysely, Flyway, EventBridge + SQS, Step Functions, S3, Cognito

TechStore **đã có**: React 19, Vite, TypeScript, Tailwind 4, TanStack Query, Vitest (chỉ ở server), SQL Server (nhánh deploy đã chuyển sang PostgreSQL).

Công nghệ được chia làm 3 nhóm theo độ dễ. Nên làm hết nhóm 1, rồi mới sang nhóm 2 và 3.

---

## Nhóm 1: dễ, làm ngay

Không cần tài khoản AWS, không đổi kiến trúc. Mỗi việc 1–2 ngày.

| # | Công nghệ | Là gì | Feature trong TechStore | Học được | Công sức |
|---|---|---|---|---|---|
| 1 | **lucide-react** | Bộ icon dạng component | Thay 30 icon tự vẽ trong `web/src/components/Icons.tsx` | Dùng thư viện icon, tree-shaking (khi build chỉ giữ icon có dùng) | ½ ngày |
| 2 | **sonner** | Thông báo nhỏ (toast) ở góc màn hình | Hiện toast "Đã thêm vào giỏ", "Đã lưu cài đặt", "Đã huỷ đơn" thay dòng chữ trong trang; báo lỗi API bằng toast | Thông báo toàn cục, `toast.promise` đi kèm mutation | ½ ngày |
| 3 | **date-fns** | Bộ hàm xử lý ngày giờ (giống Carbon bên PHP) | Viết lại `formatDateTime`, `formatDate` trong `web/src/lib/format.ts`; thêm "5 phút trước" ở danh sách đơn hàng; locale vi/en | `format`, `formatDistanceToNow`, locale | ½ ngày |
| 4 | **Radix UI** (AlertDialog) | Component có sẵn logic, tự style giao diện | Thay 5 chỗ `window.confirm` (xoá banner, huỷ đơn, xoá ảnh...) bằng hộp thoại xác nhận | Component headless, style bằng Tailwind, accessibility (bàn phím, trình đọc màn hình) | 1 ngày |
| 5 | **React Hook Form + Zod 4** | Quản lý form + mô tả và kiểm tra dữ liệu | Viết lại form Đăng nhập → Đăng ký → Checkout → Admin Cài đặt | `useForm`, `zodResolver`, lỗi theo từng ô, schema sinh kiểu TypeScript | 1–2 ngày |
| 6 | **Vitest (FE)** | Chạy unit test | Web chưa có test nào. Test `lib/format.ts`, giỏ hàng (`CartProvider`), các schema Zod ở mục 5 | Cấu hình Vitest cho Vite, Testing Library | 1 ngày |

---

## Nhóm 2: vừa phải

Sửa nhiều file hơn, nên làm sau nhóm 1. Mỗi việc 2–4 ngày.

| # | Công nghệ | Là gì | Feature trong TechStore | Cần làm trước | Công sức |
|---|---|---|---|---|---|
| 7 | **openapi-fetch** | Gọi API, kiểu dữ liệu sinh tự động từ tài liệu OpenAPI | NestJS đã có Swagger. Dùng `openapi-typescript` sinh kiểu, thay `web/src/lib/api.ts` (112 dòng) và phần lớn `web/src/lib/types.ts` (252 dòng viết tay) | — | 2–3 ngày |
| 8 | **React Hook Form `useFieldArray`** | Form có danh sách dòng thêm/xoá được | Form thêm/sửa sản phẩm với danh sách phiên bản (màu, dung lượng, giá) | Mục 5 | 2 ngày |
| 9 | **Playwright** | Điều khiển trình duyệt thật để test | Test luồng: đăng ký → thêm vào giỏ → đặt hàng → admin xác nhận đơn | — | 2 ngày |
| 10 | **Flyway** (BE) | Quản lý migration database (giống `php artisan migrate`) | Thay `database/schema.sql` bằng `V1__init.sql`, `V2__...`; chạy bằng Docker image `flyway/flyway`. Dùng được với cả PostgreSQL lẫn SQL Server | — | 2 ngày |
| 11 | **Zod ở backend** | Validate request bằng Zod | Đổi một module (ví dụ `settings`) từ class-validator sang Zod, ngay trong NestJS (`StandardSchemaValidationPipe`) | Mục 5 (đã quen Zod) | 1–2 ngày |
| 12 | **TanStack Router** | Định tuyến có kiểu an toàn | Thay react-router; đưa bộ lọc sản phẩm lên URL (`?category=&brand=&minPrice=&sort=&page=`) và validate bằng Zod | Mục 5, 7 | 3–4 ngày |

---

## Nhóm 3: để sau

Cần thêm nền tảng, hoặc cần tài khoản AWS. Mỗi việc 3–5 ngày.

| # | Công nghệ | Là gì | Feature trong TechStore | Cần làm trước |
|---|---|---|---|---|
| 13 | **pnpm workspaces + Turborepo** | Nhiều package trong một repo + chạy lệnh có cache | Chuyển repo thành `apps/web`, `apps/api`, `packages/shared` (schema Zod dùng chung) | Nên làm ngay trước mục 15 |
| 14 | **AG Grid** | Bảng dữ liệu mạnh như Excel | Bảng quản lý sản phẩm và đơn hàng trong admin: sắp xếp, lọc, phân trang. Bản Community chỉ có "infinite row model"; "server-side row model" phải trả phí | Mục 7 |
| 15 | **Hono 4 + Kysely + SQL Server** | Web framework nhẹ + query builder có kiểu | App API mới chạy song song NestJS. Bắt đầu với API catalog (categories, brands, products); sinh OpenAPI bằng `@hono/zod-openapi`; sinh kiểu database bằng `kysely-codegen` | Mục 10, 11, 13 |
| 16 | **Storybook** | Trưng bày và phát triển component riêng lẻ | Story cho các component Radix, ProductCard, OrderStatusBadge | Mục 4 |
| 17 | **Uppy + S3** | Upload file + kho lưu file của AWS | Upload ảnh sản phẩm, banner, avatar thẳng lên S3 bằng presigned URL. Hết bị mất ảnh khi deploy | Tài khoản AWS hoặc LocalStack |
| 18 | **Cognito + oidc-client-ts** | Dịch vụ quản lý người dùng + thư viện đăng nhập OIDC | Thay đăng nhập tự làm. Hono kiểm tra JWT bằng `aws-jwt-verify`; admin là Cognito group | Mục 15; AWS hoặc Keycloak |
| 19 | **Lambda + API Gateway REST** | Chạy code dạng serverless | Deploy app Hono bằng `hono/aws-lambda` | Mục 15; AWS |
| 20 | **EventBridge + SQS** | Kênh phát sự kiện + hàng đợi | Đặt hàng xong phát sự kiện `OrderPlaced` → SQS → Lambda gửi email; học retry và DLQ (hàng đợi chứa tin lỗi) | Mục 19 |
| 21 | **Step Functions** | Điều phối quy trình nhiều bước | Tự huỷ đơn sau 24 giờ nếu chưa thanh toán (Wait state), hoàn kho | Mục 20 |

---

## Gợi ý 2 tuần đầu

Mỗi người giữ một mảng và review PR của người kia. Từ tuần 3 đổi mảng cho nhau.

| | Người A | Người B |
|---|---|---|
| Tuần 1 | (1) lucide → (2) sonner → (4) Radix AlertDialog | (3) date-fns → (6) Vitest FE → (10) Flyway |
| Tuần 2 | (5) React Hook Form + Zod → (8) form sản phẩm | (7) openapi-fetch → (11) Zod ở BE → (9) Playwright |

## Quy ước làm việc

- Mỗi mục là **một issue, một nhánh, một PR**. Ví dụ nhánh `feat/<số-issue>-sonner-toasts`.
- Tạo nhánh từ nhánh đang deploy (`feat/44-postgres-vercel`). Merge PR chatbot trước để tránh conflict.
- PR phải qua lint, test và được người còn lại review rồi mới merge.
- Ghi lại điều học được vào `AI/tech-store-bai-hoc.md`, mục "Tính năng mở rộng".

## Cần quyết trước khi làm nhóm 3

1. **Database:** dự án thật dùng SQL Server, nhánh deploy đang dùng PostgreSQL. Đề xuất: app Hono mới dùng SQL Server chạy bằng Docker ở local; bản đang deploy tạm giữ PostgreSQL.
2. **Tài khoản AWS** cần thẻ quốc tế. Nếu không tạo được thì học ở local:
   - **LocalStack** (Docker) giả lập S3, SQS, EventBridge, Step Functions, Lambda. Kiểm tra lại bản miễn phí có đủ các dịch vụ này không.
   - **Keycloak** (Docker) thay cho Cognito, cùng chuẩn OIDC nên phần oidc-client-ts học giống hệt.
3. **Node.js 26:** cài thêm bằng nvm cho app Hono (máy đang dùng Node 22), và kiểm tra Lambda đã có runtime Node 26 chưa.

## Theo dõi tiến độ

- [ ] 1. lucide-react
- [ ] 2. sonner
- [ ] 3. date-fns
- [ ] 4. Radix UI AlertDialog
- [ ] 5. React Hook Form + Zod 4
- [ ] 6. Vitest (FE)
- [ ] 7. openapi-fetch
- [ ] 8. useFieldArray (form sản phẩm)
- [ ] 9. Playwright
- [ ] 10. Flyway
- [ ] 11. Zod ở backend
- [ ] 12. TanStack Router
- [ ] 13. pnpm workspaces + Turborepo
- [ ] 14. AG Grid
- [ ] 15. Hono + Kysely + SQL Server
- [ ] 16. Storybook
- [ ] 17. Uppy + S3
- [ ] 18. Cognito + oidc-client-ts
- [ ] 19. Lambda + API Gateway
- [ ] 20. EventBridge + SQS
- [ ] 21. Step Functions
