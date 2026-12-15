# 02. Lý thuyết Frontend

Mỗi công nghệ được trình bày theo cùng một khung:
- **Là gì**
- **Dự án dùng để làm gì**
- **Khái niệm cốt lõi**
- **Code mẫu**
- **Bẫy hay gặp**
- **Đã biết gì từ TechStore**

Thứ tự đọc đi từ nền tảng tới chuyên biệt. Code comment viết bằng tiếng Anh, giống quy ước của dự án.

Mục lục:
1. [React 19 + Vite + TypeScript](#1-react-19--vite--typescript)
2. [pnpm workspaces + Turborepo](#2-pnpm-workspaces--turborepo)
3. [TanStack Router](#3-tanstack-router)
4. [TanStack Query](#4-tanstack-query)
5. [openapi-fetch](#5-openapi-fetch)
6. [oidc-client-ts](#6-oidc-client-ts)
7. [Tailwind CSS 4](#7-tailwind-css-4)
8. [Radix UI](#8-radix-ui)
9. [React Hook Form + Zod 4](#9-react-hook-form--zod-4)
10. [AG Grid](#10-ag-grid)
11. [Uppy](#11-uppy)
12. [date-fns](#12-date-fns)
13. [sonner + lucide-react](#13-sonner--lucide-react)
14. [Vitest](#14-vitest)
15. [Playwright](#15-playwright)
16. [Storybook](#16-storybook)

---

## 1. React 19 + Vite + TypeScript

**Đã biết từ TechStore:** `web/` đang dùng React 19, Vite 8 và TypeScript. Phần này chỉ ôn lại điểm mới của React 19.

| Tính năng React 19 | Dùng khi nào |
|---|---|
| **Actions**: `<form action={fn}>` | Form submit gọi hàm async; React tự quản trạng thái đang chạy |
| `useActionState(fn, initial)` | Lấy kết quả và trạng thái `isPending` của action |
| `useOptimistic` | Cập nhật UI trước khi server trả lời (bấm like là thấy ngay) |
| `use(promise)` / `use(context)` | Đọc promise hoặc context, kể cả trong `if` |
| `ref` là prop thường | Không cần `forwardRef` nữa |
| `<title>`, `<meta>` trong component | React tự đưa lên `<head>` |

> Trong stack này, form chủ yếu dùng **React Hook Form**, gọi API chủ yếu dùng **TanStack Query**. Vì vậy Actions và `useActionState` sẽ ít gặp, chỉ cần biết để đọc hiểu code.

**Vite cần nhớ:**
- Biến môi trường phải bắt đầu bằng `VITE_` và đọc bằng `import.meta.env.VITE_API_URL`. Giá trị bị **nhúng vào file build**, ai cũng xem được, nên **không** để secret ở đây.
- `vite build` sinh thư mục `dist/` chỉ gồm HTML/JS/CSS. Thư mục này được đẩy lên **S3 frontend**.
- Mỗi môi trường (Dev, Prod) thường build riêng với `.env.development` / `.env.production`.

---

## 2. pnpm workspaces + Turborepo

**Là gì:**
- **pnpm**: trình quản lý package giống npm, nhanh hơn và tiết kiệm ổ đĩa (mọi project dùng chung một kho file, liên kết bằng link).
- **pnpm workspaces**: cho phép một repo chứa nhiều package, và các package `import` lẫn nhau.
- **Turborepo**: chạy task (build, test, lint) cho nhiều package **theo đúng thứ tự** và **có cache**. Code không đổi thì lần sau không chạy lại.

**Dự án dùng để:** quản lý 3 SPA + 1 API + các package dùng chung trong 1 repo.

### Khái niệm cốt lõi

```yaml
# pnpm-workspace.yaml: which folders are packages
packages:
  - 'apps/*'
  - 'packages/*'
```

```jsonc
// apps/customer/package.json
{
  "name": "@myapp/web",
  "dependencies": {
    "@myapp/ui": "workspace:*",        // link to the local package, not npm
    "@myapp/api-client": "workspace:*"
  }
}
```

```jsonc
// turbo.json (Turborepo 2.x uses "tasks"; 1.x used "pipeline")
{
  "$schema": "https://turborepo.com/schema.json",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],      // build my dependencies first (^ = upstream packages)
      "outputs": ["dist/**"]        // what to cache
    },
    "test": { "dependsOn": ["^build"] },
    "lint": {},
    "dev": { "cache": false, "persistent": true }  // long-running, never cached
  }
}
```

### Lệnh hay dùng

| Việc | Lệnh |
|---|---|
| Cài tất cả | `pnpm install` |
| Chạy dev 1 app | `pnpm --filter @myapp/web dev` |
| Thêm thư viện vào 1 package | `pnpm --filter @myapp/api add zod` |
| Thêm dev tool ở root | `pnpm add -D -w turbo` |
| Build tất cả | `pnpm turbo run build` |
| Chỉ build app customer và những gì nó phụ thuộc | `pnpm turbo run build --filter=@myapp/web...` |
| Chỉ chạy cho package đã đổi (hay dùng trong CI) | `pnpm turbo run test --affected` |

### Bẫy hay gặp
- **Đừng dùng `npm install`** trong repo pnpm. Nó tạo `package-lock.json` và làm loạn `node_modules`.
- pnpm **nghiêm khắc** hơn npm: package nào `import` thư viện nào thì phải khai báo thư viện đó trong `package.json` của chính nó. Thiếu là lỗi, kể cả khi package khác đã cài thư viện đó.
- Thấy Turbo báo `cache hit` mà kết quả lạ thì kiểm `outputs` và biến môi trường (`env` trong turbo.json). Biến env không khai báo thì Turbo không biết nó ảnh hưởng tới cache.

**So với TechStore:** TechStore dùng npm, `web/` và `server/` tách riêng, gốc repo chỉ có vài script. Monorepo gom tất cả lại thành một workspace.

---

## 3. TanStack Router

**Là gì:** thư viện routing cho React, thay cho react-router. Điểm mạnh là **type-safe 100%**: link sai đường dẫn, thiếu params hay search params sai kiểu đều bị TypeScript báo lỗi.

**Dự án dùng để:** điều hướng trong 3 SPA, kiểm query string (filter, trang hiện tại...) bằng Zod, và tải dữ liệu trước khi vào trang (loader).

### Khái niệm cốt lõi

| Khái niệm | Giải thích |
|---|---|
| **File-based routing** | Tên file là đường dẫn: `routes/orders/$orderId.tsx` → `/orders/42`. Plugin Vite tự sinh `routeTree.gen.ts` (không sửa tay file này) |
| `$param` | Tham số đường dẫn |
| `__root.tsx` | Layout gốc (header, sidebar) |
| `_layout` (tiền tố `_`) | Route chỉ để bọc layout, không thêm đoạn vào URL |
| **Search params có kiểu** | `?page=2&status=pending` được parse và validate như state |
| **loader** | Hàm chạy **trước** khi render trang, thường gọi `queryClient.ensureQueryData` |
| **beforeLoad** | Chạy trước loader, dùng để chặn trang khi chưa đăng nhập |
| **Router context** | Truyền `queryClient`, `auth` cho mọi route |

### Code mẫu

```tsx
// src/routes/__root.tsx
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
import type { QueryClient } from '@tanstack/react-query'

type RouterContext = { queryClient: QueryClient; auth: AuthState }

export const Route = createRootRouteWithContext<RouterContext>()({
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
})
```

```tsx
// src/routes/_authed.tsx — guard: every route under _authed requires login
import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_authed')({
  beforeLoad: ({ context, location }) => {
    if (!context.auth.user) {
      throw redirect({ to: '/login', search: { redirect: location.href } })
    }
  },
})
```

```tsx
// src/routes/_authed/orders/index.tsx → URL: /orders?page=1&status=pending
import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

const searchSchema = z.object({
  page: z.number().int().min(1).default(1),
  status: z.enum(['all', 'pending', 'confirmed']).default('all'),
})

export const Route = createFileRoute('/_authed/orders/')({
  validateSearch: searchSchema,                   // invalid query string -> fallback to defaults
  loaderDeps: ({ search }) => search,             // reload when search changes
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(ordersQuery(deps)),
  component: OrdersPage,
})

function OrdersPage() {
  const search = Route.useSearch()                // typed: { page: number; status: ... }
  const navigate = Route.useNavigate()
  return (
    <button onClick={() => navigate({ search: (prev) => ({ ...prev, page: prev.page + 1 }) })}>
      Next page
    </button>
  )
}
```

```tsx
// Typed link: wrong path or missing params = compile error
<Link to="/orders/$orderId" params={{ orderId: String(order.id) }}>
  {order.code}
</Link>
```

### Bẫy hay gặp
- **Quên chạy dev server** nên `routeTree.gen.ts` chưa được sinh lại, và TS báo lỗi route không tồn tại.
- Đặt state vào **search params** thay cho `useState` khi state đó cần giữ lại lúc F5 hoặc lúc chia sẻ link (filter, phân trang, tab đang mở).
- Trong loader nên dùng `ensureQueryData` để dùng chung cache với `useQuery`. Đừng `fetch` riêng.

**So với TechStore:** react-router 7 có `useParams()` trả về `string | undefined`, phải tự kiểm. TanStack Router trả về đúng kiểu và có validate sẵn.

---

## 4. TanStack Query

**Đã biết từ TechStore:** `@tanstack/react-query` v5 đã có trong `web/`. Dưới đây là những phần dự án lớn hay dùng.

| Khái niệm | Ý nghĩa |
|---|---|
| `queryKey` | "Địa chỉ" của dữ liệu trong cache, ví dụ `['orders', { page, status }]` |
| `staleTime` | Bao lâu thì coi dữ liệu là cũ (mặc định 0, tức luôn coi là cũ) |
| `gcTime` | Bao lâu thì xoá khỏi cache khi không còn component nào dùng (v4 gọi là `cacheTime`) |
| `queryOptions()` | Gom key + fn vào một chỗ, dùng chung cho `useQuery`, loader và `prefetch` |
| `invalidateQueries` | Đánh dấu dữ liệu đã cũ để tải lại, thường gọi sau mutation |
| `isPending` / `isFetching` | Lần đầu chưa có dữ liệu / đang tải lại ngầm |

```ts
// src/queries/orders.ts — one place for keys + fetchers
import { queryOptions } from '@tanstack/react-query'
import { api, unwrap } from '@myapp/api-client'

export const ordersQuery = (params: { page: number; status: string }) =>
  queryOptions({
    queryKey: ['orders', params],
    queryFn: () => unwrap(api.GET('/supplier/orders', { params: { query: params } })),
    staleTime: 30_000,
  })
```

```tsx
// Mutation + refresh the list afterwards
const queryClient = useQueryClient()
const confirm = useMutation({
  mutationFn: (id: number) =>
    unwrap(api.POST('/supplier/orders/{id}/confirm', { params: { path: { id } } })),
  onSuccess: () => {
    toast.success('Order confirmed')
    return queryClient.invalidateQueries({ queryKey: ['orders'] }) // prefix match: all order lists
  },
  onError: (err) => toast.error(err.message),
})
```

**Bẫy:** `queryKey` phải chứa **mọi biến** mà `queryFn` dùng. Thiếu biến thì đổi filter mà dữ liệu không đổi.

---

## 5. openapi-fetch

**Là gì:** một lớp bọc rất mỏng (khoảng 6 kB) quanh `fetch`. Nó dùng **kiểu TypeScript sinh từ file OpenAPI** của backend. Gõ đường dẫn, params hay body sai là bị báo lỗi lúc compile.

**Dự án dùng để:** mọi lời gọi API từ FE. Không còn tự viết `fetch` hay tự khai báo interface.

### Quy trình

```
Backend (Hono) ──► openapi.json ──[openapi-typescript]──► schema.d.ts (type `paths`)
                                                              │
                                     createClient<paths>() ◄──┘  → api.GET / api.POST ...
```

```bash
# Generate types (usually a script in packages/api-client)
pnpm openapi-typescript ../../apps/api/openapi.json -o src/schema.d.ts
```

```ts
// packages/api-client/src/index.ts
import createClient, { type Middleware } from 'openapi-fetch'
import type { paths } from './schema'
import { userManager } from './auth'

const auth: Middleware = {
  async onRequest({ request }) {
    const user = await userManager.getUser()
    if (user) request.headers.set('Authorization', `Bearer ${user.access_token}`)
    return request
  },
}

export const api = createClient<paths>({ baseUrl: import.meta.env.VITE_API_URL })
api.use(auth)

// openapi-fetch does NOT throw on 4xx/5xx — it returns { data, error }.
// TanStack Query needs a thrown error to enter the error state, so unwrap it.
export async function unwrap<T>(p: Promise<{ data?: T; error?: unknown; response: Response }>) {
  const { data, error, response } = await p
  if (error !== undefined) throw new ApiError(response.status, error)
  return data as T
}
```

```ts
// Usage: everything is typed from the OpenAPI spec
const { data, error } = await api.GET('/supplier/orders/{id}', {
  params: { path: { id: 42 }, query: { include: 'items' } },
})
// data: the 200 response type, error: the 4xx/5xx response type
```

### Bẫy hay gặp
- **Không throw khi gặp lỗi HTTP**. Đây là khác biệt lớn nhất so với axios, nên phải `unwrap` như trên.
- Path dùng `{id}` (cú pháp OpenAPI), **không phải** `:id`.
- Backend đổi API mà FE chưa chạy lại codegen thì kiểu bị lệch. Turbo nên có task `codegen` chạy trước `build`.

---

## 6. oidc-client-ts

**Là gì:** thư viện chạy ở trình duyệt, làm phần **client** của OpenID Connect: chuyển sang trang đăng nhập, nhận code, đổi code lấy token, lưu token, tự làm mới token.

**Dự án dùng để:** đăng nhập qua **Cognito**, kể cả nhân viên dùng SSO bằng tài khoản công ty (ví dụ Microsoft Entra ID).

### Khái niệm OIDC cần nắm

| Thuật ngữ | Giải thích dễ hiểu |
|---|---|
| **OAuth 2.0** | Chuẩn để "uỷ quyền": app được phép thay người dùng gọi API |
| **OIDC** | OAuth 2.0 cộng thêm phần "người này là ai" (ID token) |
| **Authority / Issuer** | Máy chủ đăng nhập, ở đây là Cognito user pool |
| **Client ID** | Mã của app (mỗi SPA có thể có 1 app client riêng) |
| **Authorization Code + PKCE** | Luồng an toàn cho SPA: nhận `code`, rồi đổi lấy token bằng một bí mật tạm (PKCE). SPA **không giữ client secret** |
| **ID token** | JWT mô tả người dùng (email, tên, group). Dùng cho FE hiển thị |
| **Access token** | JWT để gọi API (`Authorization: Bearer ...`) |
| **Refresh token** | Dùng để xin token mới khi access token hết hạn (thường 1 giờ) |

```ts
// src/auth.ts
import { UserManager } from 'oidc-client-ts'

export const userManager = new UserManager({
  authority: `https://cognito-idp.ap-southeast-1.amazonaws.com/${import.meta.env.VITE_USER_POOL_ID}`,
  client_id: import.meta.env.VITE_COGNITO_CLIENT_ID,
  redirect_uri: `${window.location.origin}/auth/callback`,
  post_logout_redirect_uri: window.location.origin,
  response_type: 'code',                   // Authorization Code + PKCE
  scope: 'openid email profile',
  automaticSilentRenew: true,              // refresh token before it expires
})

// Login button
await userManager.signinRedirect({ state: { returnTo: location.pathname } })

// /auth/callback route
const user = await userManager.signinRedirectCallback()
navigate({ to: (user.state as { returnTo?: string })?.returnTo ?? '/' })

// Listen to changes (e.g. token renewed, user signed out in another tab)
userManager.events.addUserLoaded((u) => setUser(u))
userManager.events.addUserSignedOut(() => setUser(null))
```

### Bẫy hay gặp
- **Đăng xuất với Cognito:** Cognito dùng endpoint `/logout` riêng (cần `client_id` và `logout_uri`), không hoàn toàn theo chuẩn OIDC. Thường phải cấu hình thêm `metadata`/`metadataSeed` hoặc tự redirect. Xem code mẫu của team.
- **Token nào gửi lên API?** Cognito authorizer của API Gateway REST kiểm **ID token** khi method không cấu hình OAuth scope, và kiểm **access token** khi có scope. Hỏi team để gửi đúng loại.
- Có thể team dùng thêm **react-oidc-context** (bọc oidc-client-ts thành hook `useAuth()`).

**So với TechStore:** TechStore tự làm trang login, tự lưu JWT. Với Cognito, **FE không bao giờ thấy mật khẩu**, chỉ nhận token từ Cognito.

---

## 7. Tailwind CSS 4

**Đã biết từ TechStore:** `web/` dùng Tailwind 4 với `@tailwindcss/vite`.

Điểm cần nhớ của v4 (khác v3):

```css
/* src/index.css — config lives in CSS, no tailwind.config.js by default */
@import "tailwindcss";

/* Monorepo: also scan the shared UI package for class names */
@source "../../../packages/ui/src";

@theme {
  --color-brand-500: oklch(0.62 0.19 255);  /* -> bg-brand-500, text-brand-500 */
  --font-sans: "Inter", system-ui, sans-serif;
}
```

- **`@theme`** thay cho `theme.extend` trong file JS. Biến khai báo ở đây vừa sinh class, vừa dùng được như biến CSS.
- **Monorepo:** Tailwind 4 tự tìm class trong project, nhưng **bỏ qua `node_modules`** và file bị gitignore. Class nằm trong `packages/ui` có thể không được quét, nên phải thêm `@source`. Đây là lỗi hay gặp: "class có trong code mà không có style".
- Style theo trạng thái Radix: `data-[state=open]:bg-gray-100` (xem phần Radix).
- Hay đi kèm `clsx` + `tailwind-merge` (hàm `cn()`) để gộp class mà không bị trùng.

---

## 8. Radix UI

**Là gì:** bộ component **headless**: đã có sẵn hành vi và khả năng truy cập (bàn phím, focus, ARIA, đóng bằng Esc...) nhưng **không có style**. Mình tự style bằng Tailwind.

**Dự án dùng để:** Dialog, Dropdown Menu, Select, Popover, Tabs, Tooltip, Checkbox... trong `packages/ui`. Rất có thể team theo kiểu **shadcn/ui** (copy component Radix đã style sẵn vào repo).

### Khái niệm cốt lõi

| Khái niệm | Ý nghĩa |
|---|---|
| **Compound components** | Một component gồm nhiều mảnh: `Dialog.Root`, `Trigger`, `Content`... |
| **Controlled / uncontrolled** | Tự quản `open` bằng state (`open` + `onOpenChange`) hoặc để Radix tự quản |
| `asChild` | "Đừng render thẻ của Radix, hãy gắn hành vi vào thẻ con của tôi" |
| `Portal` | Render ra cuối `<body>` để không bị `overflow: hidden` cắt mất |
| `data-state` | Radix gắn `data-state="open"` / `"closed"` để style và làm animation |

```tsx
import { Dialog } from 'radix-ui'   // unified package; older code: '@radix-ui/react-dialog'

export function ConfirmOrderDialog({ onConfirm }: { onConfirm: () => void }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <button className="rounded bg-brand-500 px-3 py-1.5 text-white">Confirm</button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/40 data-[state=open]:animate-in" />
        <Dialog.Content className="fixed left-1/2 top-1/2 w-96 -translate-x-1/2 -translate-y-1/2 rounded-lg bg-white p-6">
          <Dialog.Title className="text-lg font-semibold">Confirm this order?</Dialog.Title>
          <Dialog.Description className="text-sm text-gray-600">
            The customer will be notified.
          </Dialog.Description>
          <div className="mt-4 flex justify-end gap-2">
            <Dialog.Close asChild><button>Cancel</button></Dialog.Close>
            <Dialog.Close asChild><button onClick={onConfirm}>Yes, confirm</button></Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
```

### Bẫy hay gặp
- Thiếu `Dialog.Title` thì Radix cảnh báo trong console, vì trình đọc màn hình cần title.
- `asChild` yêu cầu component con **nhận ref và truyền props xuống**. React 19 cho `ref` là prop thường nên dễ hơn trước.
- Radix Select **không phải `<select>`** nên React Hook Form không `register` trực tiếp được. Phải dùng `Controller` (xem phần 9).

**So với TechStore:** TechStore tự viết modal và dropdown. Radix lo phần khó (focus trap, phím Esc, click ra ngoài để đóng, ARIA).

---

## 9. React Hook Form + Zod 4

**Là gì:**
- **React Hook Form (RHF):** quản lý form mà ít re-render (input không bị điều khiển bằng state cho từng ô).
- **Zod:** khai báo "hình dạng" dữ liệu một lần, vừa **kiểm tra lúc chạy**, vừa **suy ra kiểu TypeScript**.
- **`@hookform/resolvers/zod`:** cầu nối để RHF dùng schema Zod.

**Dự án dùng để:** mọi form. Schema Zod có thể **dùng chung FE và BE** (trong `packages/schemas`): cùng một quy tắc validate ở cả hai phía.

### Zod 4 cần biết (khác Zod 3)

```ts
import { z } from 'zod'

export const CreateContactSchema = z.object({
  name: z.string().trim().min(1, { error: 'Name is required' }),  // v4: `error` (v3: `message`)
  email: z.email({ error: 'Invalid email' }),                       // v4: top-level z.email() (v3: z.string().email())
  phone: z.string().regex(/^\+84\d{9}$/, { error: 'Use +84 format' }).optional(),
  quantity: z.number().int().min(1),
  role: z.enum(['customer', 'supplier']),
})
export type CreateContact = z.infer<typeof CreateContactSchema>

// Validate without throwing
const result = CreateContactSchema.safeParse(input)
if (!result.success) console.log(z.prettifyError(result.error))
```

### Form với RHF

```tsx
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

function ContactForm() {
  const { register, handleSubmit, control, formState: { errors, isSubmitting } } =
    useForm<CreateContact>({
      resolver: zodResolver(CreateContactSchema),
      defaultValues: { name: '', email: '', quantity: 1, role: 'customer' },
    })

  const onSubmit = async (values: CreateContact) => {
    await createContact.mutateAsync(values)   // values are already validated + typed
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <input {...register('name')} aria-invalid={!!errors.name} />
      {errors.name && <p role="alert">{errors.name.message}</p>}

      <input type="number" {...register('quantity', { valueAsNumber: true })} />

      {/* Radix Select is not a native input -> use Controller */}
      <Controller
        control={control}
        name="role"
        render={({ field }) => (
          <RoleSelect value={field.value} onValueChange={field.onChange} />
        )}
      />

      <button disabled={isSubmitting}>Save</button>
    </form>
  )
}
```

### Bẫy hay gặp
- `<input type="number">` luôn trả về **string**. Dùng `valueAsNumber: true`, nếu không Zod sẽ báo "expected number".
- Lỗi từ server (ví dụ "email đã tồn tại") thì gắn vào form bằng `setError('email', { message })`.
- Chỉ dùng `watch()` khi thật cần, vì nó làm re-render cả form. Thường `useWatch` cho 1 field là đủ.

---

## 10. AG Grid

**Là gì:** component bảng dữ liệu rất mạnh: sắp xếp, lọc, phân trang, cố định cột, chỉnh sửa trong ô, xuất CSV, ảo hoá hàng nghìn dòng.
- Bản **Community** miễn phí.
- Bản **Enterprise** trả phí: server-side row model, group/pivot, xuất Excel...

**Dự án dùng để:** chủ yếu ở trang quản trị nội bộ (nhân viên xem và lọc nhiều dữ liệu).

### Khái niệm cốt lõi

| Khái niệm | Ý nghĩa |
|---|---|
| `rowData` | Mảng dữ liệu |
| `columnDefs` (`ColDef`) | Cấu hình cột: `field`, `headerName`, `filter`, `sortable`, `valueFormatter`, `cellRenderer` |
| `defaultColDef` | Cấu hình mặc định cho mọi cột |
| **Row model** | *Client-side*: tải hết về rồi lọc ở trình duyệt. *Infinite / Server-side*: lọc và phân trang ở server, dùng cho dữ liệu lớn |
| `gridApi` | Điều khiển bảng bằng code: lấy dòng đã chọn, xuất CSV, đổi filter |
| **Modules** | Từ v33 phải đăng ký module (`AllCommunityModule`) |
| **Theming API** | Từ v33 theme cấu hình bằng JS (`themeQuartz`), không còn import file CSS như trước |

```tsx
import { AgGridReact } from 'ag-grid-react'
import { AllCommunityModule, ModuleRegistry, type ColDef } from 'ag-grid-community'
import { format, parseISO } from 'date-fns'

ModuleRegistry.registerModules([AllCommunityModule])   // once, at app start

type OrderRow = { id: number; code: string; status: string; total: number; createdAt: string }

const columnDefs: ColDef<OrderRow>[] = [
  { field: 'code', headerName: 'Order', filter: true, pinned: 'left' },
  { field: 'status', cellRenderer: (p: { value: string }) => <StatusBadge status={p.value} /> },
  { field: 'total', type: 'rightAligned', valueFormatter: (p) => formatAud(p.value) },
  { field: 'createdAt', headerName: 'Created', valueFormatter: (p) => format(parseISO(p.value), 'dd/MM/yyyy') },
]

export function OrdersGrid({ rows }: { rows: OrderRow[] }) {
  return (
    <div style={{ height: 600 }}>   {/* the grid needs a sized container */}
      <AgGridReact<OrderRow>
        rowData={rows}
        columnDefs={columnDefs}
        defaultColDef={{ sortable: true, resizable: true }}
        pagination
        paginationPageSize={50}
        getRowId={(p) => String(p.data.id)}   // stable ids -> smooth updates after refetch
      />
    </div>
  )
}
```

### Bẫy hay gặp
- **Bảng trống, không thấy gì:** thường do container không có chiều cao.
- `columnDefs` tạo mới ở mỗi lần render thì bảng bị reset. Khai báo ngoài component, hoặc bọc trong `useMemo`.
- Dữ liệu lớn: dùng **filter/sort ở server** (kết hợp search params của TanStack Router + query) thay vì tải hết về.
- Kiểm tra tính năng mình định dùng có thuộc **Enterprise** không trước khi hứa với khách.

---

## 11. Uppy

**Là gì:** thư viện upload file có sẵn giao diện (Dashboard): kéo thả, xem trước, thanh tiến độ, giới hạn loại và dung lượng file, tiếp tục upload khi mất mạng, upload thẳng lên S3.

**Dự án dùng để:** upload tài liệu lên **S3 documents** bằng presigned URL.

```tsx
import Uppy from '@uppy/core'
import AwsS3 from '@uppy/aws-s3'
// The React Dashboard import path differs between Uppy major versions — check the version in package.json

function DocumentUploader({ orderId }: { orderId: number }) {
  const [uppy] = useState(() =>
    new Uppy({
      restrictions: { maxFileSize: 20 * 1024 * 1024, allowedFileTypes: ['.pdf', 'image/*'] },
    }).use(AwsS3, {
      shouldUseMultipart: (file) => (file.size ?? 0) > 100 * 1024 * 1024, // multipart for big files
      async getUploadParameters(file) {
        // 1) ask our API for a presigned PUT URL
        const data = await unwrap(api.POST('/orders/{id}/documents/upload-url', {
          params: { path: { id: orderId } },
          body: { fileName: file.name, contentType: file.type ?? 'application/octet-stream' },
        }))
        // 2) Uppy PUTs the file straight to S3 with this URL
        return { method: 'PUT', url: data.url, headers: { 'Content-Type': file.type ?? '' } }
      },
    }),
  )

  useEffect(() => {
    const onSuccess = (file: unknown) => { /* 3) tell the API the upload finished */ }
    uppy.on('upload-success', onSuccess)
    return () => { uppy.off('upload-success', onSuccess) }
  }, [uppy])

  return <Dashboard uppy={uppy} />
}
```

### Bẫy hay gặp
- **CORS của bucket S3**: phải cho phép `PUT` từ domain của các SPA (ví dụ `app.` / `admin.`), và expose header `ETag` (multipart cần header này).
- Tạo `Uppy` **một lần** (`useState(() => ...)`), đừng tạo mới mỗi lần render.
- Nếu bucket policy chỉ cho truy cập qua VPC endpoint (`aws:SourceVpce`), trình duyệt PUT qua presigned URL sẽ bị **chặn**. Hỏi team về policy của bucket.

**So với TechStore:** TechStore dùng `<input type="file">` + Multer, file đi qua server. Ở đây file đi **thẳng** từ trình duyệt lên S3.

---

## 12. date-fns

**Là gì:** bộ hàm xử lý ngày giờ. Mỗi hàm là một hàm riêng (import cái nào thì bundle chỉ có cái đó), và hàm **không sửa** object `Date` gốc.

```ts
import { format, parseISO, addDays, differenceInCalendarDays, isBefore } from 'date-fns'
import { vi } from 'date-fns/locale'
import { TZDate } from '@date-fns/tz'

const created = parseISO('2027-01-15T02:00:00Z')        // API sends ISO strings in UTC
format(created, 'dd/MM/yyyy HH:mm')                       // shown in the browser's timezone
format(created, 'PPP', { locale: vi })                    // long date in Vietnamese
addDays(created, 7)
differenceInCalendarDays(new Date(), created)

// Show a time in a fixed timezone (e.g. the business's) regardless of the browser's timezone
const local = new TZDate(created, 'Asia/Ho_Chi_Minh')
format(local, 'dd/MM/yyyy HH:mm zzz')
```

### Quy tắc vàng về thời gian
1. **DB và API lưu, truyền UTC** (ISO 8601 có `Z`).
2. **Chỉ đổi sang giờ địa phương lúc hiển thị.**
3. Nhiều nước (Úc, Mỹ, châu Âu) có **giờ mùa hè** (DST) và nhiều múi giờ. Không bao giờ cộng tay "+7 tiếng".
4. Định dạng ngày `dd/MM/yyyy` (Việt Nam, Anh, Úc) khác Mỹ (`MM/dd/yyyy`). Dùng locale thay vì tự ghép chuỗi.

---

## 13. sonner + lucide-react

**Đã làm trong TechStore** (PR #2: `feat/73-lucide-sonner`). Ôn lại:
- **sonner:** `toast.success(...)`, `toast.error(...)`, `toast.promise(promise, { loading, success, error })`, `<Toaster />` đặt một lần ở gốc app.
  - Quy tắc: thông báo **kết quả của hành động** thì dùng toast. **Lỗi gắn với một ô nhập** thì hiện ngay dưới ô đó.
- **lucide-react:** `import { TruckIcon } from 'lucide-react'`. Cấu hình chung bằng `LucideProvider`. Không có icon thương hiệu.

---

## 14. Vitest

**Là gì:** test runner chạy trên Vite, API gần như giống Jest (`describe`, `it`, `expect`, `vi.fn`, `vi.mock`). Nhanh, đọc được config của Vite (alias, plugin).

```ts
// packages/schemas/src/contact.test.ts
import { describe, it, expect } from 'vitest'
import { CreateContactSchema } from './contact'

describe('CreateContactSchema', () => {
  it('rejects an invalid email', () => {
    const r = CreateContactSchema.safeParse({ name: 'A', email: 'nope', quantity: 1, role: 'customer' })
    expect(r.success).toBe(false)
  })
})
```

```tsx
// Component test with Testing Library (environment: jsdom)
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

it('calls onConfirm', async () => {
  const onConfirm = vi.fn()
  render(<ConfirmOrderDialog onConfirm={onConfirm} />)
  await userEvent.click(screen.getByRole('button', { name: 'Confirm' }))
  await userEvent.click(screen.getByRole('button', { name: 'Yes, confirm' }))
  expect(onConfirm).toHaveBeenCalledOnce()
})
```

**Mẹo:**
- Test logic thuần (tính tiền, map dữ liệu, schema) là rẻ và đáng nhất.
- Tìm phần tử bằng `getByRole` thay vì class hay id. Cách này vừa bền, vừa kiểm luôn khả năng truy cập.
- Mock API ở tầng mạng bằng **MSW** (team có thể dùng) thay vì mock từng hàm.

---

## 15. Playwright

**Là gì:** test end-to-end: mở trình duyệt thật (Chromium, Firefox, WebKit), bấm như người dùng thật.

**Đã dùng ở TechStore** để chụp màn hình và kiểm UI.

```ts
// e2e/orders.spec.ts
import { test, expect } from '@playwright/test'

test.use({ storageState: 'e2e/.auth/user.json' }) // reuse a logged-in session

test('supplier confirms an order', async ({ page }) => {
  await page.goto('/orders?status=pending')
  await page.getByRole('row', { name: /ORD-1001/ }).getByRole('button', { name: 'Confirm' }).click()
  await page.getByRole('button', { name: 'Yes, confirm' }).click()
  await expect(page.getByText('Order confirmed')).toBeVisible()
})
```

**Khái niệm cần biết:**
- **Auto-wait:** Playwright tự chờ phần tử xuất hiện, không cần `sleep`.
- **`storageState`:** đăng nhập một lần (qua trang Cognito) trong bước `setup`, lưu cookie và storage lại cho các test sau dùng.
- **Trace viewer** (`npx playwright show-trace`): xem lại từng bước khi test fail trên CI.
- Đăng nhập qua Cognito Hosted UI trong test khá chậm. Hỏi team có user test hoặc cách bỏ qua bước này không.

---

## 16. Storybook

**Là gì:** "xưởng" để phát triển và xem component **tách rời khỏi app**. Mỗi trạng thái của component là một *story*. Dùng làm tài liệu sống cho `packages/ui`, và để test giao diện.

```tsx
// packages/ui/src/StatusBadge.stories.tsx  (CSF3 format)
import type { Meta, StoryObj } from '@storybook/react-vite'
import { StatusBadge } from './StatusBadge'

const meta = {
  component: StatusBadge,
  args: { status: 'pending' },
} satisfies Meta<typeof StatusBadge>
export default meta

type Story = StoryObj<typeof meta>

export const Pending: Story = {}
export const Confirmed: Story = { args: { status: 'confirmed' } }
export const Cancelled: Story = { args: { status: 'cancelled' } }
```

**Khái niệm:**
- `args`: props của story, chỉnh được trên giao diện Storybook (Controls).
- `play` function: kịch bản tương tác (bấm, gõ) chạy ngay trong story, có thể chạy như test (addon Vitest của Storybook).
- **Decorators:** bọc story bằng provider (QueryClient, Router, theme).
- Chạy: `pnpm --filter @myapp/ui storybook`.

**Khi nào viết story:** mỗi component dùng chung trong `packages/ui`, và các component có nhiều trạng thái (loading, empty, error).
