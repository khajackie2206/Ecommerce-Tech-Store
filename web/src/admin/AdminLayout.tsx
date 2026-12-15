import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet } from 'react-router'
import { useAuth } from '../auth/auth-context.ts'
import Avatar from '../components/Avatar.tsx'
import {
  ChartColumnIcon,
  ImageIcon,
  LogOutIcon,
  PackageIcon,
  ReceiptIcon,
  SettingsIcon,
  StoreIcon,
  ZapIcon,
} from 'lucide-react'
import LanguageSwitcher from '../components/LanguageSwitcher.tsx'
import { tk } from '../i18n/index.ts'

// Side menu of the admin area. NavLink adds the "active" style to the current page.
const NAV = [
  { to: '/admin', label: tk('Tổng quan'), icon: ChartColumnIcon },
  { to: '/admin/san-pham', label: tk('Sản phẩm'), icon: PackageIcon },
  { to: '/admin/don-hang', label: tk('Đơn hàng'), icon: ReceiptIcon },
  { to: '/admin/banner', label: tk('Banner'), icon: ImageIcon },
  { to: '/admin/cai-dat', label: tk('Cài đặt'), icon: SettingsIcon },
]

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const { t } = useTranslation()

  return (
    <div className="flex min-h-screen flex-col bg-slate-100 text-slate-800">
      <header className="sticky top-0 z-30 bg-slate-900 text-white shadow">
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <Link to="/admin" className="flex items-center gap-2 text-lg font-bold">
            <span className="grid size-8 place-items-center rounded-lg bg-brand-600 text-white">
              <ZapIcon className="size-4" fill="currentColor" />
            </span>
            TechStore <span className="text-brand-400">Admin</span>
          </Link>
          <div className="flex items-center gap-1 text-sm">
            <LanguageSwitcher />
            <Link
              to="/"
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <StoreIcon className="size-4" />
              <span className="hidden sm:inline">{t('Về cửa hàng')}</span>
            </Link>
            <span className="hidden items-center gap-2 px-2 text-slate-300 md:flex">
              {user && <Avatar user={user} className="size-7 text-xs" />}
              {user?.fullName}
            </span>
            <button
              type="button"
              onClick={logout}
              title={t('Đăng xuất')}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <LogOutIcon className="size-4" />
              <span className="hidden sm:inline">{t('Đăng xuất')}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 flex-col md:flex-row">
        <nav className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white p-2 md:sticky md:top-14 md:h-[calc(100vh-3.5rem)] md:w-56 md:flex-col md:border-b-0 md:border-r md:p-4">
          <p className="mb-2 hidden px-3 text-xs font-semibold uppercase tracking-wider text-slate-400 md:block">
            {t('Quản lý')}
          </p>
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/admin'}
              className={({ isActive }) =>
                `flex items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm transition ${
                  isActive
                    ? 'bg-brand-50 font-semibold text-brand-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Icon className="size-[18px]" />
              {/* context "list": "Sản phẩm" is "Products" here, "Product" in table headers */}
              {t(label, { context: 'list' })}
            </NavLink>
          ))}
        </nav>
        <main className="min-w-0 flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
