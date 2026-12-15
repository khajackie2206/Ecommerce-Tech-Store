# TechStore: bài học dựng website bán điện thoại, laptop

Website thương mại điện tử bán điện thoại, laptop, tablet, phụ kiện (kiểu cửa hàng công nghệ như Thế Giới Di Động), làm bằng **NestJS + SQL Server + React**.
Lộ trình bám theo giáo trình **"NestJS cơ bản cho người mới bắt đầu (dùng SQL Server)"** (Bài 1–10, file [docs/nestjs-co-ban-sql-server.pdf](../docs/nestjs-co-ban-sql-server.pdf)), sau đó làm tiếp các tính năng của một cửa hàng thật. Nên đọc bài tương ứng trong giáo trình trước, rồi mới làm phần tương ứng ở đây.

- **Phần 1:** source đã được dựng sẵn. Bạn chạy thử và đọc hiểu từng file.
- **Từ Phần 2:** gõ lại code mẫu từng phần để học.

File này được cập nhật sau mỗi phần học. Làm xong phần nào thì đánh dấu `[x]` ở bảng tiến độ. Cách cài đặt và chạy cho cả team nằm ở [README.md](../README.md).

**Quy ước:** comment trong code và commit message viết bằng **tiếng Anh**. Phần giải thích trong file này viết bằng tiếng Việt. Chữ hiển thị trên giao diện viết bằng tiếng Việt, bản tiếng Anh nằm trong `web/src/i18n/en/` (xem [Tính năng mở rộng](#tính-năng-mở-rộng-ngoài-lộ-trình-14-phần)).

## Tiến độ

| | Phần | Nội dung | Giáo trình NestJS |
|---|---|---|---|
| [ ] | **1** | Chạy source dựng sẵn, đọc hiểu: NestJS, SQL Server (Docker), React, proxy | Bài 1, 3, một phần Bài 7 |
| [ ] | 2 | Controller, service, module, dependency injection, TypeORM (entity, repository): module `categories`, `brands` đọc/ghi thẳng SQL Server | Bài 3, 4, 7 |
| [ ] | 3 | DTO và kiểm tra dữ liệu đầu vào (`ValidationPipe`, class-validator) | Bài 5 |
| [ ] | 4 | SQL Server cơ bản: đọc hiểu `database/schema.sql` và `seed.sql`, tự viết SELECT, JOIN, GROUP BY, JSON trên dữ liệu điện thoại/laptop | Bài 6 |
| — | 5 | (Đã gộp vào Phần 2: entity và repository được học ngay từ module đầu tiên) | |
| [ ] | 6 | Sản phẩm và phiên bản (màu, dung lượng, giá, tồn kho): quan hệ bảng, lọc, tìm kiếm, sắp xếp, phân trang | Bài 8 |
| [ ] | 7 | Đăng ký, đăng nhập JWT, guard toàn cục, phân quyền admin/khách hàng | Bài 9 |
| [ ] | 8 | Swagger đầy đủ (mô tả, ví dụ, mã lỗi; trang `/api/docs` đã có sẵn từ đầu) và unit test (Vitest) | Bài 10 |
| [ ] | 9 | React: layout cửa hàng, trang chủ, danh sách sản phẩm có bộ lọc, trang chi tiết | React |
| [ ] | 10 | React: đăng ký/đăng nhập, giỏ hàng | React |
| [ ] | 11 | Đặt hàng: transaction trừ tồn kho, lưu giá lúc mua, lịch sử đơn hàng | Nâng cao |
| [ ] | 12 | Trang quản trị: quản lý sản phẩm, upload ảnh, xử lý đơn hàng | Nâng cao |
| [ ] | 13 | Báo cáo doanh thu, sản phẩm bán chạy, dashboard biểu đồ | Nâng cao |
| [ ] | 14 | Migration thay cho `synchronize`, CI, triển khai | Nâng cao |

Mục lục: [Tổng quan](#tổng-quan) · [Phần 1](#phần-1-chạy-source-dựng-sẵn-và-đọc-hiểu) · [Phần 2 trở đi](#phần-2-trở-đi-học-theo-task-trên-github) · [Tính năng mở rộng](#tính-năng-mở-rộng-ngoài-lộ-trình-14-phần)

---

## Tổng quan

### Công nghệ

| Phần | Công nghệ | Ghi chú |
|---|---|---|
| Backend | **NestJS 12** (TypeScript) | Khung có quy định rõ: module, controller, service. Chạy trên Express |
| Database | **Microsoft SQL Server 2022** chạy bằng Docker | Truy cập qua **TypeORM** |
| Frontend | **React 19 + Vite + TypeScript** | |
| Giao diện | **Tailwind CSS** | Viết class ngay trong JSX |
| Gọi API | **TanStack Query** (từ Phần 9) | Tự lo cache, loading, tải lại dữ liệu |
| Test | **Vitest** (đi kèm NestJS 12) | |
| Đóng gói | **Docker Compose** | SQL Server luôn chạy bằng Docker; API + web chạy bằng Docker khi cần |

### Website sẽ có gì

**Khách hàng:**
- Trang chủ, danh mục (Điện thoại, Laptop, Tablet, Phụ kiện).
- Lọc sản phẩm theo hãng và khoảng giá, tìm kiếm, sắp xếp theo giá hoặc mới nhất.
- Trang chi tiết sản phẩm: chọn phiên bản (màu, dung lượng), xem giá và tình trạng còn hàng.
- Giỏ hàng, đặt hàng (thanh toán khi nhận hàng), xem lịch sử đơn.
- Đổi ảnh đại diện, chuyển giao diện tiếng Việt/tiếng Anh, hỏi chatbot (tìm sản phẩm, hỏi giao hàng, đổi trả).

**Quản trị (admin):**
- Quản lý danh mục, hãng, sản phẩm, phiên bản, ảnh.
- Xử lý đơn hàng: xác nhận → đang giao → hoàn thành / huỷ.
- Báo cáo doanh thu, sản phẩm bán chạy.
- Đổi banner trang chủ theo đợt khuyến mãi, hẹn ngày tự hiện/tự ẩn.

### Kiến trúc

Khi code hằng ngày (`npm run dev`):

```
Trình duyệt ──► http://localhost:5173  (Vite dev server, chạy React)
                   │
                   │  request bắt đầu bằng /api  → Vite chuyển tiếp (proxy)
                   ▼
                http://localhost:3000/api/v1  (NestJS) ──► SQL Server (Docker, cổng 1433)
```

Khi chạy toàn bộ bằng Docker (`npm run app:up`):

```
Trình duyệt ──► http://localhost:8080  (container web: nginx phục vụ React đã build)
                   │  /api → nginx chuyển tiếp
                   ▼
                container server (NestJS) ──► container sqlserver
```

### Database dự kiến (mỗi phần thêm dần)

```
Users           Id, Email, PasswordHash, FullName, Phone, Role (customer | admin), AvatarUrl
Categories      Id, Name, Slug                       -- Điện thoại, Laptop, Tablet...
Brands          Id, Name, Slug, LogoUrl              -- Apple, Samsung, Xiaomi, Dell...
Products        Id, Name, Slug, CategoryId, BrandId, Description, Specs, ThumbnailUrl, IsActive
ProductVariants Id, ProductId, Sku, Color, Storage, Price, SalePrice, Stock
Orders          Id, UserId, Status, Total, ShippingName, ShippingPhone, ShippingAddress, CreatedAt
OrderItems      Id, OrderId, VariantId, ProductName, VariantName, Price, Quantity
Banners         Id, Title, TitleEn, Subtitle, SubtitleEn, ImageUrl, LinkUrl, SortOrder, IsActive, StartsAt, EndsAt
```

Vài nguyên tắc sẽ gặp lại nhiều lần:
- **Tiền dùng `DECIMAL`, không dùng `FLOAT`.** Số thực bị sai số: trong JavaScript, `0.1 + 0.2` ra `0.30000000000000004`.
- **Một sản phẩm có nhiều phiên bản.** "iPhone 16 Pro" là sản phẩm, "iPhone 16 Pro 256GB Titan Đen" là một phiên bản. Giá và tồn kho nằm ở phiên bản.
- **Đơn hàng lưu lại tên và giá lúc mua** (`OrderItems.Price`). Sau này giá sản phẩm đổi thì đơn cũ vẫn đúng.

### Cấu trúc thư mục

```
tech-store/
  AI/tech-store-bai-hoc.md   # file bài học này
  README.md                  # cài đặt, chạy, quy ước làm việc nhóm
  docker-compose.yml         # SQL Server; profile "app" thêm API + web
  .env.example               # mẫu cấu hình, copy thành .env
  package.json               # lệnh chung: setup, dev, db:up, app:up...
  .gitignore, .gitattributes, .nvmrc
  server/                    # NestJS API
  web/                       # React app
```

### Chạy hằng ngày

Mở Docker Desktop trước, rồi:

```powershell
cd C:\NodeJS\tech-store
npm run db:up       # bật SQL Server
npm run dev         # chạy API + web, Ctrl+C để tắt
```

Mở http://localhost:5173.

---

## Phần 1: Chạy source dựng sẵn và đọc hiểu

**Mục tiêu:**
- Chạy được toàn bộ hệ thống ở máy mình.
- Hiểu từng file trong source làm gì, và một request đi qua những đâu.
- Biết cách làm việc chung với teammate qua GitHub.

Phần này ứng với **Bài 1** (cài đặt môi trường), **Bài 3** (dự án đầu tiên) và phần kết nối của **Bài 7** (TypeORM) trong giáo trình NestJS. Bạn chỉ cần đọc và thử, chưa phải gõ code. Phần 2 mới bắt đầu gõ.

### Bước 1: Chạy thử

Làm theo mục **2. Chạy ở máy local** trong [README.md](../README.md):

```powershell
cd C:\NodeJS\tech-store
copy .env.example .env      # bỏ qua nếu đã có .env
npm run setup
npm run db:up
npm run db:reset            # tạo bảng + nạp dữ liệu mẫu
npm run dev
```

Mở http://localhost:5173. Trang phải hiện:
- **API:** TechStore API v0.1.0, kèm giờ server.
- **SQL Server:** đã kết nối.

Trong terminal, log có tiền tố `[api]` (NestJS, màu xanh dương) và `[web]` (Vite, màu xanh lá). Lệnh `npm run dev` dùng thư viện `concurrently` để chạy hai chương trình trong cùng một terminal.

### Bước 2: Đọc hiểu backend NestJS (`server/`)

NestJS chia code thành 3 loại thành phần chính:

| Thành phần | Việc của nó | Ví dụ đời thường |
|---|---|---|
| **Controller** | Nhận request, gọi service, trả response | Nhân viên lễ tân nhận yêu cầu |
| **Service** | Xử lý nghiệp vụ, làm việc với dữ liệu | Đầu bếp nấu món |
| **Module** | Gom controller và service của một tính năng | Một gian bếp riêng |

#### `server/src/main.ts`: điểm khởi động

```ts
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { setupSwagger } from './swagger.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Every route is served under /api/v1, e.g. GET /api/v1/products
  app.setGlobalPrefix('api/v1');

  // Run shutdown hooks (e.g. close the SQL Server connection) on Ctrl+C or SIGTERM
  app.enableShutdownHooks();

  const config = app.get(ConfigService);
  const port = config.get<number>('PORT', 3000);

  // API docs for development only: production should not advertise every endpoint
  if (config.get('NODE_ENV') !== 'production') {
    setupSwagger(app);
    Logger.log(`API docs at http://localhost:${port}/api/docs`, 'Bootstrap');
  }

  await app.listen(port);
  Logger.log(`API is running at http://localhost:${port}/api/v1`, 'Bootstrap');
}
await bootstrap();
```

- `NestFactory.create(AppModule)`: tạo ứng dụng từ module gốc. NestJS đọc `AppModule`, tìm mọi controller và service bên trong rồi tự nối chúng lại.
- `setGlobalPrefix('api/v1')`: thêm tiền tố cho **mọi** route. Chữ `v1` là phiên bản API. Sau này cần đổi API mà không làm hỏng app cũ thì làm thêm `v2` song song.
- `enableShutdownHooks()`: khi bấm `Ctrl+C`, hoặc khi Docker gửi tín hiệu `SIGTERM` để tắt container, NestJS đóng kết nối SQL Server cho gọn rồi mới thoát.
- `app.get(ConfigService)`: lấy service đọc cấu hình, rồi đọc biến `PORT` trong `.env`. Không có thì dùng 3000.
- `setupSwagger(app)` (file `server/src/swagger.ts`): bật trang **Swagger** ở http://localhost:3000/api/docs. Trang này liệt kê mọi API, và cho gọi thử ngay trên trình duyệt: bấm vào một API → **Try it out** → **Execute**. Swagger tự đọc controller, tham số, entity và DTO nhờ plugin `@nestjs/swagger` khai báo trong `server/nest-cli.json`. Chỉ bật khi `NODE_ENV` khác `production`: bản chạy thật không nên công khai danh sách API. File JSON mô tả API nằm ở `/api/docs-json`, Postman có thể import file này.
- `Logger.log(...)`: logger có sẵn của NestJS, in log cùng định dạng với log của framework. Nên dùng thay cho `console.log`.
- `await bootstrap()` nằm ở cấp ngoài cùng của file (**top-level await**). Cách viết này chỉ dùng được vì project là ES Module (`"type": "module"` trong `server/package.json`).
- `import ... from './app.module.js'`: dù file thật là `.ts`, vẫn phải ghi đuôi **`.js`**. Code được biên dịch ra `.js` rồi mới chạy, nên đường dẫn phải đúng với file sau khi biên dịch. Quên đuôi `.js` sẽ gặp lỗi `Cannot find module`.

#### `server/src/app.module.ts`: module gốc, đọc cấu hình và kết nối SQL Server

```ts
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../.env'],
    }),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mssql',
        host: config.getOrThrow<string>('DB_HOST'),
        port: Number(config.get('DB_PORT', 1433)),
        username: config.getOrThrow<string>('DB_USERNAME'),
        password: config.getOrThrow<string>('DB_PASSWORD'),
        database: config.getOrThrow<string>('DB_NAME'),
        options: {
          encrypt: true,
          trustServerCertificate: true,
        },
        autoLoadEntities: true,
        synchronize: config.get('DB_SYNCHRONIZE') === 'true',
      }),
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
```

- `@Module({...})`: decorator mô tả module gồm những gì.
  - `imports`: các module khác mà module này cần dùng.
  - `controllers`: controller thuộc module.
  - `providers`: service thuộc module. NestJS sẽ tự tạo và tiêm chúng vào chỗ cần.
- `ConfigModule.forRoot(...)`: đọc file `.env` vào biến môi trường.
  - `isGlobal: true`: module nào cũng dùng được `ConfigService`, không phải import lại.
  - `envFilePath: ['.env', '../.env']`: tìm `.env` trong `server/` trước, không có thì tìm ở thư mục gốc. Cả team dùng chung **một** file `.env` ở gốc.
  - Khi API chạy trong Docker, không có file `.env` nào trong container. Biến môi trường do `docker-compose.yml` truyền vào, và `ConfigModule` đọc được cả hai nguồn.
- `TypeOrmModule.forRootAsync(...)`: tạo kết nối tới SQL Server. Dùng bản `Async` vì phải đợi `ConfigService` sẵn sàng mới đọc được cấu hình.
  - `inject: [ConfigService]`: yêu cầu NestJS đưa `ConfigService` vào hàm `useFactory`.
  - `getOrThrow`: thiếu biến trong `.env` thì báo lỗi **ngay khi khởi động**, thay vì chạy rồi lỗi khó hiểu về sau.
  - `type: 'mssql'`: dùng driver `mssql` để nói chuyện với SQL Server.
  - `trustServerCertificate: true`: SQL Server ở máy local dùng chứng chỉ tự ký. **Không** dùng tuỳ chọn này với server thật.
  - `autoLoadEntities: true`: tự nạp các entity (class mô tả bảng) mà module khai báo. Từ Phần 2 sẽ dùng.
  - `synchronize`: TypeORM tự tạo và sửa bảng cho khớp với entity mỗi lần khởi động. Rất tiện khi học, nhưng có thể **xoá cột và mất dữ liệu**. Vì vậy nó được điều khiển bằng biến `DB_SYNCHRONIZE` trong `.env`. Dự án này để **`false`**: bảng được tạo bằng file `database/schema.sql`, còn entity ở Phần 2 sẽ viết cho khớp với bảng có sẵn. Phần 14 sẽ thay file SQL bằng migration.

#### `server/src/app.service.ts`: service

```ts
@Injectable()
export class AppService {
  // DataSource is the TypeORM connection, provided by TypeOrmModule
  constructor(private readonly dataSource: DataSource) {}

