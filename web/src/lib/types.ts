// Shapes of the JSON the API returns (see the entities and services in server/src)

export type Category = {
  id: number
  name: string
  slug: string
  sortOrder: number
  isActive: boolean
}

export type Brand = {
  id: number
  name: string
  slug: string
  logoUrl: string | null
  isActive: boolean
}

// One row of GET /products (ProductListItem in products.service.ts)
export type ProductListItem = {
  id: number
  name: string
  slug: string
  shortDescription: string | null
  thumbnailUrl: string | null
  isFeatured: boolean
  category: { name: string; slug: string }
  brand: { name: string; slug: string }
  fromPrice: number // cheapest price after discount
  listPrice: number // cheapest original price
  inStock: boolean
}

export type ProductListResult = {
  items: ProductListItem[]
  total: number
  page: number
  limit: number
}

export type ProductSort = 'newest' | 'price_asc' | 'price_desc' | 'name_asc'

// Query string accepted by GET /products (ListProductsQueryDto)
export type ProductListParams = {
  category?: string
  brand?: string
  q?: string
  minPrice?: number
  maxPrice?: number
  featured?: boolean
  sort?: ProductSort
  page?: number
  limit?: number
}

export type ProductVariant = {
  id: number
  sku: string
  name: string // e.g. "256GB - Cam vũ trụ"
  color: string | null
  storage: string | null
  price: number
  salePrice: number | null
  stock: number
}

export type ProductImage = {
  id: number
  url: string
  sortOrder: number
}

// GET /auth/me (User entity; passwordHash never leaves the server)
export type User = {
  id: string
  email: string
  fullName: string
  phone: string | null
  role: 'customer' | 'admin'
  isActive: boolean
  createdAt: string
  avatarUrl: string | null // e.g. /uploads/avatars/<uuid>.png, null = show the initial
}

// POST /auth/login and /auth/register
export type AuthResponse = {
  accessToken: string
  user: User
}

// GET /products/:slug
export type ProductDetail = {
  id: number
  name: string
  slug: string
  shortDescription: string | null
  description: string | null
  specs: Record<string, string> | null
  thumbnailUrl: string | null
  category: Category
  brand: Brand
  variants: ProductVariant[]
  images: ProductImage[]
}

// Every paginated list of the API (orders, admin lists): Paginated<T> in server/src/common
export type Paginated<T> = {
  items: T[]
  total: number
  page: number
  limit: number
}

export type OrderStatus = 'pending' | 'confirmed' | 'shipping' | 'completed' | 'cancelled'
export type PaymentMethod = 'cod' | 'bank_transfer'

// One line of an order: name and price copied at the time of purchase
export type OrderItem = {
  id: number
  variantId: number
  productName: string
  variantName: string
  unitPrice: number
  quantity: number
}

export type Order = {
  id: string
  code: string // e.g. TS261111DDWLCN, shown to customers
  status: OrderStatus
  paymentMethod: PaymentMethod
  subtotal: number
  shippingFee: number
  total: number
  shippingName: string
  shippingPhone: string
  shippingAddress: string
  note: string | null
  items: OrderItem[]
  createdAt: string
  updatedAt: string
}

// ---------- Admin ----------

// A variant as the admin sees it: hidden ones (isActive = false) included
export type AdminVariant = ProductVariant & { isActive: boolean }

// GET /admin/products/:id (images only on the detail, not in the list)
export type AdminProduct = {
  id: number
  categoryId: number
  brandId: number
  category: Category
  brand: Brand
  name: string
  slug: string
  shortDescription: string | null
  description: string | null
  specs: Record<string, string> | null
  thumbnailUrl: string | null
  isFeatured: boolean
  isActive: boolean
  createdAt: string
  updatedAt: string
  variants: AdminVariant[]
  images?: ProductImage[]
}

// Body of POST /admin/products/:id/variants and one element of variants[] when creating
export type VariantInput = {
  sku: string
  name: string
  color?: string
  storage?: string
  price: number
  salePrice?: number | null
  stock: number
  isActive?: boolean
}

// Product fields (no variants): body of PATCH /admin/products/:id
export type ProductInput = {
  categoryId: number
  brandId: number
  name: string
  slug: string
  shortDescription?: string
  description?: string
  specs?: Record<string, string>
  isFeatured: boolean
  isActive: boolean
}

// Body of POST /orders: only ids and quantities, the server looks up prices itself
export type CreateOrderInput = {
  items: { variantId: number; quantity: number }[]
  shippingName: string
  shippingPhone: string
  shippingAddress: string
  note?: string
  paymentMethod: PaymentMethod
}

// GET /banners (shop) and /admin/banners. The *En fields are used on the English page;
// when they are empty the Vietnamese text is shown.
export type Banner = {
  id: number
  title: string
  titleEn: string | null
  subtitle: string | null
  subtitleEn: string | null
  buttonText: string | null
  buttonTextEn: string | null
  imageUrl: string
  linkUrl: string | null
  showText: boolean // false: the picture already contains its own text
  sortOrder: number
  isActive: boolean
  startsAt: string | null
  endsAt: string | null
  createdAt: string
  updatedAt: string
}

// Body of POST /admin/banners and PATCH /admin/banners/:id
export type BannerInput = Omit<Banner, 'id' | 'createdAt' | 'updatedAt'>

// POST /chat
export type ChatReply = {
  reply: string
  products?: ProductListItem[]
  // url "/..." = a page of the shop, "https://..." = another site (Messenger, Zalo)
  links?: { label: string; url: string }[]
  suggestions?: string[]
  // Who answered: Claude ('ai') or the built-in rules ('rules')
  source?: 'ai' | 'rules'
}

// One earlier message sent back with a new one, so the bot understands follow-ups
export type ChatTurn = {
  role: 'user' | 'assistant'
  text: string
  products?: string[] // slugs of the product cards shown with a bot answer
}

// GET /api/v1/settings. An empty string = not set (the button is hidden)
export type ShopSettings = {
  facebookUrl: string
  messengerUrl: string
  zaloUrl: string
}

// One saved address of GET /addresses (address.entity.ts)
export type Address = {
  id: number
  recipientName: string
  phone: string
  addressLine: string
  isDefault: boolean
  createdAt: string
  updatedAt: string
}
