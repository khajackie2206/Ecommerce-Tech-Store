import { ShoppingCartIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { maxQuantity, useCart } from '../cart/cart-context.ts'
import { formatPrice } from '../lib/format.ts'

export default function CartPage() {
  const { items, subtotal, totalQuantity, updateQuantity, removeItem } = useCart()
  const navigate = useNavigate()
  const { t } = useTranslation()

  if (items.length === 0) {
    return (
      <section className="rounded-2xl bg-white px-6 py-14 text-center shadow-sm">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-brand-50 text-brand-600">
          <ShoppingCartIcon className="size-8" />
        </span>
        <h1 className="mt-4 text-xl font-bold">{t('Giỏ hàng trống')}</h1>
        <p className="mt-2 text-slate-500">{t('Hãy chọn vài món bạn thích nhé.')}</p>
        <Link
          to="/san-pham"
          className="mt-6 inline-block rounded-full bg-brand-600 px-6 py-2.5 font-semibold transition hover:bg-brand-700 text-white"
        >
          {t('Tiếp tục mua sắm')}
        </Link>
      </section>
    )
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h1 className="mb-4 text-xl font-bold">{t('Giỏ hàng ({{n}} sản phẩm)', { n: totalQuantity })}</h1>
        <ul className="divide-y divide-slate-100">
          {items.map((item) => (
            <li key={item.variantId} className="flex gap-4 py-4">
              <img
                src={item.thumbnailUrl ?? ''}
                alt={item.productName}
                className="h-20 w-20 shrink-0 rounded-lg bg-slate-100 object-cover"
              />
              <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
                <div className="flex-1">
                  <Link to={`/san-pham/${item.productSlug}`} className="font-medium hover:underline">
                    {item.productName}
                  </Link>
                  <p className="text-sm text-slate-500">{item.variantName}</p>
                  <p className="text-sm font-semibold text-red-600">{formatPrice(item.unitPrice)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center rounded-lg border border-slate-300">
                    <button
                      type="button"
                      aria-label={t('Giảm {{name}}', { name: item.productName })}
                      className="px-3 py-1 disabled:opacity-40"
                      disabled={item.quantity <= 1}
                      onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                    >
                      −
                    </button>
                    <span className="w-8 text-center">{item.quantity}</span>
                    <button
                      type="button"
                      aria-label={t('Tăng {{name}}', { name: item.productName })}
                      className="px-3 py-1 disabled:opacity-40"
                      disabled={item.quantity >= maxQuantity(item.stock)}
                      onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.variantId)}
                    className="text-sm text-slate-500 hover:text-red-600"
                  >
                    {t('Xoá', { context: 'cart' })}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <aside className="h-fit rounded-2xl bg-white p-4 shadow-sm">
        <div className="flex justify-between text-sm">
          <span>{t('Tạm tính')}</span>
          <span className="font-semibold">{formatPrice(subtotal)}</span>
        </div>
        <p className="mt-1 text-xs text-slate-500">{t('Giá và tồn kho được kiểm tra lại khi đặt hàng.')}</p>
        <button
          type="button"
          onClick={() => navigate('/thanh-toan')}
          className="mt-4 w-full rounded-lg bg-red-600 py-3 font-semibold text-white hover:bg-red-700"
        >
          {t('Đặt hàng')}
        </button>
      </aside>
    </div>
  )
}