  getInfo(): ApiInfo {
    return {
      name: 'TechStore API',
      version: '0.1.0',
      time: new Date().toISOString(), // always return UTC; the client converts to local time
    };
  }

  async checkHealth(): Promise<HealthStatus> {
    try {
      // The cheapest possible query: proves we can reach SQL Server and log in
      await this.dataSource.query('SELECT 1');
      return { status: 'ok', database: 'up' };
    } catch {
      return { status: 'error', database: 'down' };
    }
  }
}
```

- `@Injectable()`: báo cho NestJS biết nó được phép **tự tạo** class này và **tiêm** (inject) vào chỗ khác cần dùng.
- `constructor(private readonly dataSource: DataSource) {}`: đây là **dependency injection**. Bạn không hề viết `new DataSource(...)`. NestJS thấy constructor cần một `DataSource`, liền đưa kết nối mà `TypeOrmModule` đã tạo vào. Phần 2 sẽ học kỹ cơ chế này.
- `private readonly`: vừa khai báo thuộc tính `this.dataSource`, vừa gán giá trị chỉ trong một dòng. `readonly` nghĩa là không gán lại được.
- `dataSource.query('SELECT 1')`: chạy một câu SQL tối thiểu để biết database còn sống. Từ Phần 2 sẽ dùng repository thay vì viết SQL tay.
- `toISOString()`: API luôn trả giờ UTC (`2026-11-06T14:58:08.721Z`), để frontend tự đổi sang giờ Việt Nam.
- `ApiInfo`, `HealthStatus` (khai báo ở đầu file) là `interface`, mô tả hình dạng dữ liệu trả về. TypeScript báo lỗi ngay khi gõ nếu trả thiếu field hoặc sai kiểu.

#### `server/src/app.controller.ts`: controller

```ts
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  // GET /api/v1 - basic API information
  @Get()
  getInfo(): ApiInfo {
    return this.appService.getInfo();
  }

  // GET /api/v1/health - 200 when the database is reachable, 503 otherwise.
  @Get('health')
  async getHealth(): Promise<HealthStatus> {
    const health = await this.appService.checkHealth();
    if (health.status !== 'ok') throw new ServiceUnavailableException(health);
    return health;
  }
}
```

- `@Controller()` không có tham số nên dùng đường dẫn gốc. Cộng với tiền tố ở `main.ts`, ta có:
  - `@Get()` → **`GET /api/v1`**
  - `@Get('health')` → **`GET /api/v1/health`**
- Method trả về object thì NestJS tự đổi sang JSON, status mặc định là 200.
- `throw new ServiceUnavailableException(...)`: ném lỗi có sẵn của NestJS, tự trả mã **503**. Docker và load balancer dựa vào mã này để biết API chưa sẵn sàng. Các exception hay dùng khác: `NotFoundException` (404), `BadRequestException` (400), `UnauthorizedException` (401).
- Controller **không** tự chạy SQL mà gọi service. Đây là quy tắc chia việc của NestJS.

Mỗi lần khởi động, log của NestJS liệt kê các route nó tìm thấy:

```
Mapped {/api/v1, GET} route
Mapped {/api/v1/health, GET} route
```

Rất tiện để kiểm tra route của bạn đã được đăng ký chưa.

#### Test: `src/app.controller.spec.ts` và `test/app.e2e-spec.ts`

```powershell
npm test            # unit test: 3 passed, không cần SQL Server
npm run test:e2e    # e2e test: 2 passed, cần SQL Server đang chạy
```

- **Unit test** kiểm tra từng phần nhỏ. Test này thay `DataSource` thật bằng một **object giả**:

  ```ts
  const fakeDataSource = { query: vi.fn() };
  // ...
  providers: [AppService, { provide: DataSource, useValue: fakeDataSource }],
  ```

  Dòng `{ provide: DataSource, useValue: fakeDataSource }` nói với NestJS: "ai cần `DataSource` thì đưa object giả này". Nhờ dependency injection, test chạy được mà không cần SQL Server. Muốn giả lập database chết thì cho hàm giả ném lỗi: `fakeDataSource.query.mockRejectedValue(new Error(...))`.
- **E2E test** khởi động cả ứng dụng thật, rồi gọi HTTP vào bằng thư viện `supertest`. Test này **không** chạy `main.ts`, nên route ở đây là `/health` chứ không có tiền tố `/api/v1`.

### Bước 3: Đọc hiểu database và Docker

#### `.env`: một file cấu hình cho cả hệ thống

Xem bảng giải thích từng biến ở mục **4. Biến môi trường** trong README. Hai điểm cần nhớ:
- `DB_PASSWORD` vừa là mật khẩu API dùng để đăng nhập, vừa là mật khẩu `sa` khi tạo container SQL Server.
- `.env` nằm trong `.gitignore`, nên **không bao giờ** lên GitHub. Mỗi người tự tạo file này từ `.env.example`.

#### `docker-compose.yml`

```yaml
name: tech-store

services:
  sqlserver:
    image: mcr.microsoft.com/mssql/server:2022-latest
    environment:
      ACCEPT_EULA: 'Y'
      MSSQL_PID: Developer
      MSSQL_SA_PASSWORD: ${DB_PASSWORD:?Missing .env - copy .env.example to .env first}
      DB_NAME: ${DB_NAME:-TechStoreDb}
    ports: ['1433:1433']
    volumes: ['sqlserver-data:/var/opt/mssql']
    healthcheck:
      test: /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P "$$MSSQL_SA_PASSWORD" -C -b -Q "IF DB_ID('$$DB_NAME') IS NULL CREATE DATABASE [$$DB_NAME]; SELECT 1"
      ...
```

- `name: tech-store`: đặt cố định tên project. Container sẽ tên `tech-store-sqlserver-1`, dù teammate clone repo về thư mục tên gì.
- `image`: SQL Server 2022 chính chủ của Microsoft.
  - `ACCEPT_EULA: 'Y'`: đồng ý điều khoản sử dụng.
  - `MSSQL_PID: Developer`: bản Developer miễn phí, đủ tính năng, chỉ dùng để học và phát triển.
- `${DB_PASSWORD:?...}`: Docker Compose tự đọc file `.env` nằm cạnh nó. Cú pháp `:?` nghĩa là thiếu biến thì **dừng và báo lỗi** kèm câu hướng dẫn. Cú pháp `:-TechStoreDb` nghĩa là thiếu biến thì dùng giá trị mặc định.
- `ports: ['1433:1433']`: cổng của máy bạn ← cổng trong container. Nhờ đó API chạy ở máy kết nối được tới `localhost:1433`.
- `volumes`: dữ liệu lưu trong volume `sqlserver-data`. Tắt hay xoá container cũng không mất dữ liệu. Chỉ `docker compose down -v` mới xoá.
- `healthcheck`: cứ 10 giây Docker chạy câu lệnh này trong container:
  - `IF DB_ID('TechStoreDb') IS NULL CREATE DATABASE [TechStoreDb]`: chưa có database thì tạo. Nhờ vậy teammate **không phải tạo database bằng tay**.
  - `SELECT 1`: chạy được thì container được đánh dấu `healthy`. Lệnh `npm run db:up` (tức `docker compose up -d --wait`) đợi tới lúc này mới kết thúc.
  - `$$` là ký tự `$` thật. Biến được đọc **bên trong** container, không phải do Docker Compose thay.
  - `-C`: tin chứng chỉ tự ký, chỉ dùng ở máy local. `-b`: câu SQL lỗi thì trả mã lỗi, để healthcheck biết mà báo `unhealthy`.

Phần `server` và `web` có `profiles: ['app']`, nghĩa là chúng **chỉ** chạy khi gọi với `--profile app` (lệnh `npm run app:up`). Bước 5 sẽ nói về phần này.

#### Kết nối SQL Server bằng VS Code

Cài extension **SQL Server (mssql)**. Mở tab **SQL Server** ở thanh bên trái → **Add Connection**:

| Thông tin | Giá trị |
|---|---|
| Server | `localhost` |
| Authentication | SQL Login |
| User | `sa` |
| Password | `TechStore@123` (giá trị `DB_PASSWORD` trong `.env`) |
| Trust server certificate | Bật (chỉ ở máy local) |

Mở một cửa sổ query mới, thử chạy:

```sql
SELECT name, create_date FROM sys.databases;   -- liệt kê database, phải có TechStoreDb
SELECT @@VERSION;                                -- phiên bản SQL Server
```

Sau khi chạy `npm run db:reset`, `TechStoreDb` có 8 bảng cùng dữ liệu mẫu: 25 sản phẩm, 46 phiên bản điện thoại/laptop/tablet/phụ kiện. Mở cây **Tables** để xem, hoặc chạy các câu trong [docs/sql/inspect-database.sql](../docs/sql/inspect-database.sql). Phần 4 sẽ đọc kỹ từng bảng trong `database/schema.sql` và tập viết truy vấn trên dữ liệu này.

### Bước 4: Đọc hiểu frontend React (`web/`)

#### `web/vite.config.ts`: proxy

```ts
server: {
  port: 5173,
  proxy: {
    '/api': 'http://localhost:3000',
  },
},
```

**Proxy là phần quan trọng nhất của frontend lúc này.**
- Không có proxy, web ở cổng `5173` gọi thẳng API ở cổng `3000`. Trình duyệt coi đó là hai "nguồn" (origin) khác nhau, nên bắt phải cấu hình **CORS**, và cookie đăng nhập (Phần 10) sẽ khó làm.
- Có proxy, React chỉ cần gọi `fetch('/api/v1')`. Request đi tới Vite trước, rồi Vite chuyển sang `localhost:3000`. Trình duyệt chỉ thấy một nguồn duy nhất.
- Khi chạy bằng Docker, nginx làm đúng việc này (xem `web/nginx.conf`).

#### `web/src/App.tsx`

```tsx
async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  // fetch() does not throw on 4xx/5xx, so check the status ourselves
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json() as Promise<T>
}

