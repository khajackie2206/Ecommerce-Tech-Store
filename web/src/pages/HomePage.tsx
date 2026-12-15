import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import ErrorBox from '../components/ErrorBox.tsx'
import HomeBanner from '../components/HomeBanner.tsx'
import ProductGrid from '../components/ProductGrid.tsx'
import { useBanners, useCategories, useProducts } from '../lib/queries.ts'
import type { Category } from '../lib/types.ts'
import { RotateCcwIcon, ShieldCheckIcon, TruckIcon } from 'lucide-react'
import { formatPrice } from '../lib/format.ts'
import { FREE_SHIPPING_FROM } from '../lib/shipping.ts'
import { tk } from '../i18n/index.ts'

// The three promises shown under the banner (the shipping text follows the real rule)
const PROMISES = [
  { icon: ShieldCheckIcon, title: tk('Chính hãng 100%'), text: tk('Bảo hành theo nhà sản xuất') },
  { icon: TruckIcon, title: tk('Giao hàng nhanh'), text: tk('Miễn phí cho đơn từ {{price}}') },
  { icon: RotateCcwIcon, title: tk('Đổi trả 30 ngày'), text: tk('Lỗi là đổi, không phiền hà') },
]

export default function HomePage() {
  const { t } = useTranslation()
  const banners = useBanners()
  const featured = useProducts({ featured: true, limit: 8 })
  const categories = useCategories()

  return (
    <div className="space-y-8">
      <HomeBanner
        categories={categories.data ?? []}
        // A failed banner request falls back to the featured products, like "no banner"
        banners={banners.isError ? [] : banners.data}
        products={featured.data?.items ?? []}
      />

      <section className="grid gap-3 sm:grid-cols-3">
        {PROMISES.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
              <Icon className="size-6" />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900">{t(title)}</p>
              <p className="text-xs text-slate-500">{t(text, { price: formatPrice(FREE_SHIPPING_FROM) })}</p>
            </div>
          </div>
        ))}
      </section>

      <section>
        <h2 className="mb-4 text-xl font-bold">{t('Sản phẩm nổi bật')}</h2>
        {featured.isError ? (
          <ErrorBox error={featured.error} onRetry={() => featured.refetch()} />
        ) : (
          <ProductGrid products={featured.data?.items} isPending={featured.isPending} skeletonCount={8} />
        )}
      </section>

      {/* One block per category; each block runs its own query */}
      {categories.data?.map((category) => (
        <CategorySection key={category.id} category={category} />
      ))}
    </div>
  )
}

// A separate component because hooks (useProducts) cannot be called inside a loop
function CategorySection({ category }: { category: Category }) {
  const { t } = useTranslation()
  const { data, isPending, isError, error, refetch } = useProducts({
    category: category.slug,
    limit: 4,
  })

  return (
    <section>
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-xl font-bold">{t(category.name)}</h2>
        <Link to={`/san-pham?category=${category.slug}`} className="text-sm text-brand-600 hover:underline">
          {data ? t('Xem tất cả {{n}} sản phẩm', { n: data.total }) : t('Xem tất cả')}
        </Link>
      </div>
      {isError ? (
        <ErrorBox error={error} onRetry={() => refetch()} />
      ) : (
        <ProductGrid products={data?.items} isPending={isPending} />
      )}
    </section>
  )
}
