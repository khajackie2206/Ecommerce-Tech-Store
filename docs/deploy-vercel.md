# Deploy TechStore lên Vercel (2 project) + Neon

Hướng dẫn đưa TechStore lên Internet bằng **2 project Vercel độc lập**, một cho web React và một cho API NestJS, cùng một database **Neon** (PostgreSQL miễn phí). Hai project gọi được nhau nhờ **rewrite** trong `web/vercel.json`.

> **Nhánh:** bản deploy build từ nhánh **`feat/44-postgres-vercel`** (PostgreSQL). Nhánh `main` dùng SQL Server cho môi trường local. **Không merge nhánh này vào `main`.**

## 1. Kiến trúc

```
Trình duyệt
   │  GET https://<web>.vercel.app/api/v1/products
   ▼
Project WEB (Vercel, Root Directory = web, Vite: chỉ có file tĩnh)
   │  web/vercel.json: /api/* và /uploads/*  ──rewrite──►
   ▼
Project API (Vercel, Root Directory = server, NestJS)
   │  DATABASE_URL
   ▼
Neon (PostgreSQL)
```

Trình duyệt **chỉ biết domain của web**. Vercel âm thầm chuyển mọi request `/api/...` sang project API rồi trả kết quả về. Nhờ vậy:

- **Không cần CORS**: với trình duyệt, web và API là cùng một origin.
- **Frontend không đổi code** giữa local (Vite proxy), Docker (nginx) và Vercel (rewrite). Lúc nào cũng gọi `/api/v1`.

| Phần | Nền tảng | Root Directory | Preset |
| --- | --- | --- | --- |
| Web | Vercel | `web` | Vite |
| API | Vercel | `server` | NestJS |
| Database | Neon | | |

## 2. Code cần có

Tất cả các đoạn dưới đây **đã có sẵn** trong nhánh `feat/44-postgres-vercel`. Phần này giải thích vì sao cần chúng.

### 2.1. Frontend gọi API bằng đường dẫn tương đối

[`web/src/lib/api.ts`](../web/src/lib/api.ts):

```ts
const BASE_URL = '/api/v1'
```

Khi chạy local, [`web/vite.config.ts`](../web/vite.config.ts) chuyển `/api` sang NestJS ở cổng 3000:

```ts
server: {
  port: 5173,
  proxy: {
    '/api': 'http://localhost:3000',
    '/uploads': 'http://localhost:3000',
  },
},
```

### 2.2. `web/vercel.json`: sợi dây nối 2 project

