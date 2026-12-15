import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { toast } from 'sonner'
import ErrorBox from '../components/ErrorBox.tsx'
import OrderStatusBadge from '../components/OrderStatusBadge.tsx'
import { ApiError } from '../lib/api.ts'
import { formatPrice } from '../lib/format.ts'
import { formatDateTime, PAYMENT_LABELS } from '../lib/order-status.ts'
import { useCancelOrder, useMyOrder } from '../lib/orders.ts'
import NotFoundPage from './NotFoundPage.tsx'

// /tai-khoan/don-hang/:code (behind <RequireAuth>)
export default function OrderDetailPage() {
  const { t } = useTranslation()
  const { code = '' } = useParams()
  const { data: order, isPending, isError, error, refetch } = useMyOrder(code)
  const cancelOrder = useCancelOrder()

  if (isPending) return <div className="h-64 animate-pulse rounded-2xl bg-slate-200" aria-busy="true" />
  if (isError) {
    // Unknown code, or someone else's order: the API answers 404 for both
    if (error instanceof ApiError && error.status === 404) return <NotFoundPage />
    return <ErrorBox error={error} onRetry={() => refetch()} />
  }

  function handleCancel() {
    // window.confirm: the browser's built-in OK/Cancel dialog, enough for a learning project
    if (window.confirm(t('Huỷ đơn hàng {{code}}? Hành động này không hoàn tác được.', { code }))) {
      cancelOrder.mutate(code, { onSuccess: () => toast.success(t('Đã huỷ đơn {{code}}', { code })) })
    }
  }

  return (
    <section className="mx-auto max-w-3xl space-y-4">
      <Link to="/tai-khoan/don-hang" className="text-sm text-brand-600 hover:underline">
        ‹ {t('Đơn hàng của tôi')}
      </Link>

      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-bold">
            {t('Đơn hàng', { context: 'detail' })} <span className="font-mono">{order.code}</span>
          </h1>
          <OrderStatusBadge status={order.status} />
        </div>
        <p className="mt-1 text-sm text-slate-500">{t('Đặt lúc {{time}}', { time: formatDateTime(order.createdAt) })}</p>

        <dl className="mt-4 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[140px_1fr]">
          <dt className="text-slate-500">{t('Người nhận')}</dt>
          <dd>
            {order.shippingName} - {order.shippingPhone}
          </dd>
          <dt className="text-slate-500">{t('Địa chỉ')}</dt>
          <dd>{order.shippingAddress}</dd>
          <dt className="text-slate-500">{t('Thanh toán')}</dt>
          <dd>{t(PAYMENT_LABELS[order.paymentMethod])}</dd>
          {order.note && (
            <>
              <dt className="text-slate-500">{t('Ghi chú')}</dt>
              <dd>{order.note}</dd>
            </>
          )}
        </dl>
      </div>

      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <ul className="divide-y divide-slate-100 text-sm">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-3 py-2">
              <span>
                {item.productName}
                <span className="block text-slate-500">
                  {item.variantName} · {formatPrice(item.unitPrice)} × {item.quantity}
                </span>
              </span>
              <span className="whitespace-nowrap">{formatPrice(item.unitPrice * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1 border-t border-slate-200 pt-3 text-sm">
          <div className="flex justify-between">
            <dt>{t('Tạm tính')}</dt>
            <dd>{formatPrice(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>{t('Phí giao hàng')}</dt>
            <dd>{order.shippingFee === 0 ? t('Miễn phí') : formatPrice(order.shippingFee)}</dd>
          </div>
          <div className="flex justify-between text-base font-bold">
            <dt>{t('Tổng cộng')}</dt>
            <dd className="text-red-600">{formatPrice(order.total)}</dd>
          </div>
        </dl>
      </div>

      {cancelOrder.isError && <ErrorBox error={cancelOrder.error} />}
      {order.status === 'pending' && (
        <button
          type="button"
          onClick={handleCancel}
          disabled={cancelOrder.isPending}
          className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
        >
          {cancelOrder.isPending ? t('Đang huỷ...') : t('Huỷ đơn hàng')}
        </button>
      )}
    </section>
  )
}
