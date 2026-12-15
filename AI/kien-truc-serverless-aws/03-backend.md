# 03. Lý thuyết Backend

Mục lục:
1. [AWS Lambda + Node.js 26](#1-aws-lambda--nodejs-26)
2. [Hono 4](#2-hono-4)
3. [API Gateway REST](#3-api-gateway-rest)
4. [Zod ở backend](#4-zod-ở-backend)
5. [SQL Server + Kysely](#5-sql-server--kysely)
6. [Flyway](#flyway)
7. [EventBridge + SQS](#7-eventbridge--sqs)
8. [Step Functions](#8-step-functions)
9. [S3](#9-s3)
10. [Cognito (phía backend)](#10-cognito-phía-backend)

---

## 1. AWS Lambda + Node.js 26

**Là gì:** dịch vụ **serverless**: mình đưa code (một hàm `handler`), AWS lo máy chủ. Hàm chỉ chạy khi có sự kiện (request HTTP, message SQS...), và tính tiền theo số lần gọi × thời gian chạy × RAM.

**Dự án dùng để:** chạy toàn bộ API (Hono) và các worker xử lý nền. Runtime là `nodejs26.x` (Node.js 26 LTS, AWS hỗ trợ từ tháng 11/2026).

### Vòng đời của một Lambda: phải hiểu thì mới viết đúng

```
Request đầu tiên ─► [COLD START]
                    1. AWS tạo môi trường (micro VM), tải code
                    2. Chạy code NGOÀI handler (import, tạo DB pool, đọc secret)  ← "init phase"
                    3. Gọi handler(event)
Request tiếp theo ─► [WARM] môi trường cũ còn sống → chỉ gọi handler(event)
                    (biến toàn cục, DB pool... được DÙNG LẠI)
Nhiều request cùng lúc ─► AWS tạo THÊM môi trường mới (mỗi môi trường xử lý 1 request tại một thời điểm)
Không ai gọi một lúc ─► AWS huỷ môi trường
```

| Khái niệm | Ý nghĩa thực tế |
|---|---|
| **Handler** | Hàm `export const handler = async (event, context) => {...}` |
| **Cold start** | Request đầu chậm hơn (vài trăm ms tới vài giây). Bundle nhỏ thì cold start nhanh |
| **Init code** | Code ở top-level của file, chạy 1 lần cho mỗi môi trường. Đặt ở đây những thứ **dùng lại được**: DB pool, AWS SDK client |
| **Concurrency** | Số môi trường chạy song song = số request đồng thời. 100 request cùng lúc thì có thể có 100 môi trường |
| **Timeout** | Tối đa 15 phút. API thường đặt vài giây (API Gateway cũng có giới hạn riêng) |
| **Memory** | 128 MB – 10 GB. **CPU tăng theo RAM**, nên tăng RAM có khi lại rẻ hơn vì chạy nhanh hơn |
| **Stateless** | Không được lưu gì quan trọng trong RAM hay `/tmp`, vì môi trường có thể mất bất cứ lúc nào |
| **Execution role** | IAM role quyết định Lambda được gọi những dịch vụ AWS nào (S3, SQS, Secrets...) |
| **VPC Lambda** | Lambda gắn vào subnet private để tới được DB. Muốn ra Internet thì cần NAT |

### Cách viết đúng với Lambda

```ts
// apps/api/src/lambda.ts
import { handle } from 'hono/aws-lambda'
import { app } from './app'

// Init phase: runs once per execution environment, reused while warm
export const handler = handle(app)
```

```ts
// apps/api/src/db.ts — lazily create ONE pool per environment and reuse it
let dbPromise: Promise<Kysely<DB>> | undefined
export function getDb() {
  dbPromise ??= createDbFromSecret()    // first call: read secret + create pool
  return dbPromise
}
```

### Bẫy hay gặp

- **Số kết nối DB bùng nổ:** 200 môi trường × pool `max: 10` = 2000 kết nối vào SQL Server. Với Lambda nên để **pool `max` nhỏ (1–2)**, vì mỗi môi trường chỉ xử lý 1 request tại một thời điểm. SQL Server chạy trên EC2 **không dùng được RDS Proxy** (RDS Proxy chỉ dành cho RDS), nên chuyện này càng phải chú ý. Có thể giới hạn bằng **reserved concurrency**.
- **Mật khẩu DB rotation:** đọc secret lúc init rồi cache. Khi Secrets Manager đổi mật khẩu thì kết nối mới bị lỗi đăng nhập, nên cần logic "lỗi login → đọc lại secret → thử lại 1 lần".
- **Bundle:** code được đóng gói bằng esbuild thành 1 file. Đừng import cả thư viện to chỉ để dùng 1 hàm.
- **Log:** `console.log` đi thẳng vào CloudWatch Logs. Nên log dạng JSON (team có thể dùng **Powertools for AWS Lambda** – Logger) để dễ tìm.

**So với TechStore:** NestJS chạy như một **server sống liên tục** (`app.listen(3000)`). Lambda **không có server**: mỗi request là một lần gọi hàm. Vì vậy không có cron trong process, không có WebSocket giữ kết nối, không lưu session trong RAM.

---

## 2. Hono 4

**Là gì:** web framework **rất nhẹ**, chạy trên chuẩn Web (Request/Response), dùng được trên nhiều runtime (Node, Lambda, Cloudflare, Bun, Deno). Cú pháp giống Express nhưng có kiểu TypeScript tốt hơn.

**Dự án dùng để:** định tuyến và xử lý request trong Lambda. API Gateway chuyển mọi request (`/{proxy+}`) vào **một** Lambda, rồi Hono tự định tuyến bên trong.

### Từ NestJS sang Hono

| NestJS (TechStore) | Hono |
|---|---|
| `@Module`, DI container | Không có DI. Dùng hàm và import bình thường (hoặc truyền qua `c.var`) |
| `@Controller('orders')` + `@Get(':id')` | `const orders = new Hono(); orders.get('/:id', handler)`, rồi `app.route('/orders', orders)` |
| `@Body() dto` + `ValidationPipe` + class-validator | `zValidator('json', Schema)` + `c.req.valid('json')` |
| Guard (`@UseGuards(JwtAuthGuard)`) | Middleware `app.use('/orders/*', auth)` |
| Interceptor | Middleware (code trước và sau `await next()`) |
| Exception filter | `app.onError(...)` |
| `@Req() req.user` | `c.get('user')` / `c.var.user` |
| `return dto` | `return c.json(data, 200)` |

### Code mẫu

```ts
// apps/api/src/types.ts
import type { LambdaEvent, LambdaContext } from 'hono/aws-lambda'

export type AppEnv = {
  Bindings: { event: LambdaEvent; lambdaContext: LambdaContext } // raw Lambda event via c.env
  Variables: { user: { sub: string; email?: string; groups: string[] } }
}
```

```ts
// apps/api/src/middleware/auth.ts
import { createMiddleware } from 'hono/factory'
import { HTTPException } from 'hono/http-exception'
import type { AppEnv } from '../types'

// API Gateway's Cognito authorizer has ALREADY verified the JWT.
// We only read the claims it put on the event. Check the real event shape in CloudWatch logs.
export const auth = createMiddleware<AppEnv>(async (c, next) => {
  const claims = (c.env.event as any)?.requestContext?.authorizer?.claims
  if (!claims?.sub) throw new HTTPException(401, { message: 'Unauthorized' })
  c.set('user', {
    sub: claims.sub,
    email: claims.email,
    groups: parseGroups(claims['cognito:groups']),
  })
  await next()
})

export const requireGroup = (group: string) =>
  createMiddleware<AppEnv>(async (c, next) => {
    if (!c.var.user.groups.includes(group)) throw new HTTPException(403, { message: 'Forbidden' })
    await next()
  })
```

```ts
// apps/api/src/routes/supplier-orders.ts
import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { HTTPException } from 'hono/http-exception'
import { z } from 'zod'
import type { AppEnv } from '../types'

const ListQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),       // query strings are always strings -> coerce
  status: z.enum(['all', 'pending', 'confirmed']).default('all'),
})
const IdParam = z.object({ id: z.coerce.number().int().positive() })

export const supplierOrders = new Hono<AppEnv>()
  .get('/', zValidator('query', ListQuery), async (c) => {
    const { page, status } = c.req.valid('query')
    const db = await getDb()
    const rows = await listSupplierOrders(db, c.var.user.sub, { page, status })
    return c.json(rows)
  })
  .post('/:id/confirm', zValidator('param', IdParam), async (c) => {
    const { id } = c.req.valid('param')
    const db = await getDb()
    const updated = await confirmOrder(db, id, c.var.user.sub)
    if (!updated) throw new HTTPException(404, { message: 'Order not found' })
    return c.json({ ok: true })
  })
```

```ts
// apps/api/src/app.ts
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { HTTPException } from 'hono/http-exception'
import { auth, requireGroup } from './middleware/auth'

export const app = new Hono<AppEnv>()

app.use('*', cors({ origin: [/* your SPA origins, e.g. 'https://app.example.com' */], credentials: true }))
app.use('*', auth)
app.use('/supplier/*', requireGroup('supplier'))
app.route('/supplier/orders', supplierOrders)

app.onError((err, c) => {
  if (err instanceof HTTPException) return err.getResponse()
  console.error(JSON.stringify({ level: 'error', msg: err.message, stack: err.stack }))
  return c.json({ message: 'Internal server error' }, 500)
})
```

### Sinh OpenAPI từ code (nếu team dùng `@hono/zod-openapi`)

```ts
import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi'

const getOrder = createRoute({
  method: 'get',
  path: '/orders/{id}',                                       // OpenAPI style path
  request: { params: z.object({ id: z.coerce.number() }) },
  responses: {
    200: { description: 'OK', content: { 'application/json': { schema: OrderSchema } } },
    404: { description: 'Not found' },
  },
})

const api = new OpenAPIHono()
api.openapi(getOrder, async (c) => {
  const { id } = c.req.valid('param')
  return c.json(await findOrder(id), 200)
})
api.doc('/openapi.json', { openapi: '3.0.0', info: { title: 'My API', version: '1' } })
// -> FE runs openapi-typescript on this JSON (see 02-frontend.md §5)
```

### Chạy local
Lambda không chạy trực tiếp được trên máy, nhưng Hono thì chạy được. Thường có thêm file `dev.ts` dùng `@hono/node-server`:

```ts
import { serve } from '@hono/node-server'
import { app } from './app'
serve({ fetch: app.fetch, port: 3000 })
// Note: locally there is no API Gateway, so the auth middleware needs a dev fallback (ask the team)
```

---

## 3. API Gateway REST

**Là gì:** dịch vụ "cửa ngõ" quản lý API: nhận HTTPS, kiểm token, giới hạn tần suất, áp WAF, rồi chuyển request vào backend (Lambda).

**Dự án dùng:** loại **REST API** (bản v1, đầy đủ tính năng), endpoint **regional**, custom domain `api.<domain>`.

### Khái niệm cốt lõi

| Khái niệm | Ý nghĩa |
|---|---|
| **Resource / Method** | Đường dẫn + phương thức. Dự án gần như chắc dùng `/{proxy+}` + `ANY`, tức là chuyển hết vào Hono |
| **Lambda proxy integration** | Gửi nguyên request (headers, body, path...) dưới dạng event cho Lambda, Lambda trả `{statusCode, headers, body}`. Hono làm việc này qua `handle(app)` |
| **Stage** | Phiên bản triển khai, như `dev`, `prod`. Mỗi tài khoản có thể chỉ có 1 stage |
| **Authorizer** | Cognito User Pool authorizer: kiểm JWT trước khi gọi Lambda. Sai thì trả 401 luôn, **không tốn tiền Lambda** |
| **Throttling** | Giới hạn số request mỗi giây (theo stage, method, hoặc usage plan) |
| **Custom domain** | `api.<domain>` gắn cert ACM ở **cùng region** (ap-southeast-1) |
| **WAF** | REST API gắn được web ACL. HTTP API (v2) **không** gắn trực tiếp được, đây có thể là lý do chọn REST |

### REST API hay HTTP API?

| | REST API (dự án dùng) | HTTP API |
|---|---|---|
| Giá | Đắt hơn | Rẻ hơn khoảng 70% |
| WAF | Có | Không gắn trực tiếp |
| Usage plan / API key | Có | Không |
| Request validation, caching | Có | Không |
| Authorizer | Cognito, Lambda authorizer | JWT authorizer, Lambda authorizer |

### Giới hạn cần nhớ
- **Thời gian chờ tích hợp mặc định 29 giây.** Việc lâu hơn thì chuyển sang chạy nền (SQS hoặc Step Functions) và trả `202 Accepted`.
- **Payload tối đa khoảng 10 MB.** Vì vậy upload file đi qua **presigned URL S3**, không đi qua API.
- **CORS:** SPA ở `app.` gọi `api.` là khác domain. Trình duyệt gửi `OPTIONS` (preflight), nên phải cấu hình CORS (ở Hono và/hoặc API Gateway). Lỗi 401/403 do API Gateway trả cũng cần có header CORS (*gateway responses*), nếu không trình duyệt chỉ báo "CORS error" làm mình hiểu sai lỗi.

---

## 4. Zod ở backend

Đã học ở [02-frontend.md §9](02-frontend.md#9-react-hook-form--zod-4). Backend dùng Zod ở **mọi chỗ dữ liệu đi vào từ bên ngoài**:

```ts
// 1) Environment variables: fail fast at cold start if config is wrong
const Env = z.object({
  DB_SECRET_ARN: z.string().min(1),
  DOCS_BUCKET: z.string().min(1),
  EVENT_BUS_NAME: z.string().min(1),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
})
export const env = Env.parse(process.env)

// 2) HTTP input: zValidator('json' | 'query' | 'param', Schema)

// 3) Messages from SQS / EventBridge: never trust the shape
const OrderSubmitted = z.object({ orderId: z.number().int(), submittedBy: z.string() })
const detail = OrderSubmitted.parse(envelope.detail)

// 4) Secrets from Secrets Manager
const DbSecret = z.object({ host: z.string(), port: z.coerce.number(), username: z.string(), password: z.string(), dbname: z.string() })
```

**Một schema, ba công dụng:** validate lúc chạy, suy ra kiểu TS (`z.infer`), sinh OpenAPI. Nếu đặt trong `packages/schemas` thì FE dùng lại được.

---

## 5. SQL Server + Kysely

**SQL Server:** đã biết từ TechStore (nhánh `main`): T-SQL, `IDENTITY`, `NVARCHAR`, `OFFSET … FETCH`, `OUTPUT inserted.*`, transaction.

**Kysely là gì:** **query builder** type-safe, **không phải ORM**. Viết gần giống SQL, nhưng TypeScript biết tên bảng, tên cột và kiểu kết quả. Không có entity, không có lazy loading, không có magic.

**Vì sao chọn Kysely thay vì ORM khi DB đã có sẵn:** DB là SQL Server **của hệ thống cũ (legacy)**, dùng chung với hệ thống khác. Kysely chỉ cần **kiểu sinh ra từ DB thật**, không đòi sở hữu schema như TypeORM `synchronize`.

### Kết nối (MSSQL dialect dùng `tedious` + `tarn`)

```ts
// packages/db/src/client.ts
import { Kysely, MssqlDialect } from 'kysely'
import * as Tedious from 'tedious'
import * as Tarn from 'tarn'
import type { DB } from './types'   // generated by kysely-codegen

export function createDb(cfg: { host: string; port: number; user: string; password: string; database: string }) {
  return new Kysely<DB>({
    dialect: new MssqlDialect({
      tarn: { ...Tarn, options: { min: 0, max: 2 } },   // small pool: Lambda = 1 request per environment
      tedious: {
        ...Tedious,
        connectionFactory: () =>
          new Tedious.Connection({
            server: cfg.host,
            authentication: { type: 'default', options: { userName: cfg.user, password: cfg.password } },
            options: { database: cfg.database, port: cfg.port, encrypt: true, trustServerCertificate: false },
          }),
      },
    }),
  })
}
```

### Sinh kiểu từ DB

```bash
# reads the real schema and writes TS interfaces for every table
DATABASE_URL="Server=localhost,1433;Database=myapp;User Id=sa;Password=...;Encrypt=false" \
  pnpm kysely-codegen --dialect mssql --out-file src/types.ts
```

### Query hay dùng

```ts
// SELECT with join + paging (SQL Server paging needs ORDER BY + OFFSET/FETCH)
const rows = await db
  .selectFrom('Orders as o')
  .innerJoin('Customers as c', 'c.Id', 'o.CustomerId')
  .select(['o.Id', 'o.Code', 'o.Status', 'o.Total', 'c.Name as customerName'])
  .where('o.SupplierId', '=', supplierId)
  .$if(status !== 'all', (qb) => qb.where('o.Status', '=', status))   // optional filter
  .orderBy('o.CreatedAt', 'desc')
  .offset((page - 1) * 20)
  .fetch(20)                    // MSSQL: OFFSET ... FETCH NEXT 20 ROWS ONLY (no LIMIT in T-SQL)
  .execute()
// rows: { Id: number; Code: string; Status: string; Total: number; customerName: string }[]

// TOP
const latest = await db.selectFrom('Orders').top(5).selectAll().orderBy('CreatedAt', 'desc').execute()

// INSERT ... OUTPUT inserted.Id   (MSSQL uses OUTPUT instead of RETURNING)
const { Id } = await db
  .insertInto('Orders')
  .values({ Code: 'ORD-1001', CustomerId: 7, Status: 'pending', Total: 120.5 })
  .output('inserted.Id')
  .executeTakeFirstOrThrow()

// UPDATE with a guard condition: returns how many rows changed
const res = await db
  .updateTable('Orders')
  .set({ Status: 'confirmed', ConfirmedAt: new Date() })
  .where('Id', '=', id)
  .where('SupplierId', '=', supplierId)      // ownership check inside the query
  .where('Status', '=', 'pending')
  .executeTakeFirst()
const changed = Number(res.numUpdatedRows) > 0

// Transaction
await db.transaction().execute(async (trx) => {
  const order = await trx.insertInto('Orders').values(o).output('inserted.Id').executeTakeFirstOrThrow()
  await trx.insertInto('OrderItems').values(items.map((i) => ({ ...i, OrderId: order.Id }))).execute()
})

// Raw SQL when needed — still parameterized (safe from SQL injection)
import { sql } from 'kysely'
const total = await sql<{ n: number }>`SELECT COUNT(*) AS n FROM Orders WHERE SupplierId = ${supplierId}`.execute(db)
```

### Bẫy hay gặp
- Gọi `.compile()` để **xem SQL sinh ra**: `console.log(query.compile().sql)`. Rất hữu ích khi debug.
- Kiểu số lớn: `BIGINT`, `DECIMAL` có thể trả về string hoặc number tuỳ driver. Kiểm lại kiểu codegen sinh ra, đặc biệt với **tiền**.
- `DATETIME` không có múi giờ. Thống nhất lưu **UTC** (`DATETIME2` hoặc `DATETIMEOFFSET`).
- **Đừng** để `selectAll()` lan khắp nơi với bảng lớn của hệ thống cũ. Chỉ chọn cột cần dùng.

**So với TechStore:** TypeORM có `Repository.find({ relations })`. Kysely buộc mình viết join rõ ràng, giống viết SQL tay ở PHP nhưng có kiểu.

---

<a id="flyway"></a>

## 6. Flyway

**Là gì:** công cụ quản lý **migration database bằng file SQL thuần**, đánh số phiên bản. Flyway ghi lại file nào đã chạy trong bảng `flyway_schema_history`, nên mỗi file chỉ chạy **đúng một lần** trên mỗi DB.

**Dự án dùng để:** thay đổi schema SQL Server (tạo bảng, thêm cột, index, view) một cách lặp lại được cho Dev và Prod.

### Quy ước tên file

| Loại | Tên | Chạy khi nào |
|---|---|---|
| **Versioned** | `V1__create_orders.sql`, `V2__add_status_index.sql`, `V2_1__...` | Một lần, theo thứ tự số |
| **Repeatable** | `R__vw_order_summary.sql` | Chạy lại mỗi khi nội dung file đổi (hợp với view, stored procedure) |
| **Undo** | `U2__...` | Chỉ có ở bản trả phí. Thường **không dùng**, sửa lỗi bằng migration mới |

Hai dấu gạch dưới `__` ngăn cách phiên bản và mô tả.

```sql
-- V12__add_supplier_confirmed_at.sql
ALTER TABLE dbo.Orders ADD ConfirmedAt DATETIME2 NULL;
CREATE INDEX IX_Orders_Supplier_Status ON dbo.Orders (SupplierId, Status) INCLUDE (CreatedAt);
```

### Lệnh

| Lệnh | Việc |
|---|---|
| `flyway info` | Xem migration nào đã chạy, nào đang chờ |
| `flyway migrate` | Chạy các migration đang chờ |
| `flyway validate` | Kiểm file đã chạy có bị sửa không (so checksum) |
| `flyway baseline` | Đánh dấu "DB hiện tại coi như version X". **Dùng khi áp Flyway vào DB đã có sẵn**, ví dụ DB của hệ thống cũ dùng chung |
| `flyway repair` | Sửa bảng lịch sử sau khi migration lỗi giữa chừng |
| `flyway clean` | **Xoá sạch** schema. Không bao giờ dùng ngoài máy local (bản mới mặc định chặn lệnh này) |

```bash
# Run with Docker against a local SQL Server
docker run --rm -v "$PWD/packages/db/migrations:/flyway/sql" flyway/flyway \
  -url="jdbc:sqlserver://host.docker.internal:1433;databaseName=myapp;encrypt=false" \
  -user=sa -password="$SA_PASSWORD" migrate
```

### Quy tắc vàng
1. **Không bao giờ sửa** file migration đã chạy ở môi trường dùng chung. Sửa thì checksum sai và `validate` báo lỗi. Muốn đổi thì viết file mới.
2. Mỗi file làm **một việc nhỏ**, dễ review.
3. Thay đổi phải **tương thích ngược** (expand → contract). Ví dụ đổi tên cột: (1) thêm cột mới, (2) code ghi cả hai cột, (3) chép dữ liệu, (4) code chỉ dùng cột mới, (5) xoá cột cũ ở lần sau. Lý do: lúc deploy, code cũ và schema mới chạy cùng lúc một khoảng.
4. Hai người cùng tạo `V13__` thì đụng số. Thống nhất cách đánh số (theo timestamp, hoặc kiểm `main` trước khi merge).

### Câu hỏi khi DB dùng chung với hệ thống khác
- Dự án có **schema riêng** (ví dụ `app.*`) không? Flyway chỉ nên quản schema đó (`-schemas=app`).
- Migration chạy ở đâu? DB nằm sau Transit Gateway, nên máy chạy Flyway phải **vào được VPC** (CI runner trong VPC, CodeBuild, hoặc một Lambda/ECS task chạy migration).

**So với TechStore:** TechStore có `schema.sql` + `upgrade.sql` + `npm run db:reset` (xoá đi tạo lại). Flyway thì **không bao giờ xoá**, chỉ chạy thêm từng bước, và nhớ đã chạy tới đâu.

---

## 7. EventBridge + SQS

### Khái niệm

| Dịch vụ | Là gì | Ví von |
|---|---|---|
| **EventBridge** | "Xe buýt sự kiện": nơi bắn sự kiện ("OrderSubmitted"), rồi **rule** quyết định gửi sự kiện đó tới đâu | Tổng đài phân phối thư |
| **SQS** | Hàng đợi message. Người gửi bỏ vào, worker lấy ra xử lý dần | Hộp thư, có hàng chờ |
| **DLQ** (Dead Letter Queue) | Hàng đợi chứa message xử lý lỗi quá N lần | Thùng "thư không gửi được" |
| **EventBridge Scheduler** | Chạy việc theo lịch (cron) | Thay cho cron job trên server |

**Vì sao cần:** request API phải trả lời nhanh, còn gửi email, đồng bộ hệ thống khác hay tạo PDF là việc chậm và dễ lỗi. Đẩy những việc đó vào hàng đợi giúp:
- API nhanh hơn.
- Bên nhận lỗi thì **tự thử lại**.
- Giờ cao điểm không làm sập DB, vì worker xử lý dần.
- Các phần **tách rời** nhau: thêm bên nghe sự kiện mà không phải sửa code bên bắn.

### Luồng điển hình

```
API Lambda ──PutEvents──► EventBridge bus
                              │ rule: source = myapp.orders, detail-type = OrderSubmitted
                              ▼
                          SQS queue ──(event source mapping, gửi theo batch)──► Worker Lambda
                              │ nhận lỗi quá maxReceiveCount
                              ▼
                             DLQ ──► CloudWatch alarm báo cho dev
```

```ts
// Publish an event (API side)
import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge'
const eventBridge = new EventBridgeClient({})   // create once (init phase)

await eventBridge.send(new PutEventsCommand({
  Entries: [{
    EventBusName: env.EVENT_BUS_NAME,
    Source: 'myapp.orders',
    DetailType: 'OrderSubmitted',
    Detail: JSON.stringify({ orderId: 42, submittedBy: user.sub }),
  }],
}))
// PutEvents can partially fail: check result.FailedEntryCount
```

```jsonc
// EventBridge rule event pattern (in IaC)
{
  "source": ["myapp.orders"],
  "detail-type": ["OrderSubmitted"]
}
```

```ts
// Worker Lambda consuming SQS (enable ReportBatchItemFailures on the event source mapping)
import type { SQSEvent, SQSBatchResponse } from 'aws-lambda'

export const handler = async (event: SQSEvent): Promise<SQSBatchResponse> => {
  const batchItemFailures: { itemIdentifier: string }[] = []
  for (const record of event.Records) {
    try {
      const envelope = JSON.parse(record.body)            // EventBridge envelope: { source, detail-type, detail, ... }
      const detail = OrderSubmitted.parse(envelope.detail)
      await sendOrderEmail(detail)                         // must be idempotent!
    } catch (err) {
      console.error(JSON.stringify({ msg: 'failed', messageId: record.messageId, err: String(err) }))
      batchItemFailures.push({ itemIdentifier: record.messageId }) // only failed ones are retried
    }
  }
  return { batchItemFailures }
}
```

### Khái niệm phải nắm

| Khái niệm | Ý nghĩa |
|---|---|
| **At-least-once** | SQS standard có thể giao **một message hai lần**. Code xử lý phải **idempotent**: chạy hai lần cho ra kết quả như một lần (ví dụ lưu `messageId` đã xử lý, hoặc dùng `UPDATE ... WHERE Status = 'pending'`) |
| **Visibility timeout** | Worker lấy message ra thì message bị "ẩn" trong N giây. Xử lý xong mà không xoá thì message hiện lại. AWS khuyên đặt ≥ 6 lần timeout của Lambda |
| **maxReceiveCount** | Số lần thử trước khi message bị chuyển sang DLQ |
| **Batch + partial failure** | Lambda nhận nhiều message một lần. Trả `batchItemFailures` để chỉ thử lại những message lỗi |
| **FIFO queue** | Giữ đúng thứ tự và chỉ xử lý một lần, nhưng chậm hơn. Chỉ dùng khi thứ tự là bắt buộc |
| **Outbox pattern** | Ghi DB xong nhưng `PutEvents` lỗi thì mất sự kiện. Cách chắc ăn: ghi sự kiện vào bảng `Outbox` **trong cùng transaction**, rồi một tiến trình khác đẩy lên EventBridge |

---

## 8. Step Functions

**Là gì:** dịch vụ **điều phối quy trình nhiều bước** (workflow) bằng *state machine*. Mình vẽ (hoặc viết JSON) các bước, Step Functions lo chạy theo thứ tự, thử lại, rẽ nhánh, chờ, chạy song song, và **lưu lại lịch sử từng bước** để xem.

**Khi nào dùng thay vì SQS:** khi có **nhiều bước phụ thuộc nhau**, cần **chờ** (vài phút hay vài ngày, ví dụ chờ người duyệt), hoặc cần **nhìn thấy** quy trình đang ở bước nào.

### Các loại state

| State | Việc |
|---|---|
| `Task` | Làm một việc: gọi Lambda, hoặc gọi thẳng dịch vụ AWS (S3, SQS, DynamoDB...) |
| `Choice` | Rẽ nhánh theo điều kiện |
| `Wait` | Chờ N giây hoặc tới một thời điểm |
| `Parallel` | Chạy nhiều nhánh cùng lúc |
| `Map` | Lặp qua một mảng (ví dụ xử lý từng file) |
| `Succeed` / `Fail` | Kết thúc |
| `Retry` / `Catch` | Thử lại khi lỗi / bắt lỗi rồi chuyển sang bước khác |

### Ví dụ: xử lý tài liệu vừa upload

```json
{
  "Comment": "Process an uploaded document",
  "StartAt": "ValidateFile",
  "States": {
    "ValidateFile": {
      "Type": "Task",
      "Resource": "arn:aws:states:::lambda:invoke",
      "Parameters": { "FunctionName": "${ValidateFileFn}", "Payload.$": "$" },
      "OutputPath": "$.Payload",
      "Retry": [{ "ErrorEquals": ["States.TaskFailed"], "IntervalSeconds": 2, "MaxAttempts": 3, "BackoffRate": 2 }],
      "Catch": [{ "ErrorEquals": ["States.ALL"], "ResultPath": "$.error", "Next": "MarkFailed" }],
      "Next": "IsValid"
    },
    "IsValid": {
      "Type": "Choice",
      "Choices": [{ "Variable": "$.valid", "BooleanEquals": true, "Next": "SaveMetadata" }],
      "Default": "MarkFailed"
    },
    "SaveMetadata": {
      "Type": "Task",
      "Resource": "arn:aws:states:::lambda:invoke",
      "Parameters": { "FunctionName": "${SaveMetadataFn}", "Payload.$": "$" },
      "End": true
    },
    "MarkFailed": {
      "Type": "Task",
      "Resource": "arn:aws:states:::lambda:invoke",
      "Parameters": { "FunctionName": "${MarkFailedFn}", "Payload.$": "$" },
      "End": true
    }
  }
}
```

### Standard hay Express

| | Standard | Express |
|---|---|---|
| Thời gian chạy tối đa | 1 năm | 5 phút |
| Đảm bảo | Exactly-once | At-least-once |
| Tính tiền | Theo số lần chuyển bước (đắt nếu nhiều bước) | Theo thời gian + bộ nhớ (rẻ khi chạy nhiều) |
| Dùng cho | Quy trình nghiệp vụ, chờ người duyệt | Xử lý dữ liệu số lượng lớn, nhanh |

**Callback pattern** (`.waitForTaskToken`): Step Functions dừng ở một bước và đưa ra một *token*. Khi người dùng bấm "Duyệt" trên web, API gọi `SendTaskSuccess(token)` để quy trình chạy tiếp. Đây là cách làm **quy trình duyệt nhiều cấp**.

> Bản mới của Step Functions có thêm cú pháp **JSONata** (thay cho JSONPath `$.`). Xem team đang dùng kiểu nào.

---

## 9. S3

**Là gì:** kho lưu **object** (file) không giới hạn dung lượng. Mỗi object nằm trong một **bucket** và có một **key** (giống đường dẫn: `orders/42/invoice.pdf`).

**Dự án có 2 bucket:**
- **frontend**: file build của React, chỉ CloudFront đọc được (OAC).
- **documents**: tài liệu người dùng upload. Private, chỉ truy cập qua presigned URL hoặc qua Lambda.

### Presigned URL: chìa khoá tạm thời

```ts
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

const s3 = new S3Client({})   // init phase

// Upload URL (valid 5 minutes)
export async function createUploadUrl(orderId: number, fileName: string, contentType: string) {
  const key = `orders/${orderId}/${crypto.randomUUID()}-${sanitize(fileName)}` // never trust the raw name
  const url = await getSignedUrl(
    s3,
    new PutObjectCommand({ Bucket: env.DOCS_BUCKET, Key: key, ContentType: contentType }),
    { expiresIn: 300 },
  )
  return { url, key }
}

// Download URL — always check the user may see this document first!
export async function createDownloadUrl(key: string, downloadName: string) {
  return getSignedUrl(
    s3,
    new GetObjectCommand({
      Bucket: env.DOCS_BUCKET,
      Key: key,
      ResponseContentDisposition: `attachment; filename="${downloadName}"`,
    }),
    { expiresIn: 60 },
  )
}
```

### Khái niệm cần biết

| Khái niệm | Ý nghĩa |
|---|---|
| **Block Public Access** | Bật mặc định. Bucket **không bao giờ** public |
| **Bucket policy / IAM** | Ai được đọc, ghi cái gì |
| **OAC** (Origin Access Control) | Cho phép **chỉ CloudFront** đọc bucket frontend |
| **Presigned URL** | URL có chữ ký, hết hạn sau N giây. Ai cầm URL thì làm được **đúng một việc** đã ký |
| **CORS** | Cần cấu hình khi trình duyệt PUT hoặc GET thẳng vào S3 |
| **Versioning** | Giữ các phiên bản cũ khi ghi đè hoặc xoá |
| **Lifecycle** | Tự xoá hoặc chuyển sang lớp lưu trữ rẻ hơn sau N ngày (ví dụ xoá upload dở dang) |
| **SSE** | Mã hoá khi lưu (mặc định đã bật) |
| **Event notification** | Object mới tạo thì bắn event (sang EventBridge, SQS, Lambda) để xử lý tiếp |
| **Gateway endpoint** | Lambda trong VPC gọi S3 không qua NAT, và miễn phí |

**Bẫy:** presigned URL được ký bằng quyền của Lambda. Lambda role **không có** quyền `s3:PutObject` thì URL vẫn được tạo ra, nhưng lúc dùng sẽ bị **403**.

---

## 10. Cognito (phía backend)

Lý thuyết đăng nhập (OIDC, token) ở [02-frontend.md §6](02-frontend.md#6-oidc-client-ts). Phần hạ tầng ở [04-aws.md](04-aws.md#cognito). Phía backend cần biết những điều sau:

| Việc | Cách làm |
|---|---|
| Lấy người dùng hiện tại | Đọc claims mà API Gateway authorizer đặt vào event (`sub` là ID duy nhất của user) |
| Liên kết user với dữ liệu | Lưu `sub` của Cognito vào bảng `Users` (`CognitoSub`). **Không** dùng email làm khoá, vì email có thể đổi |
| Phân quyền | `cognito:groups` (admin, supplier, staff...) hoặc bảng quyền trong DB |
| Tự verify JWT (khi không đi qua API Gateway, ví dụ khi test) | Thư viện `aws-jwt-verify` |
| Thêm user, gán group từ code | `@aws-sdk/client-cognito-identity-provider` (`AdminCreateUser`, `AdminAddUserToGroup`) |
| Logic tuỳ biến lúc đăng nhập | **Lambda triggers**: Pre sign-up (chặn domain lạ), Post confirmation (tạo dòng trong DB), Pre token generation (thêm claim) |

```ts
// Verify a Cognito JWT yourself (only when API Gateway didn't do it)
import { CognitoJwtVerifier } from 'aws-jwt-verify'

const verifier = CognitoJwtVerifier.create({
  userPoolId: env.USER_POOL_ID,
  tokenUse: 'access',          // or 'id'
  clientId: env.APP_CLIENT_ID,
})
const payload = await verifier.verify(token)   // throws if invalid/expired
```