function App() {
  const [info, setInfo] = useState<ApiInfo | null>(null)
  const [dbUp, setDbUp] = useState<boolean | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getJson<ApiInfo>('/api/v1')
      .then(setInfo)
      .catch((err: Error) => setError(err.message))

    getJson<Health>('/api/v1/health')
      .then((health) => setDbUp(health.database === 'up'))
      .catch(() => setDbUp(false))
  }, [])
  // ...JSX
}
```

Giải thích (đây là những thứ cơ bản nhất của React):

1. **Component là một hàm trả về JSX.** JSX trông như HTML, nhưng `class` phải viết thành `className`.
2. **`useState` lưu dữ liệu có thể thay đổi** trong component. Mỗi lần gọi hàm `set...`, React vẽ lại component với giá trị mới. Bạn không cần tự sửa DOM như khi dùng jQuery.
   - `useState<boolean | null>(null)`: giá trị `null` nghĩa là "chưa biết", đang chờ API trả lời. `true`/`false` là đã có kết quả. Ba trạng thái này ứng với ba dòng hiển thị khác nhau.
3. **`useEffect(() => {...}, [])` dùng để chạy việc "bên ngoài"**, như gọi API, sau khi component đã hiển thị.
   - Mảng `[]` ở cuối nghĩa là chỉ chạy một lần.
   - Ở chế độ dev, React chạy effect **hai lần** (do `StrictMode` trong `main.tsx`) để giúp phát hiện lỗi sớm. Thấy request xuất hiện hai lần là bình thường.
4. **`getJson<T>` là hàm generic.** `T` là kiểu dữ liệu mong đợi. Gọi `getJson<ApiInfo>(...)` thì kết quả có kiểu `ApiInfo`.
   - `fetch` **không tự ném lỗi** khi status là 404 hay 500, nên phải tự kiểm tra `res.ok`.
5. **`.then(setInfo)`** là cách viết gọn của `.then((data) => setInfo(data))`.

### Bước 5: Chạy toàn bộ bằng Docker

```powershell
npm run db:down     # nếu đang chạy npm run dev, tắt nó trước (Ctrl+C)
npm run app:up      # lần đầu sẽ build image, mất vài phút
```

Mở http://localhost:8080. Trang giống hệt lúc chạy `npm run dev`, nhưng lần này cả 3 phần đều chạy trong container. Tắt bằng `npm run app:down`.

- **`server/Dockerfile`** build theo 3 giai đoạn (**multi-stage**):
  1. Cài toàn bộ thư viện.
  2. Biên dịch TypeScript ra `dist/`, rồi bỏ các thư viện chỉ dùng khi dev.
  3. Image cuối chỉ chứa `dist/` và thư viện production, chạy bằng user `node` thay vì `root` cho an toàn.
- **`web/Dockerfile`**: build React ra file tĩnh (HTML/CSS/JS), rồi dùng **nginx** để phục vụ các file đó.
- **`web/nginx.conf`**:
  - `location /api/`: chuyển request API sang container `server`. Trong Docker, các container gọi nhau bằng **tên service**, nên địa chỉ là `http://server:3000`.
  - `try_files ... /index.html`: đường dẫn lạ như `/dien-thoai/iphone-16` trả về `index.html`, để React Router (Phần 9) tự xử lý.
- Trong `docker-compose.yml`, service `server` đặt `DB_HOST: sqlserver`. Bên trong Docker, `localhost` là chính container đó, không phải máy bạn. Vì vậy API phải gọi SQL Server bằng tên service.
- `depends_on` với `condition: service_healthy`: container `web` đợi `server` healthy, `server` đợi `sqlserver` healthy, rồi mới chạy.

Chế độ này giống cách hệ thống chạy trên server thật. Khi code hằng ngày thì vẫn dùng `npm run dev`, để được tự reload khi sửa code.

### Bước 6: Thử làm hỏng để hiểu

- [ ] Đang chạy `npm run dev`, tắt SQL Server bằng `npm run db:down` rồi tải lại trang web. Dòng **SQL Server** chuyển sang "không kết nối được", và http://localhost:3000/api/v1/health trả **503**. Bật lại bằng `npm run db:up`.
- [ ] Mở DevTools (F12), tab **Network**, tải lại trang. Request đi tới `localhost:5173/api/v1`, không phải `:3000`. Đó chính là proxy.
- [ ] Gọi http://localhost:3000/api/v1/khong-co. NestJS tự trả 404 dạng JSON: `{"message":"Cannot GET /api/v1/khong-co","error":"Not Found","statusCode":404}`.
- [ ] Đổi tên file `.env` thành `.env.bak`, chạy `npm run db:up` để thấy thông báo `Missing .env`. Sau đó đổi tên lại.
- [ ] Trong `app.module.ts`, tạm đổi `'DB_NAME'` thành `'DB_NAMEX'` rồi lưu. API báo lỗi ngay khi khởi động, nhờ `getOrThrow`. Sau đó sửa lại.

### Bước 7: Đưa lên GitHub và học chung với teammate

#### Người tạo repo (làm một lần)

1. Vào https://github.com/new và tạo repo tên `tech-store`. **Không** tick "Add a README", ".gitignore" hay "license", vì repo ở máy đã có sẵn các file này. Repo trên GitHub phải trống thì lần push đầu mới không bị xung đột.
2. Commit và đẩy lên (thay `<tai-khoan>` bằng tên tài khoản GitHub):

```powershell
cd C:\NodeJS\tech-store
git add .
git status          # kiểm tra: KHÔNG được có node_modules, dist hay .env
git commit -m "Set up NestJS API, SQL Server (Docker) and React web"
git remote add origin https://github.com/<tai-khoan>/tech-store.git
git push -u origin main
```

- `git remote add origin ...`: đặt tên `origin` cho địa chỉ repo trên GitHub.
- `git push -u origin main`: đẩy nhánh `main` lên. Cờ `-u` ghi nhớ liên kết này, nên các lần sau chỉ cần `git push`.
- Lần đầu push, Windows sẽ mở cửa sổ đăng nhập GitHub (Git Credential Manager). Đăng nhập bằng trình duyệt là xong.
3. Vào **Settings → Collaborators** trên GitHub để mời teammate.

Lưu ý bảo mật khi repo để **public**:
- `.env` không lên GitHub. Luôn xem `git status` trước khi commit để chắc chắn.
- Mật khẩu `TechStore@123` có trong `.env.example`, nên **sẽ** lên GitHub. Không sao, vì nó chỉ dùng cho SQL Server chạy ở máy mỗi người. Tuyệt đối không dùng lại mật khẩu này ở server thật.

#### Teammate

Làm theo mục **2. Chạy ở máy local** trong README: clone, `copy .env.example .env`, `npm run setup`, `npm run db:up`, `npm run dev`.

#### Quy ước làm chung

- **Không code thẳng trên `main`.** Mỗi người làm trên nhánh riêng, ví dụ `git switch -c part-2-categories`. Push nhánh lên và tạo **Pull Request** để người kia review rồi mới merge vào `main`.
- Trước khi bắt đầu: `git switch main`, rồi `git pull`, rồi `npm run setup` nếu có thư viện mới.
- Trước khi tạo Pull Request: `npm run lint` và `npm test` phải qua.

### Bài tập nhỏ (tự làm, không bắt buộc)

1. Thêm route `GET /api/v1/ping` trả về `{ "pong": true }`. Gợi ý: thêm một method có `@Get('ping')` vào `AppController`. Xem log để thấy route mới được `Mapped`.
2. Viết thêm một unit test cho `getInfo()`: kiểm tra `time` là chuỗi ngày giờ hợp lệ. Gợi ý: `expect(Number.isNaN(Date.parse(info.time))).toBe(false)`.
3. Thêm nút **"Kiểm tra lại"** trên trang React, bấm vào thì gọi lại cả hai API:
   - Tách 2 lời gọi `getJson` trong `useEffect` ra thành hàm `load()`.
   - Gọi `load()` trong `useEffect` và trong `onClick` của nút.

---

## Phần 2 trở đi: học theo task trên GitHub

Từ Phần 2, mỗi phần được chia thành các **task** trên bảng Kanban **TechStore** (GitHub Projects). Mỗi task là một issue có hướng dẫn từng bước kèm code đã được chạy thử; nội dung giống hệt file tương ứng trong thư mục [`AI/tasks/`](tasks/README.md).

| Phần | Task (issue) | Hướng dẫn |
|---|---|---|
| 2 | #3 Module categories (SQL Server) · #4 Module brands (SQL Server) | [p2-1](tasks/p2-1-categories-module.md) · [p2-2](tasks/p2-2-brands-module.md) |
| 3 | #5 ValidationPipe (làm trước) · #6 DTO categories · #7 DTO brands | [p3-1](tasks/p3-1-validation-pipe.md) · [p3-2](tasks/p3-2-categories-dto.md) · [p3-3](tasks/p3-3-brands-dto.md) |
| 4 | #8 ERD · #9 Truy vấn báo cáo · #10 Truy vấn tồn kho | [p4-1](tasks/p4-1-erd.md) · [p4-2](tasks/p4-2-report-queries.md) · [p4-3](tasks/p4-3-inventory-queries.md) |
| 6 | #13 Entity Product · #14 API danh sách sản phẩm · #15 API chi tiết sản phẩm · #16 Filter lỗi SQL (song song với #13) | [p6-1](tasks/p6-1-product-entities.md) · [p6-2](tasks/p6-2-product-list-api.md) · [p6-3](tasks/p6-3-product-detail-api.md) · [p6-4](tasks/p6-4-sql-exception-filter.md) |
| 7 | #17 Entity User · #18 Đăng ký, đăng nhập JWT · #19 AuthGuard, @Public · #20 Phân quyền admin (làm theo thứ tự) | [p7-1](tasks/p7-1-user-entity.md) · [p7-2](tasks/p7-2-register-login.md) · [p7-3](tasks/p7-3-auth-guard.md) · [p7-4](tasks/p7-4-roles-guard.md) |
| 8 | #21 Swagger đầy đủ · #22 Unit test categories, brands · #23 Unit test products, auth (làm song song được) | [p8-1](tasks/p8-1-swagger-docs.md) · [p8-2](tasks/p8-2-unit-test-categories-brands.md) · [p8-3](tasks/p8-3-unit-test-products-auth.md) |
| 9 | #24 Layout, Router · #25 API client, TanStack Query · #26 Trang chủ · #27 Danh sách sản phẩm · #28 Chi tiết sản phẩm | [p9-1](tasks/p9-1-layout-router.md) · [p9-2](tasks/p9-2-api-client-query.md) · [p9-3](tasks/p9-3-home-page.md) · [p9-4](tasks/p9-4-product-list-page.md) · [p9-5](tasks/p9-5-product-detail-page.md) |
| 10 | #29 Đăng ký, đăng nhập (web) · #30 Giỏ hàng | [p10-1](tasks/p10-1-auth-pages.md) · [p10-2](tasks/p10-2-cart.md) |
| 11 | #31 API đặt hàng (transaction) · #32 API lịch sử, huỷ đơn · #33 Trang thanh toán · #34 Trang lịch sử đơn (giao diện làm sau API cùng phần) | [p11-1](tasks/p11-1-orders-api.md) · [p11-2](tasks/p11-2-order-history-cancel.md) · [p11-3](tasks/p11-3-checkout-page.md) · [p11-4](tasks/p11-4-order-history-page.md) |
| 12 | #35 API admin sản phẩm · #36 Upload ảnh · #37 API admin đơn hàng · #38 Giao diện admin sản phẩm · #39 Giao diện admin đơn hàng | [p12-1](tasks/p12-1-admin-products-api.md) · [p12-2](tasks/p12-2-upload-images.md) · [p12-3](tasks/p12-3-admin-orders-api.md) · [p12-4](tasks/p12-4-admin-products-ui.md) · [p12-5](tasks/p12-5-admin-orders-ui.md) |
| 13 | #40 API báo cáo · #41 Dashboard (cần `npm run db:seed-orders` để có dữ liệu) | [p13-1](tasks/p13-1-reports-api.md) · [p13-2](tasks/p13-2-dashboard.md) |
| 14 | #42 Migration · #43 CI, #44 triển khai: soạn sau | [p14-1](tasks/p14-1-migrations.md) |

