import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useCategories, useHealth } from '../lib/queries.ts'
import { MailIcon, PhoneIcon, ZapIcon } from 'lucide-react'
import SocialLinks from './SocialLinks.tsx'

// The Part 1 status check lives on as a small line in the footer
export default function Footer() {
  const { t } = useTranslation()
  // isPending: still loading; isError: request failed (API down -> 503 or no answer)
  const { data, isPending, isError } = useHealth()
  const dbUp = isPending ? null : !isError && data.database === 'up'
  const { data: categories = [] } = useCategories()

  return (
    <footer className="mt-12 bg-slate-900 text-slate-300">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <Link to="/" className="flex items-center gap-2 text-white">
            <span className="grid size-8 place-items-center rounded-lg bg-brand-600 text-white">
              <ZapIcon className="size-4" fill="currentColor" />
            </span>
            <span className="text-lg font-extrabold">TechStore</span>
          </Link>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-400">
            {t(
              'Điện thoại, laptop, máy tính bảng và phụ kiện chính hãng. Giá tốt, giao nhanh, đổi trả trong 30 ngày.',
            )}
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white">{t('Danh mục')}</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {categories.map((category) => (
              <li key={category.id}>
                <Link to={`/san-pham?category=${category.slug}`} className="hover:text-brand-400">
                  {t(category.name)}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white">{t('Hỗ trợ khách hàng')}</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li className="flex items-center gap-2">
              <PhoneIcon className="size-4 text-brand-400" /> 1800 1234 ({t('miễn phí')})
            </li>
            <li className="flex items-center gap-2">
              <MailIcon className="size-4 text-brand-400" /> hotro@techstore.local
            </li>
            <SocialLinks variant="footer" />
            <li>
              <Link to="/tai-khoan/don-hang" className="hover:text-brand-400">
                {t('Tra cứu đơn hàng')}
              </Link>
            </li>
            <li>
              <Link to="/nguon-anh" className="hover:text-brand-400">
                {t('Nguồn ảnh sản phẩm')}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-2 px-4 py-4 text-xs text-slate-500">
          <p>{t('© TechStore - dự án học NestJS + PostgreSQL + React')}</p>
          <p className="flex items-center gap-1.5">
            <span
              className={`size-2 rounded-full ${
                dbUp === null ? 'bg-slate-500' : dbUp ? 'bg-emerald-400' : 'bg-red-500'
              }`}
            />
            PostgreSQL:{' '}
            {dbUp === null && t('đang kiểm tra...')}
            {dbUp === true && <span className="text-emerald-400">{t('đã kết nối')}</span>}
            {dbUp === false && <span className="text-red-400">{t('không kết nối được')}</span>}
          </p>
        </div>
      </div>
    </footer>
  )
}
