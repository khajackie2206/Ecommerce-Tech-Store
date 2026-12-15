import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { maxQuantity, useCart } from '../cart/cart-context.ts'
import ErrorBox from '../components/ErrorBox.tsx'
import { tk } from '../i18n/index.ts'
import { ApiError } from '../lib/api.ts'
import { usePhotoCredits } from '../lib/credits.ts'
import { formatPrice } from '../lib/format.ts'
import { useProduct } from '../lib/queries.ts'
import type { ProductDetail, ProductVariant } from '../lib/types.ts'
import NotFoundPage from './NotFoundPage.tsx'

// Labels for the keys stored in Products.specs (JSON), translated when rendered
const SPEC_LABELS: Record<string, string> = {
  screen: tk('Màn hình'),
  chip: 'Chip',
  cpu: 'CPU',
  gpu: tk('Card đồ hoạ'),
  ram: 'RAM',
  storage: tk('Bộ nhớ'),
  rearCamera: tk('Camera sau'),
  frontCamera: tk('Camera trước'),
  battery: tk('Pin'),
  capacity: tk('Dung lượng'),
  charging: tk('Sạc'),
  power: tk('Công suất'),
  port: tk('Cổng'),
  ports: tk('Cổng kết nối'),
  connection: tk('Kết nối'),
  standard: tk('Chuẩn'),
  type: tk('Loại'),
  os: tk('Hệ điều hành'),
  weight: tk('Trọng lượng'),
}

// Price the customer pays for a variant
const effectivePrice = (variant: ProductVariant) => variant.salePrice ?? variant.price

// Distinct non-empty values in their original order, e.g. every color once
function unique(values: (string | null)[]): string[] {
  return [...new Set(values.filter((value): value is string => Boolean(value)))]
}

export default function ProductDetailPage() {
  const { slug = '' } = useParams()
  const { data: product, isPending, isError, error, refetch } = useProduct(slug)

  if (isPending) {
    return <div className="h-96 animate-pulse rounded-2xl bg-slate-200" aria-busy="true" />
  }
  if (isError) {
    // Unknown or hidden product: the API answers 404
    if (error instanceof ApiError && error.status === 404) return <NotFoundPage />
    return <ErrorBox error={error} onRetry={() => refetch()} />
  }
  // key={product.id}: moving to another product creates a fresh ProductView,
  // so its state (chosen variant, image, quantity) starts over
  return <ProductView key={product.id} product={product} />
}