Luồng làm một task: nhận task (Assignees) → kéo sang **In progress** → tạo nhánh → làm theo hướng dẫn → Pull Request có `Closes #<số>` → teammate review → merge (thẻ tự sang **Done**).

Lưu ý khi pull code Phần 7 về: thêm `JWT_SECRET` và `JWT_EXPIRES_IN` vào `.env` của mình (xem `.env.example`), thiếu là API không khởi động.

---

## Tính năng mở rộng (ngoài lộ trình 14 phần)

Phần này ghi lại các tính năng làm thêm sau khi xong lộ trình. Không cần gõ lại từng dòng như các phần trước: đọc để hiểu **vì sao làm như vậy**, rồi mở file được nhắc tới trong repo để xem đầy đủ.

| Issue / PR | Nội dung |
|---|---|
| #24–#41 → PR #64 | Dựng giao diện cửa hàng và trang quản trị (các task giao diện Phần 9–13) |
| #65 → PR #66 | Giao diện tông đỏ kiểu CellphoneS, 43 sản phẩm mẫu có mô tả, hình minh hoạ tự vẽ (SVG) |
| #67 → PR #68 | Ảnh sản phẩm thật, chuyển tiếng Việt/tiếng Anh, banner đổi được, ảnh đại diện, chatbot |
| #73, #74 | Icon lucide-react, thông báo sonner |
| #4 (fork) | Sổ địa chỉ giao hàng: React Hook Form + Zod 4 + Radix UI |
| #13 (fork) | Database migration tự chạy khi deploy (TypeORM migrations) |
| #11 (fork) | Tự viết DatePicker cho banner: date-fns + Radix Popover + React Hook Form `Controller` |

### Cập nhật database khi pull code #67 về

#67 thêm bảng `Banners` và cột `Users.avatarUrl`. Database cũ chưa có, nên API sẽ báo lỗi SQL. Chọn một trong hai cách:

```powershell
nvm use 22.23.4       # bắt buộc Node 22: Node 20 làm argon2 bị crash
npm run db:upgrade    # thêm bảng/cột còn thiếu, GIỮ dữ liệu cũ
# hoặc
npm run db:reset      # tạo lại toàn bộ + dữ liệu mẫu (MẤT đơn hàng đã có)
```

`database/upgrade.sql` chạy bao nhiêu lần cũng được (**idempotent**), vì nó hỏi trước khi tạo:

```sql
IF COL_LENGTH('Users', 'avatarUrl') IS NULL
  ALTER TABLE Users ADD avatarUrl NVARCHAR(500) NULL;
IF OBJECT_ID('Banners', 'U') IS NULL
  EXEC('CREATE TABLE Banners (...)');
```

> Vì sao bọc `CREATE TABLE` trong `EXEC('...')`? SQL Server biên dịch **cả batch** (đoạn giữa hai chữ `GO`) trước khi chạy dòng nào. Lệnh nằm trong batch mà nhắc tới bảng/cột chưa có (ví dụ thêm sau này một câu `UPDATE` dùng cột mới ngay dưới `ALTER TABLE`) có thể làm cả batch lỗi từ bước biên dịch. Chuỗi trong `EXEC` chỉ được biên dịch lúc nó thật sự chạy, nên an toàn hơn. Mỗi bước cũng được tách bằng `GO` riêng vì lý do này.

### 1. Ảnh sản phẩm thật (Wikimedia Commons)

**Vấn đề:** ảnh trên web của hãng hay của các cửa hàng (CellphoneS, TGDĐ...) đều có bản quyền. Lấy về dùng, kể cả cho dự án học, là vi phạm.

