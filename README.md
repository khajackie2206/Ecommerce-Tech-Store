# TechStore

Website thương mại điện tử bán điện thoại, laptop, tablet và phụ kiện. Dự án học **NestJS + PostgreSQL + React** của team.

| Phần | Công nghệ | Thư mục |
| --- | --- | --- |
| Backend | NestJS 12, TypeORM | [`server/`](server/) |
| Database | PostgreSQL 17 (Docker ở máy local, Neon khi deploy) | [`docker-compose.yml`](docker-compose.yml) |
| Frontend | React 19, Vite, Tailwind CSS | [`web/`](web/) |
| Bài học | Hướng dẫn từng phần, gõ theo để học | [`AI/tech-store-bai-hoc.md`](AI/tech-store-bai-hoc.md) |
| Task | Hướng dẫn chi tiết của từng task trên bảng Kanban (GitHub Projects) | [`AI/tasks/`](AI/tasks/README.md) |
| Giáo trình | NestJS cơ bản cho người mới bắt đầu (viết cho SQL Server, dự án đã chuyển sang PostgreSQL), Bài 1–10 | [`docs/nestjs-co-ban-sql-server.pdf`](docs/nestjs-co-ban-sql-server.pdf) |

## 1. Cài đặt công cụ (một lần)

| Công cụ | Phiên bản | Kiểm tra |
| --- | --- | --- |
| [Node.js](https://nodejs.org) | 22 LTS trở lên | `node -v` |
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | bản mới | `docker -v` |
| [Git](https://git-scm.com) | bản mới | `git -v` |
| VS Code | | Mở repo, cài các extension được gợi ý (PostgreSQL, Prettier, Tailwind, Oxc, Docker) |

Windows: nếu PowerShell báo `running scripts is disabled`, chạy một lần lệnh dưới đây rồi mở terminal mới:

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

## 2. Chạy ở máy local

```powershell
git clone https://github.com/<tai-khoan>/tech-store.git
cd tech-store
copy .env.example .env      # macOS/Linux: cp .env.example .env
npm run setup               # cài thư viện cho thư mục gốc, server và web
npm run db:up               # bật PostgreSQL (Docker Desktop phải đang chạy), tự tạo database techstore
npm run db:reset            # tạo bảng (migration) + nạp dữ liệu mẫu (điện thoại, laptop...)
npm run dev                 # chạy API + web cùng lúc
```

Mở http://localhost:5173. Trang hiện **"API: TechStore API ..."** và **"PostgreSQL: đã kết nối"** là thành công.

| Địa chỉ | Là gì |
| --- | --- |
| http://localhost:5173 | Web React. Request `/api` được Vite chuyển sang API |
| http://localhost:3000/api/v1 | API NestJS |
| http://localhost:3000/api/v1/health | Kiểm tra API và database: `{"status":"ok","database":"up"}` |
| http://localhost:3000/api/docs | **Swagger**: xem và gọi thử mọi API ngay trên trình duyệt (**Try it out** → **Execute**) |
| `localhost:5432` | PostgreSQL, đăng nhập bằng `DB_USERNAME` / `DB_PASSWORD` trong `.env` |

Lần chạy `db:up` đầu tiên sẽ tải image PostgreSQL khoảng 150MB.

Dừng: `Ctrl+C` để tắt API và web. Muốn tắt PostgreSQL thì chạy `npm run db:down`, dữ liệu vẫn giữ nguyên trong Docker volume.

### Chạy toàn bộ bằng Docker (không cần chạy Node ở máy)

```powershell
npm run app:up      # build và chạy PostgreSQL + API + web trong Docker
```

Mở http://localhost:8080. Tắt bằng `npm run app:down`. Chế độ này dùng để thử bản build giống production, nên **không có Swagger** (chỉ bật khi `NODE_ENV` khác `production`). Khi code hằng ngày, dùng `npm run dev` để được tự reload và có Swagger.

## 3. Các lệnh

Chạy từ thư mục gốc:

| Lệnh | Tác dụng |
| --- | --- |
| `npm run setup` | Cài thư viện (chạy lại sau mỗi lần `git pull` có thay đổi `package.json`) |
| `npm run dev` | Chạy API (cổng 3000) và web (cổng 5173), tự reload khi sửa code |
| `npm run db:up` / `db:down` / `db:logs` | Bật / tắt / xem log PostgreSQL |
| `npm run db:migrate` | Chạy các migration chưa chạy (tạo bảng/cột mới). **Chạy sau mỗi lần `git pull`**, không xoá dữ liệu. Xem mục 5 |
| `npm run db:drop` | Xoá toàn bộ bảng của database local theo [`database/drop-all.sql`](database/drop-all.sql). **Mất hết dữ liệu** |
| `npm run db:seed` | Xoá dữ liệu sản phẩm/đơn hàng rồi nạp lại dữ liệu mẫu từ [`database/seed.sql`](database/seed.sql) |
| `npm run db:reset` | Chạy `db:drop`, `db:migrate` rồi `db:seed`: database sạch, có sẵn dữ liệu mẫu |
| `npm run db:seed-orders` | Thêm khoảng 150 đơn hàng mẫu cho trang báo cáo admin |
| `npm run db:promote-admin` | Nâng một tài khoản lên admin (sửa email trong [`database/promote-admin.sql`](database/promote-admin.sql) trước) |
| `npm run app:up` / `app:down` | Chạy / tắt toàn bộ hệ thống bằng Docker |
| `npm test` | Unit test của API (không cần database) |
| `npm run test:e2e` | E2E test của API (cần PostgreSQL đang chạy) |
| `npm run lint` | Kiểm tra code server và web |
| `npm run build` | Build server và web |

## 4. Biến môi trường (`.env`)

Chỉ có **một** file `.env` ở thư mục gốc, dùng chung cho Docker (PostgreSQL) và API.

| Biến | Mặc định | Ý nghĩa |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development` / `production` |
| `PORT` | `3000` | Cổng của API |
| `DATABASE_URL` | (trống) | Chuỗi kết nối đầy đủ, ví dụ của Neon khi deploy lên Vercel. Có giá trị thì các biến `DB_*` bên dưới bị bỏ qua |
| `DB_HOST` | `localhost` | Máy chủ PostgreSQL. Khi API chạy trong Docker, tự đổi thành `postgres` |
| `DB_PORT` | `5432` | Cổng PostgreSQL |
| `DB_USERNAME` | `techstore` | Tài khoản PostgreSQL, cũng là tài khoản được tạo trong container |
| `DB_PASSWORD` | `TechStore@123` | Mật khẩu của tài khoản trên |
| `DB_NAME` | `techstore` | Tên database, được tạo tự động |
| `DB_SYNCHRONIZE` | `false` | Giữ `false`: bảng do migration tạo (mục 5). Đặt `true` thì TypeORM tự sửa bảng theo entity, có thể xoá cột và mất dữ liệu |

`.env` không bao giờ được commit. Thêm biến mới thì cập nhật cả `.env.example`.

Đổi `DB_USERNAME` / `DB_PASSWORD` / `DB_NAME` **sau khi** container PostgreSQL đã được tạo sẽ không đổi mật khẩu trong database. Muốn làm lại từ đầu: `docker compose down -v`. Lệnh này **xoá toàn bộ dữ liệu**, rồi chạy `npm run db:up` lại.

## 5. Xem dữ liệu trong PostgreSQL

PostgreSQL chạy trong Docker nhưng đã mở cổng `5432` ra máy, nên mọi công cụ quản lý database đều kết nối được như với PostgreSQL cài thẳng trên máy.

| Thông tin kết nối | Giá trị |
| --- | --- |
| Host / Port | `localhost` / `5432` |
| User / Password | giá trị `DB_USERNAME` / `DB_PASSWORD` trong `.env` |
| Database | giá trị `DB_NAME` (mặc định `techstore`) |
| SSL | Tắt ở máy local. Neon thì bắt buộc bật (đã có sẵn `sslmode=require` trong chuỗi kết nối) |

Công cụ, chọn một:
- **VS Code + extension PostgreSQL** của Microsoft (khuyên dùng, có trong danh sách extension gợi ý của repo). Thêm kết nối mới, mở cây **Databases → techstore → Schemas → public → Tables** để xem bảng và cột.
- **DBeaver Community** hoặc **pgAdmin**: miễn phí, chạy được trên Windows, macOS và Linux.
- **Không cài gì:** dùng `psql` có sẵn trong container:

  ```powershell
  docker compose exec postgres psql -U techstore -d techstore
  ```

  Gõ câu lệnh kết thúc bằng `;` để chạy, `\dt` để xem danh sách bảng, `\q` để thoát.

**Lưu ý khi tự viết SQL:** PostgreSQL tự đổi tên không có dấu nháy thành chữ thường. Tên bảng và cột của dự án viết hoa kiểu `Products`, `createdAt`, nên phải đặt trong **dấu nháy kép**: `SELECT "fullName" FROM "Users";`

Các câu truy vấn trong [`docs/sql/`](docs/sql/) vẫn viết cho SQL Server, cần sửa lại trước khi chạy trên PostgreSQL.

### Cấu trúc bảng và dữ liệu mẫu

| Bảng | Nội dung | Dữ liệu mẫu |
| --- | --- | --- |
| `Categories` | Danh mục | 4: Điện thoại, Laptop, Máy tính bảng, Phụ kiện |
| `Brands` | Hãng | 10: Apple, Samsung, Xiaomi, OPPO, vivo, ASUS, Dell, HP, Lenovo, Acer |
| `Products` | Mẫu sản phẩm, thông số kỹ thuật lưu dạng JSON ở cột `specs` | 25 |
| `ProductVariants` | Phiên bản (màu, dung lượng): giá, giá khuyến mãi, tồn kho | 46 |
| `ProductImages` | Ảnh của sản phẩm (ảnh giữ chỗ từ placehold.co) | 75 |
| `Users` | Khách hàng và quản trị | Chưa có, tạo khi đăng ký |
| `Orders`, `OrderItems` | Đơn hàng và các sản phẩm trong đơn | Chưa có |

Muốn chạy file dữ liệu mẫu bằng tay thay vì dùng lệnh npm: mở `database/seed.sql` trong VS Code (extension PostgreSQL) hoặc dán vào **SQL Editor** của Neon, rồi bấm **Run**.

### Thêm bảng hoặc cột mới (migration)

Cấu trúc database được quản lý bằng **TypeORM migrations** trong [`server/src/database/migrations/`](server/src/database/migrations/). Mỗi file là một bước thay đổi, có số thứ tự theo thời gian. Bảng `"Migrations"` trong database ghi lại file nào đã chạy, nên mỗi file chỉ chạy **một lần** trên mỗi database.

1. Tạo file: `npm --prefix server run migration:create -- src/database/migrations/AddWishlist`
2. Viết SQL vào `up()` (và câu ngược lại vào `down()`), ví dụ `CREATE TABLE "Wishlists" (...)` hoặc `ALTER TABLE "Products" ADD COLUMN ...`
3. Thêm class vào danh sách trong [`migrations/index.ts`](server/src/database/migrations/index.ts) (có unit test bắt lỗi nếu quên)
4. `npm run db:migrate` để chạy ở local, rồi commit chung PR với code của tính năng

**Không bao giờ sửa một migration đã merge.** Muốn đổi tiếp thì tạo file mới.

Khi PR được merge, Vercel tự chạy migration lên Neon trong bước build (xem mục 9). Teammate chỉ cần chạy `npm run db:migrate` sau khi pull. Chạy bằng Docker (`npm run app:up`) thì container API tự chạy migration trước khi khởi động.

## 6. Cấu trúc thư mục

```
tech-store/
  AI/tech-store-bai-hoc.md   # bài học từng phần
  docs/                      # tài liệu: giáo trình NestJS (PDF, viết cho SQL Server), câu SQL tiện dụng
  database/                  # seed.sql (dữ liệu mẫu), drop-all.sql, run-sql.sh (bảng: server/src/database/migrations)
  docker-compose.yml         # PostgreSQL; profile "app" thêm API + web
  .env.example               # mẫu cấu hình, copy thành .env
  package.json               # lệnh chung: setup, dev, db:up...
  server/                    # NestJS API
    src/
      main.ts                # khởi động app, tiền tố /api/v1
      swagger.ts             # trang thử API ở /api/docs (plugin khai báo trong nest-cli.json)
      app.module.ts          # module gốc: đọc .env, kết nối PostgreSQL
      app.controller.ts      # GET /api/v1, GET /api/v1/health
      app.service.ts
    test/                    # e2e test
    Dockerfile
  web/                       # React app
    src/App.tsx
    vite.config.ts           # proxy /api → localhost:3000
    vercel.json              # trên Vercel: chuyển /api và /uploads sang project API
    nginx.conf               # dùng trong Docker: phục vụ web + proxy /api
    Dockerfile
```

## 7. Quy ước làm việc nhóm

Chi tiết đầy đủ trong **[CONTRIBUTING.md](CONTRIBUTING.md)**. Git hook tự kiểm tra tên nhánh, commit message, lint và test.

- **Không code thẳng trên `main`.** Tạo nhánh cho mỗi việc theo dạng `<loại>/<số-issue>-<mô-tả>`, ví dụ `git switch -c feat/17-jwt-login`. Push nhánh lên và tạo **Pull Request** để teammate review rồi mới merge.
- Commit message theo Conventional Commits, ví dụ `feat(auth): add JWT login (#17)`.
- Trước khi bắt đầu: `git switch main`, `git pull`, rồi `npm run setup` nếu có thư viện mới.
- Comment trong code và commit message viết bằng **tiếng Anh**. Chữ hiển thị trên giao diện viết bằng tiếng Việt.

## 8. Lỗi hay gặp

| Triệu chứng | Cách xử lý |
| --- | --- |
| `Missing .env - copy .env.example to .env first` | Chưa tạo `.env`: `copy .env.example .env` |
| `error during connect ... dockerDesktopLinuxEngine` | Docker Desktop chưa mở hoặc chưa khởi động xong |
| `port is already allocated` ở cổng 5432 | Máy đã có PostgreSQL khác chiếm cổng. Tắt nó, hoặc sửa `ports` thành `'5433:5432'` và đặt `DB_PORT=5433` |
| API báo `Unable to connect to the database. Retrying...` | PostgreSQL chưa chạy: `npm run db:up` |
| `password authentication failed for user` | `DB_USERNAME` / `DB_PASSWORD` khác lúc tạo container. Xem mục 4 |
| `relation "..." does not exist` | Chưa chạy migration: `npm run db:migrate` (database trống thì `npm run db:reset`) |
| Web báo `HTTP 500` hoặc `HTTP 502` | API chưa chạy hoặc đã lỗi. Xem log `[api]` trong terminal `npm run dev` |
| `Cannot find module './x'` trong server | Import file nội bộ phải có đuôi `.js`: `'./app.service.js'` |
| `Cannot read properties of null (reading 'edgesOut')` khi tạo project NestJS mới | npm quá cũ: `npm install -g npm@latest` |

## 9. Deploy (Vercel + Neon)

Bản deploy được build từ nhánh **`feat/44-postgres-vercel`** (PostgreSQL). Nhánh `main` vẫn dùng SQL Server cho môi trường local. **Không merge nhánh này vào `main`.**

Hướng dẫn đầy đủ, gồm code, từng bước trên Vercel và các lỗi hay gặp: **[docs/deploy-vercel.md](docs/deploy-vercel.md)**. Tóm tắt:

Repo được deploy thành **2 project Vercel**, cộng một database **Neon** (PostgreSQL miễn phí):

| Project Vercel | Root Directory | Framework | Biến môi trường |
| --- | --- | --- | --- |
| API | `server` | NestJS | `DATABASE_URL` (chuỗi Neon, bản `-pooler`), `NODE_ENV=production`, `JWT_SECRET`, `JWT_EXPIRES_IN=86400`, `UPLOAD_DIR=/tmp/uploads` |
| Web | `web` | Vite | Không cần. Domain API nằm trong [`web/vercel.json`](web/vercel.json) |

Ở cả 2 project: **Settings → Environments → Production** → đặt branch là `feat/44-postgres-vercel`.

1. **Neon**: tạo project, region Singapore. **Không cần tạo bảng bằng tay**: bước build của project API tự chạy migration (xem bên dưới).
2. **Project API**: tạo, thêm biến môi trường, deploy. Sau lần deploy đầu, mở **SQL Editor** của Neon, chạy `database/seed.sql` (và `database/seed-orders.sql` nếu muốn có đơn hàng mẫu). Mở `https://<api>.vercel.app/api/v1/health`: phải thấy `"database":"up"`. Dùng **domain production** (không có đoạn mã hash): URL có hash bị Deployment Protection chặn.
3. Thay domain mẫu trong `web/vercel.json` bằng domain production của API, push, rồi để project Web deploy lại.
4. Nâng tài khoản admin: đăng ký trên web, sửa email trong `database/promote-admin.sql` rồi chạy file đó trong SQL Editor của Neon.

**Migration tự động:** [`server/vercel.json`](server/vercel.json) đặt build command là `npm run build && npm run migrate:vercel`. Bước migrate **chỉ chạy khi `VERCEL_ENV=production`**: bản preview của pull request không đụng tới Neon. Migration lỗi thì build lỗi, Vercel giữ nguyên bản đang chạy. Build log có dòng `[migrate] Ran ...` hoặc `[migrate] Database is up to date`.

Giới hạn: Vercel chỉ cho ghi vào `/tmp`, và mỗi request có thể chạy trên một instance khác, nên **ảnh upload** (avatar, banner, ảnh sản phẩm) không dùng được ổn định. Ảnh mẫu trong `web/public/images` không bị ảnh hưởng. Muốn upload chạy thật thì cần chuyển sang lưu ảnh trên Vercel Blob hoặc Cloudinary.
