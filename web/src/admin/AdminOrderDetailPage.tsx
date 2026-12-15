import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { toast } from 'sonner'
import ErrorBox from '../components/ErrorBox.tsx'
import OrderStatusBadge from '../components/OrderStatusBadge.tsx'
import { ApiError } from '../lib/api.ts'
import { formatDateTime, formatPrice } from '../lib/format.ts'
import { ACTION_LABELS, NEXT_STATUSES, PAYMENT_LABELS } from '../lib/order-status.ts'
import type { OrderStatus } from '../lib/types.ts'
import NotFoundPage from '../pages/NotFoundPage.tsx'
import { useAdminOrder, useChangeOrderStatus } from './admin-orders.ts'

// /admin/don-hang/:code
export default function AdminOrderDetailPage() {
  const { t } = useTranslation()
  const { code = '' } = useParams()
  const { data: order, isPending, isError, error, refetch } = useAdminOrder(code)
  const changeStatus = useChangeOrderStatus(code)

  if (isPending) return <div className="h-96 animate-pulse rounded-xl bg-slate-200" />
  if (isError) {
    if (error instanceof ApiError && error.status === 404) return <NotFoundPage />
    return <ErrorBox error={error} onRetry={() => refetch()} />
  }

  function moveTo(next: OrderStatus) {
    if (next === 'cancelled' && !window.confirm(t('Huỷ đơn {{code}}? Tồn kho sẽ được trả lại.', { code }))) return
    changeStatus.mutate(next, { onSuccess: () => toast.success(t('Đã cập nhật trạng thái đơn {{code}}', { code })) })
  }

  const nextStatuses = NEXT_STATUSES[order.status]

  return (
    <section className="space-y-4">
      <Link to="/admin/don-hang" className="text-sm text-brand-600 hover:underline">
        ‹ {t('Danh sách đơn hàng')}
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-4 shadow-sm">
        <div>
          <h1 className="text-xl font-bold">
            {t('Đơn')} <span className="font-mono">{order.code}</span>
          </h1>
          <p className="text-sm text-slate-500">
            {t('Đặt lúc {{created}} · cập nhật {{updated}}', {
              created: formatDateTime(order.createdAt),
              updated: formatDateTime(order.updatedAt),
            })}
          </p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      {/* Only the moves the server allows from the current status */}
      <div className="flex flex-wrap items-center gap-2">
        {nextStatuses.map((next) => (
          <button
            key={next}
            type="button"
            onClick={() => moveTo(next)}
            disabled={changeStatus.isPending}
            className={`rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-50 ${
              next === 'cancelled'
                ? 'border border-red-300 text-red-600 hover:bg-red-50'
                : 'bg-brand-600 hover:bg-brand-700 text-white'
            }`}
          >
            {t(ACTION_LABELS[next])}
          </button>
        ))}
        {nextStatuses.length === 0 && (
          <p className="text-sm text-slate-500">{t('Đơn đã kết thúc, không đổi trạng thái được nữa.')}</p>
        )}
      </div>
      {changeStatus.isError && <ErrorBox error={changeStatus.error} />}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl bg-white p-4 text-sm shadow-sm">
          <h2 className="mb-2 font-semibold">{t('Khách đặt')}</h2>
          <p>{order.user.fullName}</p>
          <p className="text-slate-500">{order.user.email}</p>
          {order.user.phone && <p className="text-slate-500">{order.user.phone}</p>}
        </div>
        <div className="rounded-xl bg-white p-4 text-sm shadow-sm">
          <h2 className="mb-2 font-semibold">{t('Giao hàng')}</h2>
          <p>
            {order.shippingName} - {order.shippingPhone}
          </p>
          <p className="text-slate-500">{order.shippingAddress}</p>
          <p className="mt-2">{t(PAYMENT_LABELS[order.paymentMethod])}</p>
          {order.note && (
            <p className="mt-1 italic text-slate-500">
              {t('Ghi chú:')} {order.note}
            </p>
          )}
        </div>
      </div>

      <div className="rounded-xl bg-white p-4 shadow-sm">
        <table className="w-full text-sm">
          <thead className="text-left text-slate-500">
            <tr>
              <th className="py-2">{t('Sản phẩm')}</th>
              <th className="py-2 text-right">{t('Đơn giá')}</th>
              <th className="py-2 text-right">{t('SL')}</th>
              <th className="py-2 text-right">{t('Thành tiền')}</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id} className="border-t border-slate-100">
                <td className="py-2">
                  {item.productName}
                  <span className="block text-xs text-slate-500">{item.variantName}</span>
                </td>
                <td className="py-2 text-right">{formatPrice(item.unitPrice)}</td>
                <td className="py-2 text-right">{item.quantity}</td>
                <td className="py-2 text-right">{formatPrice(item.unitPrice * item.quantity)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="text-right">
            <tr className="border-t border-slate-200">
              <td colSpan={3} className="pt-2">
                {t('Tạm tính')}
              </td>
              <td className="pt-2">{formatPrice(order.subtotal)}</td>
            </tr>
            <tr>
              <td colSpan={3}>{t('Phí giao hàng')}</td>
              <td>{formatPrice(order.shippingFee)}</td>
            </tr>
            <tr className="font-bold">
              <td colSpan={3}>{t('Tổng cộng')}</td>
              <td className="text-red-600">{formatPrice(order.total)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  )
}