**Cách làm:** chỉ dùng ảnh trên [Wikimedia Commons](https://commons.wikimedia.org) có **giấy phép tự do**:

| Giấy phép | Được dùng không? | Điều kiện |
|---|---|---|
| CC0 | Có | Không cần ghi gì (vẫn nên ghi) |
| CC BY 4.0 | Có | **Phải ghi tên tác giả**, giấy phép, nguồn |
| CC BY-SA 4.0 | Có | Như CC BY, và nếu chỉnh sửa ảnh thì bản sửa cũng phải dùng CC BY-SA |

- `web/scripts/fetch-commons-photos.mjs` có bảng `slug sản phẩm → tên file trên Commons`. Mỗi file đã được chọn bằng tay và mở ra xem để chắc đúng model. Script hỏi API công khai của Commons (không cần key), tải ảnh về `web/public/images/photos/` và ghi `credits.json` (tác giả, giấy phép, link nguồn).
- 25/43 sản phẩm có ảnh thật. Sản phẩm không tìm được ảnh tự do đúng model thì giữ hình vẽ, không lấy ảnh "gần giống".
- Nghĩa vụ ghi tên tác giả được làm ở 2 chỗ: trang **`/nguon-anh`** (link ở footer) và dòng chú thích nhỏ dưới ảnh trên trang chi tiết.
- `seed.sql`: sản phẩm có ảnh thật thì ảnh thật làm thumbnail và đứng đầu gallery (`sortOrder = 0`), các hình vẽ vẫn là ảnh phụ.

### 2. Chuyển tiếng Việt / tiếng Anh

Có hai nửa: **server dịch thông báo lỗi**, **web dịch giao diện**.

#### 2a. Server: dịch thông báo lỗi theo `Accept-Language`

Toàn bộ code vẫn ném lỗi bằng tiếng Việt như cũ. Không sửa hàng trăm chỗ `throw`, mà thêm **một filter toàn cục** đứng ở cửa ra: lỗi nào đi ra cũng qua đây, và nếu client xin tiếng Anh thì đổi chữ.

```ts
// server/src/common/filters/http-exception.filter.ts
@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost): void {
    sendHttpError(host, exception); // translates the body, keeps { message, error, statusCode }
  }
}
```

- `requestLang()` đọc header: `Accept-Language: en` hoặc `en-US,en;q=0.9` → tiếng Anh; còn lại → tiếng Việt.
- Từ điển ở `server/src/common/i18n/en-messages.ts`:
  - `EN_MESSAGES`: câu cố định → tiếng Anh.
  - `EN_PATTERNS`: câu có giá trị bên trong, dùng regex để giữ lại giá trị. Ví dụ `Không tìm thấy sản phẩm id=5` → `Product id=5 not found`.
- Câu nào chưa có trong từ điển thì gửi nguyên tiếng Việt. Quên dịch một câu không làm hỏng gì.
- `SqlExceptionFilter` cũng gửi lỗi qua `sendHttpError`, nên lỗi SQL cũng được dịch.

Thử bằng PowerShell:

```powershell
curl.exe -s http://localhost:3000/api/v1/auth/me -H "Accept-Language: en"
# {"message":"Please log in","error":"Unauthorized","statusCode":401}
```

> **Câu hỏi hay gặp:** NestJS có thư viện `@nestjs/i18n`, sao không dùng? Thư viện đó bắt đổi mọi thông báo thành key (`'errors.notFound'`), tức là sửa toàn bộ code đã viết từ Phần 2. Ở đây từ điển "câu Việt → câu Anh" đủ dùng và không động vào code cũ. Dự án mới từ đầu thì nên cân nhắc thư viện.

#### 2b. Web: i18next, key chính là câu tiếng Việt

Thư viện: `i18next` + `react-i18next`. Thiết lập ở `web/src/i18n/index.ts`.

```tsx
const { t } = useTranslation()
<button>{t('Thêm vào giỏ')}</button>                    // EN: "Add to cart"
<p>{t('Còn {{n}} sản phẩm', { n: variant.stock })}</p>  // EN: "{{n}} in stock"
```

- **Key là chính câu tiếng Việt.** Tiếng Việt không cần file từ điển: không tìm thấy key thì i18next hiện nguyên key. Chỉ cần `web/src/i18n/en/*.json` (`common`, `shop`, `admin`) dạng `{ "Thêm vào giỏ": "Add to cart" }`. Đọc code vẫn thấy ngay chữ hiện trên màn hình.
- `keySeparator: false`, `nsSeparator: false`: mặc định i18next coi `.` và `:` trong key là dấu phân cấp. Key của mình là câu văn có dấu chấm, nên phải tắt.
- **Không đặt tên biến là `count`.** `t('...', { count: 3 })` làm i18next đi tìm key số nhiều (`..._one`, `..._other`). Dùng `n`, `name`, `price`...
- **Hằng số ngoài component** (mảng menu, bảng nhãn trạng thái): `t()` chỉ chạy được trong component. Bọc chữ bằng `tk('...')` (hàm trả về nguyên chữ, chỉ để đánh dấu), lúc render mới `t(LABEL)`.
- **Một từ Việt, hai nghĩa Anh:** "Xoá" trong giỏ hàng là "Remove", ở admin là "Delete". Dùng context: `t('Xoá', { context: 'cart' })` đọc key `Xoá_cart`, không có thì quay về `Xoá`.
- **Dữ liệu từ database không dịch:** tên, mô tả sản phẩm, tên khách... Riêng 4 tên danh mục thì dịch bằng `t(category.name)`.
- Giá và ngày: `web/src/lib/format.ts` (`formatPrice`, `formatDateTime`...) tự chọn `vi-VN` hoặc `en-US` theo ngôn ngữ đang dùng.
- `api.ts` gửi `Accept-Language` theo ngôn ngữ đang chọn → lỗi từ server cũng ra đúng ngôn ngữ (nối với 2a).
- **Đổi ngôn ngữ thì cả app vẽ lại:** `formatPrice` là hàm thường, không tự biết ngôn ngữ vừa đổi. `LanguageRoot` bọc `<App>` bằng `key={i18n.language}`. Key đổi thì React dựng lại toàn bộ bên trong. Giỏ hàng, đăng nhập, cache API nằm phía trên nên không mất.
- **Kiểm tra quên dịch:** `npm run i18n:check` (trong `web/`) báo:
  - key thiếu bản tiếng Anh;
  - chữ tiếng Việt còn sót ngoài `t()`/`tk()`, kèm số dòng.

  Thêm chữ mới trên giao diện thì chạy lệnh này trước khi tạo PR.

### 3. Banner trang chủ đổi được

**Bảng `Banners`:** tiêu đề, mô tả, chữ trên nút (mỗi thứ có cột `...En` cho tiếng Anh), ảnh, link, thứ tự, bật/tắt, `startsAt`/`endsAt`.

- `CONSTRAINT CK_Banners_dates CHECK (startsAt IS NULL OR endsAt IS NULL OR endsAt > startsAt)`: database tự chặn ngày kết thúc trước ngày bắt đầu. Service cũng kiểm tra để trả lỗi 400 dễ hiểu.

**Hai nhóm API cho hai đối tượng:**

| API | Ai gọi | Trả về |
|---|---|---|
| `GET /banners` (`@Public`) | Trang chủ | Chỉ banner đang bật **và** đang trong khoảng ngày |
| `/admin/banners` (`@Roles('admin')`) | Trang quản trị | Tất cả, kể cả ẩn và hết hạn; thêm, sửa, xoá, upload ảnh |

Lọc "đang trong khoảng ngày" bằng query builder. `NULL` nghĩa là không giới hạn:

```ts
.where('b.isActive = 1')
.andWhere('(b.startsAt IS NULL OR b.startsAt <= :now)', { now })
.andWhere('(b.endsAt IS NULL OR b.endsAt > :now)', { now })
```

Nhờ vậy admin có thể soạn trước banner Tết, đặt ngày, rồi để nó **tự hiện và tự ẩn**, không ai phải thức lúc 0 giờ để bật.

**Lưu file upload: `server/src/uploads/uploads.service.ts`** (dùng chung cho banner và avatar):
- **Không dùng tên file của người dùng**, đặt tên ngẫu nhiên `randomUUID()`. Tên gốc có thể chứa `../` (ghi ra ngoài thư mục), dấu tiếng Việt, hoặc trùng với file khác.
- Khi xoá chỉ xoá đường dẫn bắt đầu bằng `/uploads/` và không có `..`. Ảnh mẫu `/images/...` hay link `https://...` thì không đụng tới.
- Kiểm tra ảnh bằng **nội dung file** (`FileTypeValidator`), không tin đuôi `.jpg`: file text đổi tên thành `.jpg` vẫn bị từ chối.

**Web:**
- `HomeBanner` lấy `GET /banners`. Không có banner nào đang chạy (hoặc API lỗi) thì quay về slider sản phẩm nổi bật như cũ, nên trang chủ không bao giờ trống.
- Ảnh dùng `object-cover object-right`: màn hình hẹp thì cắt bớt bên trái, phần sản phẩm vẽ bên phải vẫn còn. Chữ đặt ở nửa trái, có lớp nền tối mờ phía sau để đọc được trên ảnh sáng.
- Trang **Admin > Banner**: danh sách có nhãn trạng thái (Đang hiển thị / Chờ đến ngày / Đã hết hạn / Đang ẩn), form có **xem trước** cả hai ngôn ngữ.
- Ô `<input type="datetime-local">` cho giá trị giờ địa phương không có múi giờ (`2026-12-20T08:00`). Gửi lên phải đổi sang UTC: `new Date(value).toISOString()`. Hiện ra thì làm ngược lại. Database lưu UTC (nhớ `useUTC: true` ở Phần 2).
- Hình banner mẫu do `web/scripts/generate-banner-images.mjs` vẽ (`npm run banners`).

### 4. Ảnh đại diện

`POST /auth/me/avatar` (multipart, field `file`) và `DELETE /auth/me/avatar`. Cả hai trả về user đã cập nhật.

**Một lỗi bảo mật suýt mắc** (đáng nhớ nhất trong #67):

```ts
// WRONG: leaks passwordHash
return { ...user, avatarUrl: url };

// RIGHT: change the entity itself
user.avatarUrl = url;
return user;
```

`{ ...user }` tạo ra một **object thường**, không còn là `User`. `ClassSerializerInterceptor` (Phần 7) chỉ áp dụng `@Exclude()` cho object thuộc class `User`. Object thường đi qua nguyên vẹn, kèm cả `passwordHash`. Test e2e `test/avatar.e2e-spec.ts` có dòng `expect(res.body).not.toHaveProperty('passwordHash')` để giữ lỗi này không quay lại.

Web: upload xong, `AuthProvider` có thêm `updateUser(user)` gọi `queryClient.setQueryData(['me'], user)`. Header đổi avatar ngay, không cần gọi lại `/auth/me`.

### 5. Chatbot (theo kịch bản, không dùng AI)

`POST /api/v1/chat` với body `{ "message": "...", "lang": "vi" | "en" }`, không cần đăng nhập. Nút chat nổi ở góc phải mọi trang shop.

**Vì sao không gọi AI (ChatGPT, Claude...)?** Cần API key, tốn tiền theo lượt, và có thể "bịa" giá hoặc chính sách. Chatbot kịch bản miễn phí, trả lời đúng 100% những gì mình viết sẵn, đủ cho nhu cầu hỏi đáp của một cửa hàng. Sau này muốn nâng cấp thì chỉ thay `ChatService`, giữ nguyên API và widget.

Các bước xử lý một câu hỏi (`server/src/chat/`):

```
"Laptop dưới 20 TRIỆU!"
  1. normalize   → "laptop duoi 20 trieu"         bỏ dấu, chữ thường: gõ không dấu vẫn hiểu
  2. Hỏi đáp?    → không chứa "giao hàng", "đổi trả", "thanh toán"...
  3. parsePrice  → maxPrice = 20.000.000          "dưới/trên/từ...đến/tầm", "tr/triệu/k"
  4. readPlan    → category = laptop              + hãng, rẻ/cao cấp, gaming, từ còn lại
  5. search      → ProductsService.findAll(...)   dùng lại service của trang sản phẩm
  6. xếp hạng    → giữ sản phẩm có tên trùng nhiều từ nhất với câu hỏi
```

- **Thứ tự quan trọng:** câu hỏi đáp được xét trước tìm sản phẩm. "Phí ship laptop" là hỏi phí ship, không phải tìm laptop. "Số điện thoại shop" là hỏi liên hệ, không phải tìm điện thoại.
- **So từ nguyên vẹn:** `hasPhrase('chi oi', ['hi'])` là `false`. Nếu so chuỗi con thì "chị" bị hiểu thành "hi" (chào).
- **Số không có đơn vị:** "iphone 17" là tên model, không phải giá. Chỉ coi là giá khi có từ khoá ("dưới 10") hoặc đơn vị tiền ("10tr", "500k"). Regex có `(?<![a-z0-9])` để "s25", "a56" không bị đọc thành 25, 56.
- **Tên không nói thẳng loại hàng:** "tai nghe" phải ra cả AirPods và Galaxy Buds, "gaming" phải ra ROG, Legion, Nitro, Victus. Bảng `NAME_HINTS` ghi những liên kết này.
- Unit test ở `chat-text.spec.ts` và `chat.service.spec.ts`. Muốn bot hiểu thêm câu mới thì **viết test trước** (câu hỏi → kết quả mong muốn), rồi mới sửa từ khoá.

Widget (`web/src/components/ChatWidget.tsx`): gợi ý bấm nhanh, thẻ sản phẩm bấm được, lịch sử chat lưu trong `sessionStorage` (chuyển trang vẫn còn, đóng tab thì mất).

### 6. Chatbot thông minh (Claude + kịch bản) và nút Messenger/Zalo

Nâng cấp mục 5. API vẫn là `POST /api/v1/chat`, nhưng body có thêm `history` (các lượt chat trước), nên bot hiểu câu hỏi nối tiếp như "có cái nào rẻ hơn không".

**Cập nhật database:** có thêm bảng `Settings`, nên sau khi pull code về chạy `npm run db:reset` (tạo lại bảng và dữ liệu mẫu, mất dữ liệu cũ). Database trên Neon thì chạy câu `CREATE TABLE "Settings" (...)` ở cuối `database/schema.sql` trong Neon SQL editor, không mất dữ liệu.

#### 6a. Hai bộ não, một cửa vào

```
ChatController  (@Public, giới hạn tốc độ, đọc token nếu có)
  └─ ChatService            "mặt tiền": chọn bộ não
       ├─ ChatAiService     Claude + tools: có ANTHROPIC_API_KEY thì dùng
       └─ ChatRulesService  kịch bản: không có key, hoặc AI lỗi thì dùng
            (cả hai đọc dữ liệu qua ChatCatalog → ProductsService, OrdersService)
```

```ts
// server/src/chat/chat.service.ts (rút gọn)
if (this.ai.enabled) {
  try {
    return await this.ai.answer(input);
  } catch (error) {
    this.logger.warn(`Claude could not answer, using the rules: ${describeAiError(error)}`);
  }
}
return this.rules.answer(input);
```

- **Không có key thì shop vẫn chạy.** Máy teammate, CI, test e2e (`CHAT_AI: 'off'` trong `vitest.config.e2e.ts`) đều dùng kịch bản, không tốn tiền.
- **AI lỗi** (hết hạn mức, mất mạng, key sai) thì khách vẫn nhận câu trả lời từ kịch bản, chỉ server ghi log cảnh báo.
- Câu trả lời có `source: 'ai' | 'rules'` để biết bộ não nào đã trả lời.

#### 6b. Claude trả lời bằng dữ liệu thật: tools

Vấn đề ở mục 5 là AI có thể "bịa" giá. Cách chữa: **không đưa bảng giá vào prompt**, mà cho Claude 3 công cụ (`chat-ai.tools.ts`). Claude tự quyết định gọi công cụ nào, server chạy công cụ đó bằng service có sẵn, rồi gửi kết quả lại cho Claude:

| Tool | Làm gì |
|---|---|
| `search_products` | Tìm theo từ khoá, danh mục, hãng, khoảng giá, cách sắp xếp |
| `get_product_details` | Giá từng phiên bản, màu, tồn kho, thông số |
| `get_my_orders` | Đơn hàng **của chính người đang chat** (khách chưa đăng nhập → `not_logged_in`) |

Vòng lặp (`chat-ai.service.ts`), tối đa 6 vòng:

```
gửi câu hỏi + tools ──► Claude trả lời stop_reason = "tool_use"?
        ▲                    │ có: chạy từng tool, gửi TẤT CẢ kết quả trong 1 tin nhắn
        └────────────────────┘ không: lấy chữ trả lời, xong
```

- **Bảo mật:** `userId` lấy từ JWT phía server, **không** lấy từ tham số Claude gửi. Dù khách nhắn "xem đơn của user số 5", tool vẫn chỉ đọc đơn của chính họ. Tool cũng không trả địa chỉ, số điện thoại.
- **Kiểm tra input của tool:** Claude có thể gửi sai kiểu. Sai thì trả `is_error: true` kèm lý do để Claude tự sửa, không ném lỗi 500.
- **Thẻ sản phẩm:** prompt dặn Claude kết thúc bằng dòng `[[products: slug-a, slug-b]]`. Server cắt dòng này ra và chỉ hiện sản phẩm có thật (đã xuất hiện trong kết quả tool hoặc tìm thấy trong DB). Claude có gõ nhầm slug thì thẻ đó bị bỏ, không hiện thẻ hỏng.
- **Lịch sử:** gửi tối đa 10 lượt gần nhất. Lượt của bot kèm `[products shown: ...]` để Claude biết "cái thứ 2" là cái nào.
- **Cấu hình gọi API:** model mặc định `claude-opus-5-5` (đổi bằng `CHAT_AI_MODEL`), `thinking: adaptive`, `effort: 'low'` (câu hỏi bán hàng không cần suy nghĩ lâu), system prompt có `cache_control` để các lượt sau rẻ hơn, `timeout` 30 giây.

#### 6c. Kịch bản cũng thông minh hơn

`ChatRulesService` (đổi tên từ `ChatService` cũ) xử lý theo thứ tự:

1. **Sửa lỗi gõ** (`fixTypos`): "lapptop gamming" → "laptop gaming". Dùng khoảng cách chỉnh sửa (đếm cả hai chữ đổi chỗ), chỉ với từ dài từ 4 chữ cái và chỉ khi có **đúng một** từ gần nhất, để không sửa bừa.
2. **Mã đơn** (`TS` + 6 số + 6 ký tự): tra đơn nếu đã đăng nhập, chưa thì đưa link đăng nhập.
3. **So sánh** "iphone 17 vs s25 ultra": giá, hãng, tồn kho, các thông số chung (nhãn tiếng Việt qua `SPEC_LABELS`), và "rẻ hơn bao nhiêu".
4. **Hỏi đáp** như mục 5. Hỏi liên hệ/Zalo/Messenger thì kèm nút mạng xã hội.
5. **Chi tiết** "cái thứ 2 còn màu nào", "iphone 17 pro thông số".
6. **Câu nối tiếp** "rẻ hơn", "đắt hơn", "còn nữa không": lấy lại điều kiện tìm lần trước từ `history`, đổi khoảng giá, bỏ các sản phẩm đã hiện. Không còn gì trong cùng hãng/nhóm thì nới ra cả danh mục.
7. **Tìm sản phẩm** như mục 5.

Các bảng từ khoá nằm ở `chat-words.ts`, câu trả lời hai thứ tiếng ở `chat-texts.ts`.

#### 6d. Chống spam: rate limit

Mỗi tin nhắn có thể là một lần gọi API tính tiền, nên route chat bị giới hạn bằng một guard tự viết (`chat-rate-limit.guard.ts`): mặc định **20 tin/phút cho mỗi IP** (`CHAT_RATE_LIMIT`). Vượt quá thì trả 429 "Bạn nhắn hơi nhanh...".

- Không dùng `@nestjs/throttler`: gói đó là CommonJS và `require()` `@nestjs/common` (bản 12 chỉ có ESM), nên trên Vercel server sập với `ERR_REQUIRE_ESM`.
- Chỉ gắn cho chat: `ChatRateLimitGuard` khai báo trong `ChatModule`, `@UseGuards(ChatRateLimitGuard)` trên controller. Các API khác không bị ảnh hưởng.
- Bộ đếm nằm trong bộ nhớ của từng instance, nên trên Vercel (nhiều instance) giới hạn chỉ gần đúng.
- Chạy sau nginx thì `request.ip` là IP của nginx. Server đọc `X-Real-IP` **chỉ khi** request đến từ IP nội bộ (nginx). Khách gửi header giả từ ngoài vào thì bị bỏ qua.

#### 6e. Đăng nhập không bắt buộc trên route `@Public`

Chat cho khách vãng lai dùng, nhưng nếu đã đăng nhập thì tra được đơn. `AuthGuard` toàn cục bỏ qua route `@Public`, nên controller tự đọc token:

```ts
// server/src/chat/chat.controller.ts (rút gọn)
private async optionalUserId(request: Request): Promise<string | undefined> {
  const [type, token] = request.headers.authorization?.split(' ') ?? [];
  if (type !== 'Bearer' || !token) return undefined;
  try {
    return (await this.jwtService.verifyAsync<JwtPayload>(token)).sub;
  } catch {
    return undefined; // bad or expired token: treat as a guest, never 401
  }
}
```

#### 6f. Nút Messenger / Zalo / Facebook

Không làm bot trả lời trên Facebook (cần webhook, duyệt app, server public). Thay vào đó là **nút mở chat với nhân viên** trên chính app Messenger/Zalo:

- Bảng `Settings(name, value)`: lưu dạng key/value, thêm cài đặt mới không cần sửa schema. Cột tên là `name` vì `key` là từ khoá của SQL Server, nơi bảng này được tạo lần đầu.
- `GET /settings` (@Public) và `PATCH /admin/settings` (@Roles('admin')). DTO chỉ nhận link `http(s)://` hoặc chuỗi rỗng (`@ValidateIf(v => v !== '')` + `@IsUrl`). Chặn được link `javascript:...`, loại link chạy code khi khách bấm.
- Trang **Admin > Cài đặt** (`/admin/cai-dat`) để nhập link. Ô nào trống thì nút đó ẩn.
- `SocialLinks.tsx` hiện ở hai chỗ: dải "Gặp nhân viên:" trong khung chat và cột liên hệ ở footer. Link ngoài luôn có `target="_blank" rel="noopener noreferrer"`.

#### 6g. Bật AI

```powershell
# .env ở thư mục gốc tech-store, cùng chỗ với DB_PASSWORD (KHÔNG commit file này)
# Trên Vercel: Project Settings > Environment Variables
ANTHROPIC_API_KEY=sk-ant-...   # tạo ở platform.claude.com; để trống = chỉ dùng kịch bản
CHAT_AI_MODEL=                 # trống = claude-opus-5-5
CHAT_AI=                       # đặt "off" để tắt AI dù có key
CHAT_RATE_LIMIT=20
```

Mỗi tin nhắn khi bật AI là một lần gọi API **có tính tiền**. Test AI không gọi API thật: `chat-ai.service.spec.ts` dùng client giả, trả lại các lượt đã ghi sẵn (Claude gọi tool → server chạy tool → Claude trả lời).

### 7. Icon bằng lucide-react, thông báo bằng sonner

Hai mục đầu của [lộ trình tech stack](lo-trinh-tech-stack.md). Cài: `npm install lucide-react sonner` (trong `web/`).

#### 7a. lucide-react: thư viện icon

Trước đây `components/Icons.tsx` tự vẽ 30 icon SVG. Giờ dùng lucide (hơn 1.000 icon, cùng một phong cách):

```tsx
import { ShoppingCartIcon, XIcon } from 'lucide-react'

<ShoppingCartIcon />                 // 20px, theo LucideProvider bên dưới
<XIcon className="size-6" />         // class Tailwind vẫn đổi được kích thước
```

- **Dùng tên có hậu tố `Icon`** (`UserIcon`, `SettingsIcon`). Lucide xuất cả hai tên `User` và `UserIcon`. Tên có hậu tố không đụng với kiểu dữ liệu (`type User`), đọc JSX biết ngay là icon.
- **Tree-shaking:** chỉ những icon được `import` mới vào file build. Import 27 icon thì bundle chỉ có 27 icon, không phải cả nghìn.
- **Đặt mặc định một lần** bằng `LucideProvider` trong `main.tsx`, thay vì truyền `size`, `strokeWidth` ở từng chỗ:

  ```tsx
  <LucideProvider size={20} strokeWidth={1.8}>
    <App />
  </LucideProvider>
  ```

- **Accessibility:** icon không có `aria-label` thì lucide tự gắn `aria-hidden="true"`, trình đọc màn hình bỏ qua. Nút chỉ có icon (nút đóng chat) phải có `aria-label` ở **nút**, như code đang làm.
- **Logo thương hiệu không có trong lucide** (bản 1.x đã bỏ hết, kể cả Facebook), vì logo thuộc bản quyền của các công ty đó. Messenger, Zalo, Facebook vẫn là SVG tự vẽ trong `components/BrandIcons.tsx`.
- Kiểu dữ liệu: một icon là `LucideIcon`, props là `LucideProps`. Ví dụ bảng `ICONS` trong `CategoryIcon.tsx`: `Record<string, LucideIcon>`.

#### 7b. sonner: thông báo dạng toast

```tsx
import { toast } from 'sonner'

toast.success(t('Đã lưu cài đặt.'))
toast.success(t('Đã thêm vào giỏ (đang có {{n}} sản phẩm này)', { n }), {
  action: { label: t('Xem giỏ hàng'), onClick: () => void navigate('/gio-hang') },
})
```

`<Toaster />` đặt **một lần** ở `main.tsx`, bên ngoài các trang. Gọi `toast()` ở đâu cũng hiện ở đó, kể cả ngay trước khi chuyển trang: xoá sản phẩm xong, `navigate()` về danh sách, toast "Đã xoá sản phẩm" vẫn hiện ở trang danh sách.

**Quy tắc dùng trong TechStore:**

| Trường hợp | Hiện ở đâu | Vì sao |
|---|---|---|
| Thao tác thành công (lưu, xoá, thêm vào giỏ, huỷ đơn) | **Toast** | Khách không cần cuộn tìm; tự biến mất |
| Lỗi của một ô nhập hoặc một dòng (sai định dạng, SKU trùng) | **Ngay tại chỗ** (`FormErrors`, dòng đỏ dưới hàng) | Lỗi phải nằm cạnh thứ cần sửa; toast biến mất trước khi khách kịp sửa |

Ví dụ `VariantRow.tsx`: lưu thành công → toast "Đã lưu `<mã SKU>`"; lỗi → dòng đỏ ngay dưới hàng đó.

**Gắn toast vào mutation của TanStack Query:** truyền `onSuccess` lúc gọi `mutate`, không phải lúc tạo hook, vì nội dung thông báo phụ thuộc chỗ gọi:

```tsx
cancelOrder.mutate(code, { onSuccess: () => toast.success(t('Đã huỷ đơn {{code}}', { code })) })
```

**Vị trí:** góc trên bên phải (góc dưới đã có nút chat), dịch xuống dưới nút giỏ hàng (`offset`, `mobileOffset`) để toast "Đã thêm vào giỏ" không che đúng con số vừa tăng.

### 8. Sổ địa chỉ: React Hook Form + Zod 4 + Radix UI

Issue #4 (repo fork `Thanh-Qui/Ecommerce-Tech-Store`). Khách lưu tối đa 5 địa chỉ, một địa chỉ là mặc định. Ở trang thanh toán chỉ cần chọn, không phải gõ lại. Cài (trong `web/`): `npm install react-hook-form @hookform/resolvers zod radix-ui`.

**Cập nhật database:** có thêm bảng `Addresses`. Local chạy `npm run db:add-addresses`, hoặc `npm run db:reset` nếu chấp nhận mất dữ liệu. Trên Neon: mở SQL Editor, dán nội dung `database/add-addresses.sql` rồi chạy. File này chỉ **thêm** bảng (`IF NOT EXISTS`) nên chạy lại nhiều lần vẫn an toàn.

#### 8a. Database: partial unique index

```sql
CREATE UNIQUE INDEX "UX_Addresses_userId_default" ON "Addresses" ("userId") WHERE "isDefault";
```

Index này chỉ áp lên những dòng có `"isDefault" = true`, và trong các dòng đó mỗi `userId` chỉ được xuất hiện một lần. Kết quả: dù API có bug, một người cũng không thể có hai địa chỉ mặc định. Hệ quả cho code: khi đổi mặc định phải **bỏ cờ của địa chỉ cũ trước**, rồi mới bật cờ cho địa chỉ mới. Làm ngược thứ tự thì database từ chối.

#### 8b. Backend: khoá dòng `Users` để giới hạn 5 địa chỉ đúng cả khi gửi đồng thời

`addresses.service.ts` đếm số địa chỉ rồi mới thêm. Nếu hai request "thêm địa chỉ" đến **cùng lúc**, cả hai cùng đếm được 4, cùng thêm, và người dùng có 6 địa chỉ. Cách chặn:

```ts
// SELECT ... FROM "Users" WHERE id = $1 FOR UPDATE
await manager.findOne(User, { where: { id: userId }, lock: { mode: 'pessimistic_write' } })
```

Trong transaction, request thứ hai phải **đợi** request thứ nhất commit rồi mới đếm, nên lúc đó nó đếm được 5. Vì sao khoá dòng `Users` mà không khoá các dòng `Addresses`? Vì dòng sắp được thêm **chưa tồn tại**, không có gì để khoá. Cùng ý tưởng với `FOR UPDATE` khi trừ tồn kho ở Phần 11.

Những điểm khác:
- **Địa chỉ của người khác trả 404, không trả 403.** Câu query luôn lọc theo cả `{ id, userId }`: trả 403 tức là xác nhận "địa chỉ id=7 có tồn tại", lộ thông tin thừa.
- **Không cho `PATCH /addresses/:id` sửa `isDefault`.** Đổi mặc định chạm vào 2 dòng nên có route riêng là `PATCH /addresses/:id/default`. ValidationPipe bật `forbidNonWhitelisted`, nên gửi `isDefault` vào route sửa sẽ bị 400.
- **`@Transform(trim)` chạy trước các validator:** chuỗi `"   "` thành `""` rồi bị `MinLength` chặn, không lưu được tên toàn khoảng trắng.
- **Đơn hàng giữ bản sao địa chỉ** (`shippingName`, `shippingPhone`, `shippingAddress`). Sửa hoặc xoá địa chỉ sau này không làm đổi đơn cũ. Đây là "snapshot", giống cách lưu giá vào `OrderItems`.

#### 8c. Zod 4: schema là nguồn sự thật duy nhất

```ts
// web/src/lib/schemas/address.ts
export const addressSchema = z.object({
  recipientName: z.string().trim()
    .min(2, { error: tk('Tên người nhận tối thiểu 2 ký tự') })
    .max(100, { error: tk('Tên người nhận tối đa 100 ký tự') }),
  phone: z.string().trim().regex(/^0\d{9}$/, { error: tk('Số điện thoại phải gồm 10 số, bắt đầu bằng 0') }),
  ...
})
export type AddressFormValues = z.infer<typeof addressSchema>   // kiểu TS sinh ra từ schema
```

- **Zod 4 dùng `{ error: '...' }`** (Zod 3 dùng `{ message }`, ở v4 vẫn chạy nhưng đã deprecated).
- **`.trim()` vừa kiểm tra vừa biến đổi:** `handleSubmit` nhận giá trị **đã trim**. Zod không chỉ trả lời "đúng/sai" mà còn trả về dữ liệu sạch.
- **Message là key dịch (`tk`).** Schema nằm ngoài component nên không gọi `t()` được. Form hiện lỗi bằng `t(errors.phone.message)`.
- **Test schema bằng Vitest** (`address.test.ts`, chạy `npm test` trong `web/`). Schema là hàm thuần nên test rất nhanh, không cần trình duyệt. Muốn vậy thì file schema không được import thứ cần trình duyệt: vì thế `tk` được tách ra `i18n/tk.ts`, vì `i18n/index.ts` đọc `localStorage` ngay lúc import.
- Server kiểm tra lại bằng class-validator (`CreateAddressDto`) **với cùng quy tắc**. Frontend kiểm tra để báo lỗi nhanh; backend kiểm tra vì không được tin trình duyệt.

#### 8d. React Hook Form

```tsx
const { register, handleSubmit, setError, formState: { errors, isSubmitting } } =
  useForm<AddressFormValues>({ resolver: zodResolver(addressSchema), defaultValues: {...} })

<input {...register('phone')} aria-invalid={errors.phone ? true : undefined} />
<form onSubmit={handleSubmit(onSubmit)} noValidate>
```

| So với `useState` (cách `CheckoutPage` đang làm) | React Hook Form |
|---|---|
| Mỗi ký tự gõ vào → `setForm` → render lại **cả** form | Input tự giữ giá trị (uncontrolled), RHF đọc qua `ref`; gõ phím không render lại |
| Tự viết `onChange`, `value` cho từng ô | `register('phone')` trả về sẵn `name`, `ref`, `onChange`, `onBlur` |
| Tự viết state `errors`, `isSubmitting` | Có sẵn trong `formState` |
| Tự gọi hàm kiểm tra | `zodResolver` chạy schema khi submit; ô nào đã báo lỗi thì kiểm lại ngay mỗi lần gõ |

- **`isSubmitting`** là true trong suốt lúc `onSubmit` (async) đang chạy, dùng để khoá nút Lưu, chống bấm hai lần.
- **Lỗi từ server không thuộc một ô cụ thể** (409 "tối đa 5 địa chỉ") thì dùng `setError('root.serverError', { message })` và hiện ở đầu form.
- **Form sửa nhận `defaultValues` từ địa chỉ cũ.** Vì `Dialog.Content` bị gỡ khỏi trang mỗi khi đóng, lần mở sau `useForm` được tạo mới với giá trị mới, không cần gọi `reset()`.

#### 8e. Radix UI: Dialog, AlertDialog, RadioGroup

Radix là thư viện **headless**: lo phần hành vi khó (focus, bàn phím, ARIA), không kèm CSS. Style hoàn toàn bằng Tailwind. Import từ một package: `import { Dialog, AlertDialog, RadioGroup } from 'radix-ui'`.

```tsx
<Dialog.Root open={open} onOpenChange={setOpen}>
  <Dialog.Trigger asChild><button>Sửa</button></Dialog.Trigger>
  <Dialog.Portal>
    <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-900/50" />
    <Dialog.Content className="fixed left-1/2 top-1/2 ...">
      <Dialog.Title>Sửa địa chỉ</Dialog.Title>
      <Dialog.Description>...</Dialog.Description>
      ...
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
```

Những thứ Radix làm sẵn mà tự viết rất dễ sót:
- **Focus trap:** Tab chỉ đi vòng trong dialog. **Esc** để đóng. Đóng xong, focus **quay về đúng nút đã mở**; đó là lý do mỗi nút Sửa có `Dialog.Trigger` riêng.
- **Portal:** dialog được render ở cuối `<body>`, không bị `overflow: hidden` hay `z-index` của khối cha cắt mất.
- **ARIA:** `role="dialog"`, `aria-modal`, `aria-labelledby` trỏ vào `Title`, `aria-describedby` trỏ vào `Description`. Thiếu `Title` thì Radix cảnh báo trong console.
- **`asChild`:** không bọc thêm `<button>` ngoài nút của mình, mà gắn hành vi vào chính phần tử con.

**AlertDialog khác Dialog thế nào?** Dùng cho câu hỏi bắt buộc phải trả lời ("Xoá địa chỉ này?"): click ra ngoài **không** đóng, focus đặt sẵn vào nút **Huỷ** (lỡ bấm Enter cũng không xoá nhầm). Đây là bản thay thế đúng chuẩn cho `window.confirm`. Bài tập 9 bên dưới dùng nó để thay `window.confirm` ở trang admin.

**RadioGroup ở trang thanh toán:** mỗi `RadioGroup.Item` là một `<button role="radio">` có `data-state="checked" | "unchecked"`. Cả nhóm chỉ là **một** điểm dừng khi bấm Tab, còn phím mũi tên để đổi lựa chọn (đúng như radio gốc của trình duyệt), nhưng cả tấm thẻ địa chỉ style được tuỳ ý:

```tsx
'border-slate-300 data-[state=checked]:border-brand-600 data-[state=checked]:bg-brand-50'
```

**Chọn sẵn địa chỉ mặc định mà không dùng `useEffect`:**

```tsx
const [addressChoice, setAddressChoice] = useState<string | null>(null)   // null = chưa chọn
const selectedChoice = addressChoice ?? (defaultAddress ? String(defaultAddress.id) : NEW_ADDRESS)
```

Giá trị được **tính ra trong lúc render** thay vì "đợi dữ liệu về rồi `setState`". Không bị render thừa một lần, không bị nháy giao diện.

### 9. Database migration tự chạy khi deploy

**Vấn đề trước đây:** bảng được tạo bằng `database/schema.sql` (xoá sạch rồi tạo lại), nên không dùng được trên Neon. Mỗi tính năng có bảng mới phải kèm một file `add-*.sql`, và teammate phải **nhớ** dán file đó vào SQL Editor của Neon **trước** khi merge. Quên là web thật báo `relation "..." does not exist`.

**Bây giờ:** mỗi thay đổi về database là một **file migration** nằm chung PR với code. Merge xong, bước build trên Vercel tự chạy nó lên Neon. Không ai phải làm tay.

#### 9a. Migration là gì

Bạn từ PHP sang thì đã quen rồi: đây chính là `php artisan make:migration` / `php artisan migrate` của Laravel. Flyway (Java, trong tài liệu kiến trúc serverless) cũng cùng ý tưởng.

```
server/src/database/migrations/
  1796860800000-Baseline.ts      ← mọi bảng có trước khi chuyển sang migration
  index.ts                       ← danh sách migration, theo thứ tự
```

- Tên file bắt đầu bằng **timestamp** (mili giây), nên luôn có thứ tự rõ ràng.
- Database có bảng `"Migrations"` ghi lại file nào đã chạy:
  ```sql
  SELECT * FROM "Migrations";   -- 1 | 1796860800000 | Baseline1796860800000
  ```
- `npm run db:migrate` so danh sách file với bảng này và **chỉ chạy những file chưa có**. Chạy 10 lần cũng chỉ áp dụng mỗi file một lần.

Một migration mới trông như sau (ví dụ thêm danh sách yêu thích):

```ts
export class AddWishlist1797000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "Wishlists" (
        "userId"    UUID NOT NULL REFERENCES "Users"(id) ON DELETE CASCADE,
        "productId" INT  NOT NULL REFERENCES "Products"(id) ON DELETE CASCADE,
        CONSTRAINT "PK_Wishlists" PRIMARY KEY ("userId", "productId")
      )`);
  }

  // The undo of up(). Our npm scripts only go forward; down() is for reverting by hand
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "Wishlists"`);
  }
}
```

