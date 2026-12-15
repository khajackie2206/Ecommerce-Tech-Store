import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { useAuth } from '../auth/auth-context.ts'
import { useCart } from '../cart/cart-context.ts'
import { useCategories } from '../lib/queries.ts'
import Avatar from './Avatar.tsx'
import CategoryIcon from './CategoryIcon.tsx'
import { LogOutIcon, SearchIcon, ShoppingCartIcon, UserIcon, ZapIcon } from 'lucide-react'
import LanguageSwitcher from './LanguageSwitcher.tsx'

export default function Header() {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  const { totalQuantity } = useCart()
  // Cached by TanStack Query: other components asking for categories reuse this result
  const { data: categories = [] } = useCategories()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()
  const [keyword, setKeyword] = useState(searchParams.get('q') ?? '')

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault() // stop the browser from reloading the whole page
    const q = keyword.trim()
    navigate(q ? `/san-pham?q=${encodeURIComponent(q)}` : '/san-pham')
  }

  // Highlight the menu item that matches the current list filter
  const onListPage = location.pathname === '/san-pham'
  const activeCategory = onListPage ? searchParams.get('category') : undefined

  // Buttons on the red bar: white text, a lighter red on hover
  const barButton = 'flex items-center gap-1.5 rounded-xl px-3 py-2 transition hover:bg-white/15'
  const navItem = (active: boolean) =>
    `flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2.5 transition ${
      active
        ? 'border-brand-600 font-semibold text-brand-600'
        : 'border-transparent text-slate-600 hover:text-brand-600'
    }`

  return (
    // sticky: the header stays visible while scrolling long product lists
    <header className="sticky top-0 z-30 shadow-sm">
      <div className="bg-brand-600 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-xl bg-white text-brand-600">
              <ZapIcon className="size-5" fill="currentColor" />
            </span>
            <span className="text-xl font-extrabold tracking-tight sm:text-2xl">TechStore</span>
          </Link>

          <form onSubmit={handleSearch} className="relative order-last w-full sm:order-none sm:flex-1">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder={t('Bạn tìm gì hôm nay? Ví dụ: iPhone, laptop gaming...')}
              aria-label={t('Tìm sản phẩm')}
              className="w-full rounded-xl bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none ring-white/40 transition placeholder:text-slate-400 focus:ring-4"
            />
          </form>

          <div className="ml-auto flex items-center gap-1 text-sm font-medium">
            <LanguageSwitcher />
            {user ? (
              <>
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-brand-600 hover:bg-brand-50"
                  >
                    {t('Quản trị')}
                  </Link>
                )}
                <Link to="/tai-khoan" title={t('Tài khoản của tôi')} className={barButton}>
                  <Avatar user={user} className="size-7 text-xs ring-2 ring-white/60" />
                  <span className="hidden max-w-36 truncate md:inline">{user.fullName}</span>
                </Link>
                <button type="button" onClick={logout} title={t('Đăng xuất')} className={barButton}>
                  <LogOutIcon />
                  <span className="sr-only">{t('Đăng xuất')}</span>
                </button>
              </>
            ) : (
              <Link to="/dang-nhap" className={barButton}>
                <UserIcon />
                <span>{t('Đăng nhập')}</span>
              </Link>
            )}
            <Link to="/gio-hang" className={`relative ${barButton}`}>
              <ShoppingCartIcon />
              <span className="hidden sm:inline">{t('Giỏ hàng')}</span>
              {totalQuantity > 0 && (
                <span
                  aria-label={t('{{n}} sản phẩm trong giỏ', { n: totalQuantity })}
                  className="absolute -top-0.5 left-6 grid min-w-5 place-items-center rounded-full bg-white px-1 text-[11px] font-bold leading-5 text-brand-600 ring-2 ring-brand-600"
                >
                  {totalQuantity}
                </span>
              )}
            </Link>
          </div>
        </div>
      </div>

      <nav className="border-b border-slate-200 bg-white">
        <div className="no-scrollbar mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 text-sm">
          <Link to="/san-pham" className={navItem(activeCategory === null)}>
            {t('Tất cả sản phẩm')}
          </Link>
          {categories.map((category) => (
            <Link
              key={category.id}
              to={`/san-pham?category=${category.slug}`}
              className={navItem(activeCategory === category.slug)}
            >
              <CategoryIcon slug={category.slug} className="size-4" />
              {t(category.name)}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  )
}