[`web/vercel.json`](../web/vercel.json):

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "rewrites": [
    { "source": "/api/:path*",     "destination": "https://<api-domain>.vercel.app/api/:path*" },
    { "source": "/uploads/:path*", "destination": "https://<api-domain>.vercel.app/uploads/:path*" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

- Hai rule đầu chuyển `/api` và `/uploads` sang project API.
- Rule cuối giúp React Router hoạt động: F5 ở `/products/abc` sẽ trả `index.html` thay vì 404. File có thật trong `dist/` (JS, CSS, ảnh) vẫn được trả trực tiếp, vì Vercel kiểm tra file trước khi áp dụng rewrite.
- `<api-domain>` phải là **domain production** của project API, tức là domain **không có đoạn mã hash** (xem mục 6). URL có hash bị Deployment Protection chặn, nên rewrite tới đó sẽ lỗi.

### 2.3. `server/src/main.ts`: không `await` ở cấp cao nhất

```ts
async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  configureApp(app); // tiền tố /api/v1 + ValidationPipe
  // ...
  await app.listen(config.get<number>('PORT', 3000));
}

// Không dùng "await bootstrap()" ở cấp cao nhất: trên Vercel module phải
// load xong trong khi app.listen() còn đang chờ, nếu không mọi request treo tới hết giờ.
bootstrap().catch((error: unknown) => {
  Logger.error(error, 'Bootstrap');
  process.exit(1);
});
```

### 2.4. `server/src/app.module.ts`: kết nối PostgreSQL chạy được trên Vercel

```ts
import pg from 'pg';

TypeOrmModule.forRootAsync({
  inject: [ConfigService],
  useFactory: (config: ConfigService) => ({
    type: 'postgres',
    // Đưa driver cho TypeORM thay vì để nó tự require('pg') lúc chạy:
    // Vercel chỉ đóng gói thư viện được import, thiếu dòng này sẽ báo "npm install pg"
    driver: pg,
    // Không kết nối được DB thì báo lỗi sau 10 giây, thay vì treo im lặng
    connectTimeoutMS: 10_000,
    // Vercel tự đặt VERCEL=1: chỉ thử lại 1 lần để lỗi hiện ra trong log
    retryAttempts: config.get('VERCEL') ? 1 : 9,
    // Neon: một chuỗi DATABASE_URL. Local (Docker): các biến DB_* riêng lẻ
    ...(config.get<string>('DATABASE_URL')
      ? { url: config.get<string>('DATABASE_URL') }
      : {
          host: config.getOrThrow<string>('DB_HOST'),
          port: Number(config.get('DB_PORT', 5432)),
          username: config.getOrThrow<string>('DB_USERNAME'),
          password: config.getOrThrow<string>('DB_PASSWORD'),
          database: config.getOrThrow<string>('DB_NAME'),
        }),
    autoLoadEntities: true,
    synchronize: config.get('DB_SYNCHRONIZE') === 'true',
  }),
}),
```

Cần cài `pg` (dependency) và `@types/pg` (devDependency) trong `server/package.json`.

## 3. Tạo database trên Neon

1. Vào [neon.tech](https://neon.tech), đăng nhập bằng GitHub (không cần thẻ). Tạo project, region **Singapore**.
2. Bấm **Connect** và copy chuỗi kết nối. **Xoá** đoạn `&channel_binding=require` ở cuối, chỉ giữ `?sslmode=require`:
   ```
   postgresql://neondb_owner:<password>@ep-xxx-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require
   ```
   Chuỗi này dùng làm biến `DATABASE_URL` trên Vercel. **Không** dán nó vào SQL Editor.
3. **Bảng không cần tạo bằng tay**: lần deploy đầu tiên của project API (mục 4) tự chạy migration và tạo đủ bảng. Deploy xong mới nạp dữ liệu mẫu, **theo đúng thứ tự** `seed.sql` → `seed-orders.sql` (tuỳ chọn), bằng một trong hai cách:
   - **SQL Editor của Neon**: dán **nội dung** từng file vào, rồi bấm **Run**.
   - **Từ máy** (PowerShell, cần PostgreSQL client):
     ```powershell
     $env:DATABASE_URL = "postgresql://..."
     $env:PGCLIENTENCODING = "UTF8"   # giữ đúng tiếng Việt
     $psql = "C:\Program Files\PostgreSQL\17\bin\psql.exe"
     & $psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f database/seed.sql
     & $psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f database/seed-orders.sql
     ```

## 4. Tạo project API (làm trước, vì web cần domain của nó)

1. Vercel → **Add New → Project** → chọn repo. Vercel thấy 2 ứng dụng và đề xuất "Services". **Không dùng** đề xuất đó. Ở dòng **server**, bấm **Import single project**.
2. **Root Directory**: `server`. **Application Preset**: chọn **NestJS**. Vercel có thể tự đoán là Vite (vì thấy `vitest.config.ts`) và hiện cảnh báo "Possible configuration mismatch", cứ bỏ qua.
3. **Build and Output Settings**: để mặc định. Build command nằm trong [`server/vercel.json`](../server/vercel.json): `npm run build && npm run migrate:vercel`, tức là build xong thì chạy migration lên Neon (xem mục 9).
4. **Environment Variables**:

   | Key | Value |
   | --- | --- |
   | `DATABASE_URL` | Chuỗi Neon ở mục 3 |
   | `NODE_ENV` | `production` |
   | `JWT_SECRET` | Chuỗi ngẫu nhiên dài: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
   | `JWT_EXPIRES_IN` | `86400` |
   | `UPLOAD_DIR` | `/tmp/uploads` (Vercel chỉ cho ghi vào `/tmp`) |

   Không đặt `PORT`. Biến nào bật **Sensitive** thì sau khi lưu sẽ không xem lại được giá trị, muốn đổi phải **Edit** và dán lại.
5. Bấm **Deploy**. Lần đầu Vercel build từ `main` (SQL Server), nên trang sẽ báo 500. Chuyện này bình thường.
6. Chuyển sang nhánh deploy:
   1. **Deployments → `···` → Create Deployment** → nhập `feat/44-postgres-vercel` → đợi **Ready**.
   2. **Settings → Environments → Production → Branch Tracking** = `feat/44-postgres-vercel` → **Save**. (Bước này chỉ lưu được khi nhánh đã có ít nhất 1 deployment, nên phải làm bước 1 trước.)
   3. Trên deployment vừa tạo, bấm **`···` → Promote to Production**.
7. Lấy **domain production** ở **Settings → Domains** rồi mở `https://<api-domain>/api/v1/health`. Kết quả phải là:
   ```json
   {"status":"ok","database":"up"}
   ```

## 5. Tạo project WEB

1. Điền domain production của API vào [`web/vercel.json`](../web/vercel.json) (2 chỗ), commit rồi push lên `feat/44-postgres-vercel`.
2. Vercel → **Add New → Project** → **cùng repo** → ở dòng **web**, bấm **Import single project**.
3. **Root Directory**: `web`. **Application Preset**: **Vite**. **Không cần** biến môi trường.
4. Deploy, rồi chuyển Production Branch sang `feat/44-postgres-vercel` giống bước 6 của mục 4.
5. Mở `https://<web-domain>/api/v1/health`. Nếu thấy cùng kết quả như mục 4, nghĩa là **2 project đã nối với nhau**. Sau đó mở trang chủ và kiểm tra danh sách sản phẩm hiện ra.

## 6. Domain production và URL có hash

| Loại | Ví dụ | Ai xem được |
| --- | --- | --- |
| Domain production | `tech-store-seven-sigma.vercel.app` | Mọi người. Dùng link này để chia sẻ và để điền vào `web/vercel.json` |
| URL của từng lần deploy | `tech-store-py35ngk5f-quinn-e201.vercel.app` | Chỉ thành viên team Vercel (Deployment Protection) |

Domain production xem ở **Settings → Domains** của từng project.

Domain hiện tại của nhóm:

| Project | Domain production |
| --- | --- |
| Web (`tech-store`) | https://tech-store-seven-sigma.vercel.app |
| API (`ecommerce-tech-store`) | https://ecommerce-tech-store-taupe.vercel.app |

## 7. Lỗi hay gặp

| Triệu chứng | Nguyên nhân | Cách xử lý |
| --- | --- | --- |
| Build log: `nest: command not found` | Root Directory đang là thư mục gốc repo | Đặt Root Directory = `web` (project web) hoặc `server` (project API) |
| Build log: `[migrate] Failed: ...` | Câu SQL trong migration mới bị lỗi trên Neon | Đọc lỗi trong log, sửa migration bằng một PR mới. Bản cũ vẫn chạy trong lúc đó. Migration đã lỗi được rollback trọn vẹn, chưa ghi vào bảng `"Migrations"` |
| Build log production có `[migrate] Skipped: VERCEL_ENV is not set` | Biến hệ thống của Vercel không được truyền vào build | **Settings → Environment Variables**: bật **Automatically expose System Environment Variables**, rồi **Redeploy** |
| Build log không có dòng `[migrate]` nào | **Settings → Build and Output Settings** đang ghi đè build command | Tắt ô Override của Build Command để Vercel dùng `server/vercel.json` |
| `Branch "feat/44-postgres-vercel" not found in the connected Git repository` | Project đang nối với repo khác | **Settings → Git**: Disconnect, rồi Connect đúng repo có nhánh này |
| `No deployments found for "feat/44-postgres-vercel"` | Nhánh chưa có deployment nào | **Deployments → `···` → Create Deployment** với tên nhánh, rồi lưu lại Branch Tracking |
| Người khác mở link bị yêu cầu đăng nhập Vercel | Đang chia sẻ URL có hash | Chia sẻ domain production (mục 6) |
| SQL Editor báo `syntax error at or near "postgresql"` | Dán chuỗi kết nối vào SQL Editor | SQL Editor chỉ chạy **nội dung file `.sql`**. Chuỗi kết nối dùng cho `DATABASE_URL` |
| Log API: `Postgres package has not been found installed. Please run "npm install pg"` | Vercel không đóng gói `pg` | Thêm `driver: pg` (mục 2.4) |
| API treo khoảng 60 giây rồi báo `INTERNAL_FUNCTION_INVOCATION_FAILED`, log trống | `await bootstrap()` ở cấp cao nhất trong `main.ts` | Bỏ `await` (mục 2.3) |
| Log API: `Unable to connect to the database` + `password authentication failed` / `timeout` | `DATABASE_URL` sai, hoặc đã reset mật khẩu trên Neon | Lấy lại chuỗi ở **Connect** của Neon, **Edit** biến trên Vercel, rồi **Redeploy** |
| Trang web hiện nhưng báo "Không tìm thấy dữ liệu" | API lỗi, hoặc `web/vercel.json` trỏ sai domain | Mở `https://<web-domain>/api/v1/health` để kiểm tra |
| Đăng nhập báo `Internal server error` | Sửa tay cột `passwordHash` trong DB thành mật khẩu thường | Mục 8 |

Sửa biến môi trường xong phải **Redeploy** thì giá trị mới mới có hiệu lực.

## 8. Tài khoản và mật khẩu

Cột `passwordHash` lưu **mã băm argon2**, dạng `$argon2id$v=19$m=65536,...`, **không phải mật khẩu**. Nếu sửa tay cột này thành mật khẩu thường, API không đọc được và trả về **500** khi đăng nhập. Tài khoản `khachmau@techstore.vn` trong `seed-orders.sql` được tạo **cố ý không đăng nhập được**: nó chỉ để chứa đơn hàng mẫu cho trang báo cáo.

- **Tạo tài khoản**: dùng nút **Đăng ký** trên web. API sẽ tự băm mật khẩu.
- **Tài khoản admin**: đăng ký trước, rồi sửa email trong [`database/promote-admin.sql`](../database/promote-admin.sql) và chạy file đó trong SQL Editor của Neon. Đăng nhập lại để nhận token mới.
- **Muốn đặt mật khẩu cho một tài khoản có sẵn**: tạo mã băm trên máy (chạy trong thư mục `server`, Node 22):
  ```powershell
  node -e "import('argon2').then(a => a.hash(process.argv[1])).then(console.log)" "<mat-khau-moi>"
  ```
  Rồi chạy trong SQL Editor:
  ```sql
  UPDATE "Users" SET "passwordHash" = '<chuỗi $argon2id$... vừa tạo>' WHERE email = '<email>';
  ```

## 9. Cập nhật bản deploy

- Push lên `feat/44-postgres-vercel` là **cả 2 project** tự build và deploy lại.
- Code mới trên `main` viết cho SQL Server. Muốn đưa sang bản deploy thì chuyển từng thay đổi sang nhánh này, kiểm tra lại câu SQL và entity cho PostgreSQL, rồi chạy test với PostgreSQL trước khi push. **Không merge nhánh này vào `main`.**
- **Đổi cấu trúc bảng không cần làm tay trên Neon.** Thêm một file migration vào `server/src/database/migrations/` (xem mục "Thêm bảng hoặc cột mới" trong README) và commit chung PR. Khi merge, bước build của project API chạy các migration chưa chạy:
  - Chỉ chạy khi `VERCEL_ENV=production`. Bản **preview** của pull request bỏ qua bước này (log: `[migrate] Skipped: Vercel preview deployment`), nên Neon không bị đổi trước khi PR được merge.
  - Kiểm tra trong **Deployments → bản mới → Build Logs**: có dòng `[migrate] Ran <TênMigration>` hoặc `[migrate] Database is up to date`.
  - Migration lỗi thì build lỗi và Vercel **giữ nguyên bản đang chạy**: code mới không bao giờ lên production khi thiếu bảng nó cần.
  - Bảng `"Migrations"` trên Neon ghi lại file nào đã chạy. Đừng sửa hay xoá bảng này.

## 10. Giới hạn của gói miễn phí

- **Ảnh upload** (avatar, banner, ảnh admin) **không dùng được ổn định**. Vercel chỉ cho ghi vào `/tmp`, và mỗi request có thể chạy trên một instance khác. Ảnh mẫu trong `web/public/images` không bị ảnh hưởng. Muốn upload chạy thật thì cần lưu ảnh trên Vercel Blob hoặc Cloudinary.
- Swagger (`/api/docs`) tắt khi `NODE_ENV=production`.
- Neon free tự tạm dừng khi không dùng, nên request đầu tiên sau một thời gian có thể chậm vài giây.