**Quy tắc vàng: không bao giờ sửa một migration đã merge.** Neon đã ghi là "đã chạy" nên sẽ không chạy lại bản sửa. Muốn đổi tiếp thì tạo file mới (`ALTER TABLE ...`).

#### 9b. Baseline: đưa database đang chạy vào hệ thống migration

Neon đã có đủ bảng (tạo tay từ `schema.sql`). Nếu migration đầu tiên là `CREATE TABLE "Users" (...)` thì trên Neon sẽ lỗi "relation already exists". Vì vậy baseline viết **`CREATE TABLE IF NOT EXISTS`** và **`CREATE INDEX IF NOT EXISTS`**:

| Database | Baseline làm gì |
|---|---|
| Neon (đã có bảng) | Không tạo gì, không đổi dữ liệu, chỉ ghi `Baseline...` vào `"Migrations"` |
| Máy mới, `db:reset` | Tạo đủ 11 bảng |

Để chắc baseline giống hệt `schema.sql` cũ, ta so sánh `pg_dump --schema-only` của hai database: một tạo bằng `schema.sql`, một tạo bằng migration. Hai bản giống nhau từng dòng.

`down()` của baseline cố tình **báo lỗi**: lùi baseline nghĩa là xoá mọi bảng và mọi dữ liệu. Muốn làm lại từ đầu ở local thì dùng `npm run db:reset`.