function ProductView({ product }: { product: ProductDetail }) {
  const { t } = useTranslation()
  const { data: credits } = usePhotoCredits()
  const { variants } = product
  // Start with the cheapest variant that is in stock (variants come sorted by price)
  const [selectedId, setSelectedId] = useState(
    () => (variants.find((v) => v.stock > 0) ?? variants[0])?.id,
  )
  const [imageIndex, setImageIndex] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const { addItem } = useCart()
  const navigate = useNavigate()

  const selected = variants.find((v) => v.id === selectedId)
  const colors = unique(variants.map((v) => v.color))
  const storages = unique(variants.map((v) => v.storage))
  const images = product.images.length > 0 ? product.images.map((image) => image.url) : [product.thumbnailUrl ?? '']
  // Credit line under the big image when it is a Commons photo
  const photoCredit = credits?.find((credit) => credit.file === images[imageIndex])

  // Keep the other option when possible: pick "Bạc" while on 512GB -> "512GB - Bạc" if it exists
  function choose(change: { color?: string; storage?: string }) {
    const color = change.color ?? selected?.color
    const storage = change.storage ?? selected?.storage
    const match =
      variants.find((v) => v.color === color && v.storage === storage) ??
      variants.find((v) => (change.color ? v.color === change.color : v.storage === change.storage))
    if (match) {
      setSelectedId(match.id)
      setQuantity(1)
    }
  }

  function handleAddToCart() {
    if (!selected) return
    const inCart = addItem(
      {
        variantId: selected.id,
        productSlug: product.slug,
        productName: product.name,
        variantName: selected.name,
        unitPrice: effectivePrice(selected),
        thumbnailUrl: product.thumbnailUrl,
        stock: selected.stock,
      },
      quantity,
    )
    // A toast instead of a line on the page: it shows wherever the customer has scrolled to,
    // disappears by itself, and offers a shortcut to the cart
    toast.success(t('Đã thêm vào giỏ (đang có {{n}} sản phẩm này)', { n: inCart }), {
      action: { label: t('Xem giỏ hàng'), onClick: () => void navigate('/gio-hang') },
    })
  }

  const optionClass = (active: boolean) =>
    `rounded-lg border px-3 py-2 text-sm ${active ? 'border-brand-600 bg-brand-50 font-semibold' : 'border-slate-300 bg-white'}`

  return (
    <div className="space-y-8">
      <nav className="text-sm text-slate-500">
        <Link to="/" className="hover:underline">
          {t('Trang chủ')}
        </Link>{' '}
        /{' '}
        <Link to={`/san-pham?category=${product.category.slug}`} className="hover:underline">
          {t(product.category.name)}
        </Link>{' '}
        / <span className="text-slate-700">{product.name}</span>
      </nav>

      <div className="grid gap-8 rounded-2xl bg-white p-4 shadow-sm md:grid-cols-2 md:p-6">
        <div>
          <img
            src={images[imageIndex]}
            alt={product.name}
            className="aspect-square w-full rounded-xl bg-slate-100 object-cover"
          />
          {/* Photos from Wikimedia Commons: their licenses ask us to name the author */}
          {photoCredit && (
            <p className="mt-1.5 text-right text-[11px] text-slate-400">
              {t('Ảnh')}:{' '}
              <a href={photoCredit.sourceUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
                {photoCredit.author} / Wikimedia Commons
              </a>
              ,{' '}
              <a href={photoCredit.licenseUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
                {photoCredit.license}
              </a>
            </p>
          )}
          {images.length > 1 && (
            <div className="mt-3 flex gap-2">
              {images.map((url, index) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setImageIndex(index)}
                  className={`h-16 w-16 overflow-hidden rounded-lg border-2 ${
                    index === imageIndex ? 'border-brand-600' : 'border-transparent'
                  }`}
                >
                  <img src={url} alt={t('Ảnh {{n}}', { n: index + 1 })} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div>
            <p className="text-sm uppercase tracking-wide text-slate-400">{product.brand.name}</p>
            <h1 className="mt-1 text-2xl font-bold">{product.name}</h1>
            {product.shortDescription && <p className="mt-2 text-slate-600">{product.shortDescription}</p>}
          </div>

          {selected && (
            <div>
              <p className="text-3xl font-bold text-red-600">{formatPrice(effectivePrice(selected))}</p>
              {selected.salePrice !== null && (
                <p className="text-slate-400 line-through">{formatPrice(selected.price)}</p>
              )}
            </div>
          )}

          {storages.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-medium">{t('Phiên bản')}</p>
              <div className="flex flex-wrap gap-2">
                {storages.map((storage) => (
                  <button
                    key={storage}
                    type="button"
                    onClick={() => choose({ storage })}
                    className={optionClass(selected?.storage === storage)}
                  >
                    {storage}
                  </button>
                ))}
              </div>
            </div>
          )}

          {colors.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-medium">{t('Màu sắc')}</p>
              <div className="flex flex-wrap gap-2">
                {colors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => choose({ color })}
                    className={optionClass(selected?.color === color)}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>
          )}

          {selected && (
            <p className={`text-sm ${selected.stock > 0 ? 'text-emerald-700' : 'text-red-600'}`}>
              {selected.stock > 0 ? t('Còn {{n}} sản phẩm', { n: selected.stock }) : t('Tạm hết hàng')}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-lg border border-slate-300 bg-white">
              <button
                type="button"
                aria-label={t('Giảm số lượng')}
                className="px-3 py-2 disabled:opacity-40"
                disabled={quantity <= 1}
                onClick={() => setQuantity(quantity - 1)}
              >
                −
              </button>
              <span className="w-10 text-center" aria-label={t('Số lượng')}>
                {quantity}
              </span>
              <button
                type="button"
                aria-label={t('Tăng số lượng')}
                className="px-3 py-2 disabled:opacity-40"
                disabled={!selected || quantity >= maxQuantity(selected.stock)}
                onClick={() => setQuantity(quantity + 1)}
              >
                +
              </button>
            </div>
            <button
              type="button"
              disabled={!selected || selected.stock === 0}
              onClick={handleAddToCart}
              className="rounded-lg bg-red-600 px-6 py-3 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {t('Thêm vào giỏ')}
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        {product.description && (
          <section className="rounded-2xl bg-white p-4 shadow-sm md:p-6">
            <h2 className="mb-3 text-lg font-bold">{t('Đặc điểm nổi bật')}</h2>
            <Description text={product.description} />
          </section>
        )}

        {product.specs && (
          <section className="h-fit rounded-2xl bg-white p-4 shadow-sm md:p-6 lg:col-start-2">
            <h2 className="mb-3 text-lg font-bold">{t('Thông số kỹ thuật')}</h2>
            <table className="w-full text-sm">
              <tbody>
                {Object.entries(product.specs).map(([key, value]) => (
                  <tr key={key} className="border-b border-slate-100 odd:bg-slate-50 last:border-0">
                    <th className="w-2/5 px-3 py-2.5 text-left font-normal text-slate-500">{SPEC_LABELS[key] ? t(SPEC_LABELS[key]) : key}</th>
                    <td className="px-3 py-2.5">{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </div>
    </div>
  )
}

// Plain-text description from the database: a blank line starts a new paragraph,
// lines starting with "- " become a bullet list. No HTML is ever injected.
function Description({ text }: { text: string }) {
  return (
    <div className="space-y-3 text-sm leading-relaxed text-slate-700">
      {text.split(/\n\s*\n/).map((block, i) => {
        const lines = block
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean)
        if (lines.every((line) => line.startsWith('- '))) {
          return (
            <ul key={i} className="space-y-1.5">
              {lines.map((line) => (
                <li key={line} className="flex gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-600" />
                  {line.slice(2)}
                </li>
              ))}
            </ul>
          )
        }
        return <p key={i}>{lines.join(' ')}</p>
      })}
    </div>
  )
}
