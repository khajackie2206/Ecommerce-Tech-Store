import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { toast } from 'sonner'
import ErrorBox from '../components/ErrorBox.tsx'
import { tk, type Language } from '../i18n/index.ts'
import { DATE_LOCALES } from '../lib/calendar.ts'
import { formatDateTime } from '../lib/format.ts'
import type { Banner } from '../lib/types.ts'
import { useAdminBanners, useDeleteBanner, useUpdateBanner } from './admin-banners.ts'
import { bannerState, bannerTiming, type BannerState } from './banner-schedule.ts'

const STATES: Record<BannerState, { label: string; className: string }> = {
  live: { label: tk('Đang hiển thị'), className: 'bg-emerald-50 text-emerald-700' },
  scheduled: { label: tk('Chờ đến ngày'), className: 'bg-amber-50 text-amber-700' },
  expired: { label: tk('Đã hết hạn'), className: 'bg-slate-100 text-slate-500' },
  hidden: { label: tk('Đang ẩn'), className: 'bg-slate-200 text-slate-600' },
}

// Admin > Banner: the slides of the home page, in display order
export default function AdminBannerListPage() {
  const { t, i18n } = useTranslation()
  const { locale } = DATE_LOCALES[i18n.language as Language] ?? DATE_LOCALES.vi
  const { data: banners, isPending, isError, error, refetch } = useAdminBanners()
  const update = useUpdateBanner()
  const remove = useDeleteBanner()

  function handleDelete(banner: Banner) {
    if (window.confirm(t('Xoá banner "{{title}}"? Không thể hoàn tác.', { title: banner.title }))) {
      remove.mutate(banner.id, { onSuccess: () => toast.success(t('Đã xoá banner')) })
    }
  }

  const actionError = update.error ?? remove.error

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">
            {t('Banner trang chủ')} {banners && <span className="text-slate-400">({banners.length})</span>}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t('Đổi banner khi có khuyến mãi: đặt ngày bắt đầu/kết thúc để banner tự hiện và tự ẩn.')}
          </p>
        </div>
        <Link
          to="/admin/banner/moi"
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          + {t('Thêm banner')}
        </Link>
      </div>

      {actionError && <ErrorBox error={actionError} />}
      {isPending && <div className="h-64 animate-pulse rounded-xl bg-slate-200" />}
      {isError && <ErrorBox error={error} onRetry={() => refetch()} />}

      {banners && banners.length === 0 && (
        <p className="rounded-xl bg-white p-8 text-center text-slate-500 shadow-sm">
          {t('Chưa có banner nào. Trang chủ đang hiện sản phẩm nổi bật thay cho banner.')}
        </p>
      )}

      <ul className="space-y-3">
        {banners?.map((banner) => {
          const state = STATES[bannerState(banner)]
          const timing = bannerTiming(banner, locale)
          return (
            <li key={banner.id} className="flex flex-col gap-4 rounded-xl bg-white p-3 shadow-sm sm:flex-row sm:items-center">
              <Link to={`/admin/banner/${banner.id}`} className="shrink-0">
                <img
                  src={banner.imageUrl}
                  alt=""
                  className="aspect-[1200/460] w-full rounded-lg bg-slate-100 object-cover sm:w-56"
                />
              </Link>
              <div className="min-w-0 flex-1 space-y-1 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/admin/banner/${banner.id}`} className="font-semibold text-slate-900 hover:underline">
                    {banner.title}
                  </Link>
                  <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${state.className}`}>{t(state.label)}</span>
                  {/* "Bắt đầu sau 2 ngày" / "Đã kết thúc 3 giờ trước" (date-fns formatDistance) */}
                  {timing && <span className="text-xs text-slate-500">{t(timing.key, { time: timing.time })}</span>}
                </div>
                {banner.subtitle && <p className="line-clamp-1 text-slate-500">{banner.subtitle}</p>}
                <p className="text-xs text-slate-400">
                  {t('Thứ tự')}: {banner.sortOrder}
                  {banner.linkUrl && <> · {banner.linkUrl}</>}
                </p>
                {(banner.startsAt || banner.endsAt) && (
                  <p className="text-xs text-slate-500">
                    {banner.startsAt ? formatDateTime(banner.startsAt) : '…'} →{' '}
                    {banner.endsAt ? formatDateTime(banner.endsAt) : '…'}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 gap-2 text-sm">
                <button
                  type="button"
                  disabled={update.isPending}
                  onClick={() =>
                    update.mutate(
                      { id: banner.id, input: { isActive: !banner.isActive } },
                      { onSuccess: () => toast.success(banner.isActive ? t('Đã ẩn banner') : t('Đã hiện banner')) },
                    )
                  }
                  className="rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-50 disabled:opacity-50"
                >
                  {banner.isActive ? t('Ẩn') : t('Hiện')}
                </button>
                <Link
                  to={`/admin/banner/${banner.id}`}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-50"
                >
                  {t('Sửa')}
                </Link>
                <button
                  type="button"
                  disabled={remove.isPending}
                  onClick={() => handleDelete(banner)}
                  className="rounded-lg px-3 py-1.5 text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  {t('Xoá')}
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