#### 9c. Migration chạy ở đâu

| Môi trường | Cách chạy |
|---|---|
| Local (`npm run dev`) | `npm run db:migrate` sau mỗi lần `git pull` |
| Docker (`npm run app:up`) | `Dockerfile` chạy `node dist/database/migrate.js && exec node dist/main.js`: migrate xong mới start API |
| Vercel | `server/vercel.json`: `"buildCommand": "npm run build && npm run migrate:vercel"` |

Trên Vercel có một cái bẫy: **mỗi PR cũng được build** thành bản preview, và bản preview thường dùng chung `DATABASE_URL` với production. Nếu preview cũng chạy migration thì Neon bị đổi **ngay khi mở PR**, trước khi được review. Vì vậy [`migrate-decision.ts`](../server/src/database/migrate-decision.ts) chỉ cho chạy khi `VERCEL_ENV === 'production'`. Thiếu biến này thì **bỏ qua** (không đoán): bỏ qua thì vô hại, đoán sai thì làm hỏng production. Hàm này tách riêng, không đụng database, nên viết unit test được cho cả 4 trường hợp.

Migration lỗi thì `migrate.js` thoát với mã 1, nên **build lỗi**, và Vercel **giữ nguyên bản đang chạy**. Code mới không bao giờ lên production khi thiếu bảng nó cần.

#### 9d. Transaction: thứ PostgreSQL làm được mà MySQL không làm được

```ts
migrationsTransactionMode: 'each',   // data-source.ts
```

Mỗi migration chạy trong **một transaction riêng**. PostgreSQL rollback được cả `CREATE TABLE` / `ALTER TABLE` (gọi là *transactional DDL*). Một migration lỗi ở câu thứ 3 thì câu 1 và 2 cũng được huỷ, database quay về đúng như trước, và lần sau chạy lại từ đầu file đó.

MySQL (quen thuộc bên PHP) thì **tự commit sau mỗi câu DDL**: migration lỗi giữa chừng để lại database "nửa nọ nửa kia", phải dọn tay.

#### 9e. Vì sao không dùng `synchronize: true` hay `migration:generate`

- `synchronize: true`: TypeORM tự sửa bảng cho khớp entity mỗi lần start. Đổi tên một cột là nó **xoá cột cũ, tạo cột mới**, mất dữ liệu. Không bao giờ dùng cho production.
- `migration:generate`: TypeORM so entity với database rồi tự sinh SQL. Tiện, nhưng dự án này viết SQL tay có tên constraint rõ ràng (`PK_Users`, `CK_Orders_status`, partial index...), mà bản tự sinh không giữ được. Nên ta dùng `migration:create` (file rỗng) rồi tự viết SQL.

### 10. Tự viết DatePicker: date-fns + Radix Popover + React Hook Form `Controller`

Form banner trước đây dùng `<input type="datetime-local">`: mỗi trình duyệt vẽ một kiểu, không đổi được ngôn ngữ theo trang, khó style. Ta tự viết lịch tháng để học 3 thứ cùng lúc.

