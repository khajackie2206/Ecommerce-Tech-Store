import { RadioGroup } from 'radix-ui'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../auth/auth-context.ts'
import { useCart } from '../cart/cart-context.ts'
import FormErrors from '../components/FormErrors.tsx'
import { useMyAddresses } from '../lib/addresses.ts'
import { ApiError } from '../lib/api.ts'
import { formatPrice } from '../lib/format.ts'
import { tk } from '../i18n/index.ts'
import { useCreateOrder } from '../lib/orders.ts'
import { FREE_SHIPPING_FROM, shippingFeeFor } from '../lib/shipping.ts'
import type { PaymentMethod } from '../lib/types.ts'

const INPUT = 'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-brand-600'

// Value of the "type another address" choice; the saved addresses use their id ("12")
const NEW_ADDRESS = 'new'

// A RadioGroup.Item is a <button role="radio"> with data-state="checked" | "unchecked".
// Tailwind's data-[state=checked]: variant styles the chosen card.
const RADIO_CARD =
  'flex w-full cursor-pointer gap-3 rounded-lg border border-slate-300 p-3 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand-600 data-[state=checked]:border-brand-600 data-[state=checked]:bg-brand-50'

// The round mark of a radio card. Indicator is only rendered when its item is checked.
function RadioDot() {
  return (
    <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border border-slate-400">
      <RadioGroup.Indicator className="size-2 rounded-full bg-brand-600" />
    </span>
  )
}

const PAYMENT_OPTIONS: { value: PaymentMethod; label: string; hint: string }[] = [
  { value: 'cod', label: tk('Thanh toán khi nhận hàng (COD)'), hint: tk('Trả tiền mặt cho nhân viên giao hàng') },
  { value: 'bank_transfer', label: tk('Chuyển khoản ngân hàng'), hint: tk('Thông tin tài khoản hiện sau khi đặt hàng') },
]

