import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { currentLanguage, tk } from '../i18n/index.ts'
import { bannerText, isInternalLink } from '../lib/banners.ts'
import { formatPrice } from '../lib/format.ts'
import type { Banner, Category, ProductListItem } from '../lib/types.ts'
import CategoryIcon from './CategoryIcon.tsx'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'

type Props = {
  categories: Category[]
  banners: Banner[] | undefined // undefined while loading
  products: ProductListItem[] // featured products: the slider's fallback when there is no banner
}

// Background of each product slide (fallback slider), used in turn
const SLIDE_COLORS = [
  'from-brand-600 via-brand-500 to-rose-400',
  'from-slate-900 via-slate-800 to-brand-800',
  'from-rose-600 via-brand-600 to-orange-500',
  'from-brand-800 via-brand-700 to-fuchsia-700',
]

// Small cards on the right: shortcuts into the catalog
const SHORTCUTS = [
  {
    title: tk('Laptop cao cấp'),
    text: tk('Gaming, đồ hoạ, doanh nhân'),
    to: '/san-pham?category=laptop&sort=price_desc',
  },
  { title: tk('Phụ kiện chính hãng'), text: tk('Tai nghe, sạc, cáp'), to: '/san-pham?category=phu-kien' },
  { title: tk('Giá tốt nhất'), text: tk('Sắp xếp giá thấp đến cao'), to: '/san-pham?sort=price_asc' },
]

const SLIDE_MS = 5000

// One slide, whatever it shows: a promotion banner or a featured product
type Slide = { key: string; label: string; content: ReactNode }