| File | Vai trò |
|---|---|
| [`lib/calendar.ts`](../web/src/lib/calendar.ts) | Logic thuần (không React): dựng lưới tháng, phím bấm, so sánh ngày. Có test |
| [`components/ui/DatePicker.tsx`](../web/src/components/ui/DatePicker.tsx) | Lịch trong Radix Popover |
| [`components/ui/DateTimeField.tsx`](../web/src/components/ui/DateTimeField.tsx) | Ngày + ô giờ + nút xoá, thành **một** giá trị `Date \| null` |
| [`lib/schemas/banner.ts`](../web/src/lib/schemas/banner.ts) | Zod schema của form banner, có `.refine` cho 2 ngày |
| [`admin/AdminBannerFormPage.tsx`](../web/src/admin/AdminBannerFormPage.tsx) | Form viết lại bằng React Hook Form |
| [`admin/banner-schedule.ts`](../web/src/admin/banner-schedule.ts) | "Bắt đầu sau 2 ngày" bằng `formatDistance` |

#### 10a. date-fns: dựng lưới tháng

Một tháng hiện thành **6 hàng × 7 ngày**, hàng nào cũng bắt đầu bằng thứ Hai:

```ts
const first = startOfWeek(startOfMonth(month), { weekStartsOn: 1 }) // thứ Hai đầu tiên trên lịch
const days = eachDayOfInterval({ start: first, end: addDays(first, 6 * 7 - 1) }) // 42 ngày
```

- `startOfMonth(21/12)` → 1/12; `startOfWeek(1/12, { weekStartsOn: 1 })` → thứ Hai 30/11. Ngày của tháng trước/sau được tô mờ (`isSameMonth`).
- Luôn 6 hàng, kể cả tháng chỉ cần 4 hàng (tháng 2/2027 bắt đầu đúng thứ Hai, 28 ngày): lịch không nhảy chiều cao khi đổi tháng.
- Mọi hàm date-fns **trả về `Date` mới**, không sửa `Date` cũ (khác `date.setDate()` của JavaScript). Nhờ vậy dùng thẳng làm state của React được.
- Tên tháng, tên thứ theo ngôn ngữ: `format(day, 'PPPP', { locale: vi })` → "Thứ Hai, ngày 21 tháng 12 năm 2026"; với `enUS` → "Monday, December 21st, 2026". Đổi ngôn ngữ trang là lịch đổi theo.

Logic này nằm trong file `.ts` thuần, nên test được mà không cần trình duyệt ([`calendar.test.ts`](../web/src/lib/calendar.test.ts)): tháng 2/2027, tháng bắt đầu vào Chủ nhật, tháng trải 6 tuần, phím bấm qua năm mới.

#### 10b. Bàn phím: "roving tabindex"

Lưới có 42 nút. Nếu nút nào cũng `tabIndex=0` thì người dùng phải bấm Tab 42 lần. Cách chuẩn (WAI-ARIA): **chỉ một nút có `tabIndex=0`** (ngày đang focus), còn lại `-1`. Tab vào lưới là vào đúng ngày đó, rồi phím mũi tên di chuyển:

```ts
function handleKeyDown(event) {
  const next = dayAfterKey(focusedDay, event.key, event.shiftKey) // ←→ ±1 ngày, ↑↓ ±1 tuần, PageUp/Down ±1 tháng
  if (!next) return               // Enter / Space: để nút tự xử lý click
  event.preventDefault()          // mũi tên không cuộn trang
  moveFocus.current = true        // sau khi render: focus vào nút của `next`
  setFocusedDay(next)             // sang tháng khác thì lịch tự đổi tháng
}
```

- Ngày trước `minDate` dùng `aria-disabled` chứ **không** dùng `disabled`: nút `disabled` không nhận focus được, phím mũi tên sẽ "rơi" mất.
- `aria-label` của mỗi ô là ngày đầy đủ, `aria-current="date"` cho hôm nay, `aria-selected` cho ngày đã chọn, `aria-live` trên tên tháng để trình đọc màn hình báo khi đổi tháng.

#### 10c. Radix Popover

Giống Dialog ở bài 8 (Trigger, Portal, Content), nhưng là khung nổi cạnh nút, không che cả trang. Radix lo: click ra ngoài để đóng, Esc để đóng, đóng xong focus quay về nút.

Một chỗ phải can thiệp: mở ra thì Radix focus phần tử **đầu tiên** (nút "tháng trước"). Ta muốn focus vào ngày đang chọn:

```tsx
<Popover.Content onOpenAutoFocus={(event) => { event.preventDefault(); focusCurrentDay() }}>
```

#### 10d. React Hook Form: `Controller` cho component không phải input

`register()` hoạt động nhờ `ref` + `event.target.value` của input thật. `DateTimeField` không có hai thứ đó: nó nhận `value: Date | null` và gọi `onChange(date)`. `Controller` làm cầu nối:

```tsx
<Controller control={control} name="startsAt"
  rules={{ deps: ['endsAt'] }}   // đổi ngày bắt đầu thì kiểm tra lại cả ngày kết thúc
  render={({ field, fieldState }) => (
    <DateTimeField value={field.value} onChange={field.onChange} invalid={fieldState.invalid} />
  )} />
```

Những API khác của RHF trong form này:

| API | Dùng ở đâu |
|---|---|
| `register('sortOrder', { valueAsNumber: true })` | Ô số trả về `number` thay vì chuỗi `"3"` |
| `setValue('imageUrl', url, { shouldValidate: true })` | Upload ảnh xong thì điền URL bằng code, và xoá luôn lỗi "chưa có ảnh" |
| `useWatch({ control, name: [...] })` | Phần xem trước. Đặt trong component con `BannerPreview` nên gõ phím chỉ render lại phần xem trước, không render lại cả form như `watch()` |

#### 10e. Zod 4: luật cho hai field cùng lúc

```ts
z.object({ ..., startsAt: z.date().nullable(), endsAt: z.date().nullable() })
  .refine((b) => !b.startsAt || !b.endsAt || b.endsAt > b.startsAt, {
    path: ['endsAt'],   // lỗi hiện dưới ô kết thúc
    error: tk('Ngày kết thúc phải sau ngày bắt đầu'),
    when: ({ value }) => /* cả 2 ngày đều hợp lệ */,
  })
```

Hai điểm Zod 4 dễ vấp (có test cho cả hai trong [`banner.test.ts`](../web/src/lib/schemas/banner.test.ts)):

- **`refine` trên object mặc định bị bỏ qua khi có field khác sai _kiểu_.** Zod 4 chia lỗi làm hai loại: lỗi "sai kiểu" (`invalid_type`, ví dụ ô Thứ tự để trống cho ra `NaN` chứ không phải số) **chặn** các `refine` phía sau; lỗi "sai giá trị" (`too_small`, ví dụ tiêu đề rỗng) thì **không** chặn. Không có `when`, xoá trống ô Thứ tự là lỗi ngày biến mất, sửa ô Thứ tự xong mới hiện ra. Option `when` cho nó chạy ngay khi chính 2 ngày hợp lệ.
- **Zod 4 chạy tiếp các check sau khi một check đã sai.** `imageUrl` rỗng bị báo cả `min(1)` lẫn `regex`. `abort: true` trên `min(1)` dừng ngay ở lỗi đầu tiên, rõ ràng hơn.

Server vẫn kiểm tra lại (`BannersService.checkDates`), kể cả khi `PATCH` chỉ gửi **một** ngày: ngày đó được so với ngày còn lại **đã lưu** trong database (có e2e test). Nguyên tắc: kiểm tra ở web để người dùng thấy lỗi ngay, kiểm tra ở server vì không được tin web.

#### 10f. "Bắt đầu sau 2 ngày" với `formatDistance`

```ts
formatDistance(new Date(banner.startsAt), now, { locale: vi })   // "2 ngày" / "2 days"
t('Bắt đầu sau {{time}}', { time })                               // "Bắt đầu sau 2 ngày" / "Starts in 2 days"
```

`formatDistanceToNow(date)` chính là `formatDistance(date, Date.now())`. Ta truyền `now` làm tham số để test "đóng băng" được thời gian; nếu không, test chạy hôm nay đúng, mai lại sai.

### Bài tập (tuỳ chọn)

1. Thêm câu trả lời cho câu hỏi "giờ mở cửa" / "opening hours" vào chatbot. Viết test trong `chat.service.spec.ts` trước, chạy cho đỏ, rồi sửa `FAQ_WORDS` và `TEXTS` cho xanh.
2. Thêm một chữ mới lên giao diện (ví dụ dòng "Hàng chính hãng" trên thẻ sản phẩm). Chạy `npm run i18n:check` để thấy nó báo thiếu, rồi thêm bản tiếng Anh vào `en/shop.json`.
3. Vào Admin > Banner, tạo banner "Flash sale cuối tuần" với ngày kết thúc là 5 phút sau. Đợi 5 phút, tải lại trang chủ: banner phải tự biến mất. Đọc lại `findActive()` để hiểu vì sao.
4. Gọi `PATCH /api/v1/admin/banners/<id>` với `startsAt` sau `endsAt` bằng Swagger (`/api/docs`). Lỗi 400 đến từ service hay từ `CHECK` trong database? Thử thêm header `Accept-Language: en`.
5. Trang "Đặt hàng thành công" hiện chưa có toast. Thử thêm `toast.success` khi đặt hàng xong, rồi tự hỏi: trang đó đã báo thành công rõ ràng chưa? Khi nào **không nên** thêm toast? (Gợi ý: một thông báo nói hai lần là thừa.)
6. Thay `toast.success` khi lưu Cài đặt bằng `toast.promise(update.mutateAsync(...), { loading, success, error })`. So sánh với cách hiện tại: lỗi nên hiện ở toast hay ở `FormErrors`?
7. Sổ địa chỉ: mở dialog Thêm địa chỉ, bấm Lưu khi để trống. Bấm Tab qua các ô: lỗi có được đọc lên không (bật Narrator: Ctrl + Win + Enter)? Rồi gõ thêm vào một ô đang lỗi: lỗi biến mất ngay hay phải bấm Lưu lại? Vì sao (xem `mode` và `reValidateMode` của `useForm`)?
8. Thêm vào `addressSchema` quy tắc "địa chỉ phải có ít nhất một dấu phẩy" bằng `.refine()`. Viết test trong `address.test.ts` trước cho đỏ, rồi sửa cho xanh. Server có cần sửa theo không?
9. Thay `window.confirm` ở `AdminBannerListPage` bằng Radix AlertDialog, dựa theo `DeleteAddressButton` trong `AddressBook.tsx`.
10. Migration: thêm cột `"note" VARCHAR(200) NULL` vào bảng `"Addresses"` (ví dụ "Giao giờ hành chính"). Tạo file bằng `migration:create`, quên thêm vào `index.ts` rồi chạy `npm --prefix server test`: test nào đỏ? Thêm vào cho xanh, chạy `npm run db:migrate` hai lần và đọc output lần thứ hai. Xem `SELECT * FROM "Migrations"`.
11. Cố tình viết sai một câu SQL trong migration ở bài 10 (ví dụ `ALTER TABLE "Addresss"`), chạy `npm run db:migrate`. Sau khi lỗi, cột có bị thêm dở dang không? Bảng `"Migrations"` có dòng mới không? Vì sao (mục 9d)?
12. DatePicker: rút gọn lưới cho vừa đủ số tuần (4–6 hàng) bằng `endOfWeek(endOfMonth(month))` thay vì luôn 42 ngày. Sửa test trong `calendar.test.ts` trước. Mở lịch và đổi qua lại giữa tháng 2/2027 và tháng 3/2027: thấy khó chịu chỗ nào? Vì sao ta chọn 6 hàng cố định?
13. Thêm `maxDate` cho DatePicker (ví dụ không cho chọn quá 1 năm sau). Nhớ khoá cả nút "tháng sau" như cách `minDate` khoá nút "tháng trước".
14. Bỏ `when` trong `bannerSchema`, chạy `npm --prefix web test`: test nào đỏ? Mở form banner, xoá trống ô Thứ tự và chọn ngày kết thúc trước ngày bắt đầu, bấm Lưu. Rồi thử lại với tiêu đề trống (ô Thứ tự giữ nguyên). Vì sao hai trường hợp khác nhau (mục 10e)?