// label and hint are translation keys: render them with t(...)
// Behind <RequireAuth> in App.tsx: user is always set here
export default function CheckoutPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { items, subtotal, clear } = useCart()
  const createOrder = useCreateOrder()
  const navigate = useNavigate()

  // Pre-filled from the account, editable (the order may go to someone else)
  const [form, setForm] = useState({
    shippingName: user?.fullName ?? '',
    shippingPhone: user?.phone ?? '',
    shippingAddress: '',
    note: '',
    paymentMethod: 'cod' as PaymentMethod,
  })
  const [errors, setErrors] = useState<string[]>([])
  // 409 = not enough stock: the cart must be fixed before trying again
  const [stockProblem, setStockProblem] = useState(false)
  const update = (field: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm({ ...form, [field]: event.target.value })

  // Saved addresses. null = the customer has not picked one yet: the default address
  // is selected. Worked out while rendering (no useEffect), so it is right as soon as
  // the list arrives.
  const addresses = useMyAddresses()
  const [addressChoice, setAddressChoice] = useState<string | null>(null)
  const savedAddresses = addresses.data ?? []
  const defaultAddress = savedAddresses.find((address) => address.isDefault)
  const selectedChoice = addressChoice ?? (defaultAddress ? String(defaultAddress.id) : NEW_ADDRESS)
  // undefined = "type another address": the inputs below are used instead
  const savedAddress = savedAddresses.find((address) => String(address.id) === selectedChoice)

  if (items.length === 0) {
    return (
      <section className="mx-auto max-w-lg rounded-2xl bg-white p-6 text-center shadow-sm">
        <h1 className="text-xl font-bold">{t('Giỏ hàng trống')}</h1>
        <Link to="/san-pham" className="mt-4 inline-block text-brand-600 underline">
          {t('Tiếp tục mua sắm')}
        </Link>
      </section>
    )
  }

  const shippingFee = shippingFeeFor(subtotal)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors([])
    setStockProblem(false)
    try {
      const order = await createOrder.mutateAsync({
        // Only ids and quantities: prices are looked up again by the server
        items: items.map(({ variantId, quantity }) => ({ variantId, quantity })),
        // A copy goes into the order: editing the address later does not change this order
        ...(savedAddress
          ? {
              shippingName: savedAddress.recipientName,
              shippingPhone: savedAddress.phone,
              shippingAddress: savedAddress.addressLine,
            }
          : {
              shippingName: form.shippingName.trim(),
              shippingPhone: form.shippingPhone.trim(),
              shippingAddress: form.shippingAddress.trim(),
            }),
        note: form.note.trim() || undefined,
        paymentMethod: form.paymentMethod,
      })
      navigate(`/dat-hang-thanh-cong/${order.code}`, { replace: true })
      clear()
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.messages)
        setStockProblem(error.status === 409)
      } else {
        setErrors([t('Có lỗi xảy ra, vui lòng thử lại')])
      }
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <section className="space-y-4 rounded-2xl bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold">{t('Thông tin giao hàng')}</h1>
        <FormErrors messages={errors} />
        {stockProblem && (
          <p className="text-sm">
            {t('Sản phẩm vừa hết hoặc không đủ số lượng.')}{' '}
            <Link to="/gio-hang" className="font-medium text-brand-600 underline">
              {t('Sửa giỏ hàng')}
            </Link>
          </p>
        )}
        {addresses.isPending && <p className="text-sm text-slate-500">{t('Đang tải...')}</p>}

        {/* Radix RadioGroup: one Tab stop for the whole group, arrow keys move the choice
            (like native radios), and each card is fully styleable through data-state */}
        {savedAddresses.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span id="address-choice-label" className="font-medium">
                {t('Giao đến')}
              </span>
              <Link to="/tai-khoan" className="text-brand-600 underline">
                {t('Quản lý sổ địa chỉ')}
              </Link>
            </div>
            <RadioGroup.Root
              value={selectedChoice}
              onValueChange={setAddressChoice}
              aria-labelledby="address-choice-label"
              className="space-y-2"
            >
              {savedAddresses.map((address) => (
                <RadioGroup.Item key={address.id} value={String(address.id)} className={RADIO_CARD}>
                  <RadioDot />
                  <span>
                    <span className="font-medium">{address.recipientName}</span>
                    <span className="text-slate-500"> | {address.phone}</span>
                    {address.isDefault && (
                      <span className="ml-2 rounded-full bg-brand-600 px-2 py-0.5 text-xs font-medium text-white">
                        {t('Mặc định')}
                      </span>
                    )}
                    <span className="mt-0.5 block whitespace-pre-line text-slate-600">{address.addressLine}</span>
                  </span>
                </RadioGroup.Item>
              ))}
              <RadioGroup.Item value={NEW_ADDRESS} className={RADIO_CARD}>
                <RadioDot />
                <span className="font-medium">{t('Nhập địa chỉ khác')}</span>
              </RadioGroup.Item>
            </RadioGroup.Root>
          </div>
        )}

        {/* Typed by hand: no saved address, or "type another address" is chosen */}
        {!addresses.isPending && !savedAddress && (
          <>
            <label className="block text-sm">
              {t('Họ tên người nhận')}
              <input value={form.shippingName} onChange={update('shippingName')} className={INPUT} autoComplete="name" />
            </label>
            <label className="block text-sm">
              {t('Số điện thoại')}
              <input
                type="tel"
                value={form.shippingPhone}
                onChange={update('shippingPhone')}
                className={INPUT}
                autoComplete="tel"
                placeholder="0901234567"
              />
            </label>
            <label className="block text-sm">
              {t('Địa chỉ nhận hàng')}
              <textarea
                value={form.shippingAddress}
                onChange={update('shippingAddress')}
                rows={2}
                className={INPUT}
                autoComplete="street-address"
                placeholder={t('Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành')}
              />
            </label>
          </>
        )}
        <label className="block text-sm">
          {t('Ghi chú (không bắt buộc)')}
          <input value={form.note} onChange={update('note')} className={INPUT} placeholder={t('Giao giờ hành chính...')} />
        </label>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">{t('Phương thức thanh toán')}</legend>
          {PAYMENT_OPTIONS.map((option) => (
            <label
              key={option.value}
              className={`flex cursor-pointer gap-3 rounded-lg border p-3 text-sm ${
                form.paymentMethod === option.value ? 'border-brand-600 bg-brand-50' : 'border-slate-300'
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                value={option.value}
                checked={form.paymentMethod === option.value}
                onChange={update('paymentMethod')}
              />
              <span>
                <span className="font-medium">{t(option.label)}</span>
                <span className="block text-slate-500">{t(option.hint)}</span>
              </span>
            </label>
          ))}
        </fieldset>
      </section>

      <aside className="h-fit space-y-3 rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="font-bold">{t('Đơn hàng ({{n}} sản phẩm)', { n: items.length })}</h2>
        <ul className="divide-y divide-slate-100 text-sm">
          {items.map((item) => (
            <li key={item.variantId} className="flex justify-between gap-3 py-2">
              <span>
                {item.productName}
                <span className="block text-slate-500">
                  {item.variantName} × {item.quantity}
                </span>
              </span>
              <span className="whitespace-nowrap">{formatPrice(item.unitPrice * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="space-y-1 border-t border-slate-200 pt-3 text-sm">
          <div className="flex justify-between">
            <dt>{t('Tạm tính')}</dt>
            <dd>{formatPrice(subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>{t('Phí giao hàng')}</dt>
            <dd>{shippingFee === 0 ? t('Miễn phí') : formatPrice(shippingFee)}</dd>
          </div>
          {shippingFee > 0 && (
            <p className="text-xs text-slate-500">
              {t('Miễn phí giao hàng cho đơn từ {{price}}', { price: formatPrice(FREE_SHIPPING_FROM) })}
            </p>
          )}
          <div className="flex justify-between pt-2 text-base font-bold">
            <dt>{t('Tổng cộng')}</dt>
            <dd className="text-red-600">{formatPrice(subtotal + shippingFee)}</dd>
          </div>
        </dl>
        <button
          type="submit"
          disabled={createOrder.isPending}
          className="w-full rounded-lg bg-red-600 py-3 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
        >
          {createOrder.isPending ? t('Đang đặt hàng...') : t('Đặt hàng')}
        </button>
        <p className="text-xs text-slate-500">{t('Giá và tồn kho được kiểm tra lại khi đặt hàng.')}</p>
      </aside>
    </form>
  )
}