// Top of the home page: category menu | slider | shortcut cards
export default function HomeBanner({ categories, banners, products }: Props) {
  const { t } = useTranslation()
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  // Banners managed in Admin > Banner come first. With none active, show featured products.
  const slides: Slide[] =
    banners && banners.length > 0
      ? banners.map((banner) => ({
          key: `banner-${banner.id}`,
          label: bannerText(banner, currentLanguage()).title,
          content: <BannerSlide banner={banner} />,
        }))
      : products.slice(0, 4).map((product, i) => ({
          key: `product-${product.id}`,
          label: product.name,
          content: <ProductSlide product={product} color={SLIDE_COLORS[i % SLIDE_COLORS.length]} />,
        }))
  const count = slides.length

  // Move to the next slide every 5s, unless the mouse is over the slider
  useEffect(() => {
    if (paused || count < 2) return
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), SLIDE_MS)
    return () => clearInterval(timer) // stop the old timer when paused/count change or on unmount
  }, [paused, count])

  const go = (step: number) => setIndex((i) => (i + step + count) % count)
  const current = slides[index % Math.max(count, 1)]

  return (
    <section className="grid gap-4 lg:grid-cols-[220px_1fr] xl:grid-cols-[220px_1fr_240px]">
      {/* Category menu (desktop only: on phones the header strip does this job) */}
      <nav className="hidden rounded-2xl bg-white p-2 shadow-sm lg:block">
        {categories.map((category) => (
          <Link
            key={category.id}
            to={`/san-pham?category=${category.slug}`}
            className="group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-700 transition hover:bg-brand-50 hover:text-brand-600"
          >
            <CategoryIcon slug={category.slug} className="size-5 text-slate-400 group-hover:text-brand-600" />
            <span className="flex-1">{t(category.name)}</span>
            <ChevronRightIcon className="size-4 text-slate-300 group-hover:text-brand-600" />
          </Link>
        ))}
        <Link
          to="/san-pham"
          className="mt-1 flex items-center justify-center rounded-xl px-3 py-2.5 text-sm font-semibold text-brand-600 hover:bg-brand-50"
        >
          {t('Xem tất cả sản phẩm')}
        </Link>
      </nav>

      {/* Slider */}
      <div
        className="relative min-h-64 overflow-hidden rounded-2xl bg-slate-200 shadow-sm sm:min-h-72"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {current ? (
          // key: a new slide remounts, replaying the fade-in
          <div key={current.key} className="absolute inset-0 animate-fade">
            {current.content}
          </div>
        ) : (
          <div className="absolute inset-0 animate-pulse bg-slate-200" />
        )}

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label={t('Ảnh trước')}
              className="absolute left-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-slate-700 shadow hover:bg-white"
            >
              <ChevronLeftIcon />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label={t('Ảnh sau')}
              className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-slate-700 shadow hover:bg-white"
            >
              <ChevronRightIcon />
            </button>
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
              {slides.map((slide, i) => (
                <button
                  key={slide.key}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={t('Xem {{name}}', { name: slide.label })}
                  className={`h-1.5 rounded-full transition-all ${i === index ? 'w-6 bg-white' : 'w-1.5 bg-white/50'}`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Shortcut cards (wide screens only) */}
      <div className="hidden flex-col gap-4 xl:flex">
        {SHORTCUTS.map((card) => (
          <Link
            key={card.title}
            to={card.to}
            className="group flex flex-1 flex-col justify-center rounded-2xl bg-white p-4 shadow-sm transition hover:shadow-md"
          >
            <p className="font-semibold text-slate-900 group-hover:text-brand-600">{t(card.title)}</p>
            <p className="mt-0.5 text-xs text-slate-500">{t(card.text)}</p>
            <span className="mt-2 inline-flex items-center gap-0.5 text-xs font-semibold text-brand-600">
              {t('Xem ngay')} <ChevronRightIcon className="size-3.5" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}

// A promotion banner: the picture fills the slide, the text sits on its left side
function BannerSlide({ banner }: { banner: Banner }) {
  const { title, subtitle, buttonText } = bannerText(banner, currentLanguage())
  const body = (
    <>
      {/* object-right: on narrow screens the products drawn on the right stay visible */}
      <img src={banner.imageUrl} alt={banner.showText ? '' : title} className="absolute inset-0 size-full object-cover object-right" />
      {/* A soft dark band behind the text keeps it readable on light pictures */}
      {banner.showText && <div className="absolute inset-0 bg-gradient-to-r from-black/35 via-black/10 to-transparent" />}
      {banner.showText && (
        // Text in the left half: the sample pictures keep their products in the right half
        <div className="relative z-10 flex h-full max-w-[58%] flex-col justify-center py-8 pl-14 text-white sm:pl-16 lg:max-w-[52%]">
          <h2 className="text-2xl font-extrabold leading-tight drop-shadow sm:text-3xl xl:text-4xl">{title}</h2>
          {subtitle && <p className="mt-3 text-sm text-white/90 drop-shadow sm:text-base">{subtitle}</p>}
          {buttonText && banner.linkUrl && (
            <span className="mt-5 inline-block w-fit rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-brand-600 shadow transition group-hover:bg-brand-50">
              {buttonText}
            </span>
          )}
        </div>
      )}
    </>
  )

  const className = 'group relative block h-full'
  if (!banner.linkUrl) return <div className={className}>{body}</div>
  return isInternalLink(banner.linkUrl) ? (
    <Link to={banner.linkUrl} className={className}>
      {body}
    </Link>
  ) : (
    <a href={banner.linkUrl} target="_blank" rel="noopener noreferrer" className={className}>
      {body}
    </a>
  )
}

// Fallback slide: a featured product on a colored background
function ProductSlide({ product, color }: { product: ProductListItem; color: string }) {
  const { t } = useTranslation()
  return (
    <Link
      to={`/san-pham/${product.slug}`}
      className={`flex h-full items-center gap-4 bg-gradient-to-br px-14 py-8 text-white sm:px-16 sm:py-10 ${color}`}
    >
      <div className="relative z-10 flex-1">
        <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur">
          {product.brand.name} · {t('Nổi bật')}
        </span>
        <h2 className="mt-3 text-2xl font-extrabold leading-tight sm:text-4xl">{product.name}</h2>
        {product.shortDescription && (
          <p className="mt-2 line-clamp-2 max-w-md text-sm text-white/85 sm:text-base">{product.shortDescription}</p>
        )}
        <p className="mt-4 text-sm text-white/80">
          {t('Chỉ từ')} <span className="text-2xl font-bold text-white">{formatPrice(product.fromPrice)}</span>
        </p>
        <span className="mt-5 inline-block rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-brand-600 shadow transition hover:bg-brand-50">
          {t('Mua ngay')}
        </span>
      </div>
      {product.thumbnailUrl && (
        <img src={product.thumbnailUrl} alt="" className="hidden w-48 shrink-0 drop-shadow-2xl sm:block md:w-60" />
      )}
    </Link>
  )
}
