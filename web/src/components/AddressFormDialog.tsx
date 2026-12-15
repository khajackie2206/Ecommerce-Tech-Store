import { zodResolver } from '@hookform/resolvers/zod'
import { XIcon } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { useId, useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useAuth } from '../auth/auth-context.ts'
import { useSaveAddress } from '../lib/addresses.ts'
import { ApiError } from '../lib/api.ts'
import { addressSchema, type AddressFormValues } from '../lib/schemas/address.ts'
import type { Address } from '../lib/types.ts'

const INPUT =
  'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-brand-600 aria-invalid:border-red-500'

type Props = {
  address?: Address // given: edit this address; missing: add a new one
  trigger: ReactNode // the button that opens the dialog
}

// Radix Dialog: renders in a portal on top of the page, traps the focus inside while
// open, closes with Esc or a click outside, and gives the focus back to `trigger`.
export default function AddressFormDialog({ address, trigger }: Props) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-900/50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
          <Dialog.Title className="text-lg font-bold">{address ? t('Sửa địa chỉ') : t('Thêm địa chỉ')}</Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-slate-500">
            {t('Địa chỉ đã lưu được chọn nhanh khi thanh toán.')}
          </Dialog.Description>
          {/* Dialog.Content is removed from the page when closed, so AddressForm starts
              fresh (new useForm, new default values) every time the dialog opens */}
          <AddressForm address={address} onDone={() => setOpen(false)} />
          <Dialog.Close
            className="absolute right-4 top-4 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label={t('Đóng')}
          >
            <XIcon className="size-5" />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function AddressForm({ address, onDone }: { address?: Address; onDone: () => void }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const save = useSaveAddress()
  const id = useId() // unique ids that tie each input to its error message

  // React Hook Form keeps the values inside the inputs (uncontrolled): typing does not
  // re-render the whole form like useState would. zodResolver runs addressSchema on submit,
  // then again on every change of a field that already showed an error.
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AddressFormValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: address
      ? {
          recipientName: address.recipientName,
          phone: address.phone,
          addressLine: address.addressLine,
          isDefault: address.isDefault,
        }
      : // A new address starts with the account's name and phone: often the same person
        { recipientName: user?.fullName ?? '', phone: user?.phone ?? '', addressLine: '', isDefault: false },
  })

  // Only called when the schema passes; `values` are the parsed (trimmed) values
  async function onSubmit(values: AddressFormValues) {
    try {
      await save.mutateAsync({ address, values })
      toast.success(address ? t('Đã lưu địa chỉ') : t('Đã thêm địa chỉ'))
      onDone()
    } catch (error) {
      // "root.*": an error of the whole form, not of one field (e.g. 409 "at most 5 addresses")
      setError('root.serverError', {
        message: error instanceof ApiError ? error.message : t('Có lỗi xảy ra, vui lòng thử lại'),
      })
    }
  }

  // aria-invalid + aria-describedby: a screen reader says "invalid" and reads the message
  const a11y = (field: keyof typeof errors) => ({
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `${id}-${field}` : undefined,
  })
  const errorOf = (field: 'recipientName' | 'phone' | 'addressLine') =>
    errors[field]?.message && (
      <span id={`${id}-${field}`} className="mt-1 block text-sm text-red-600">
        {/* The schema's messages are translation keys */}
        {t(errors[field].message)}
      </span>
    )

  return (
    // noValidate: no browser bubbles, Zod shows our own messages
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-4">
      {errors.root?.serverError && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {errors.root.serverError.message}
        </p>
      )}

      <label className="block text-sm">
        {t('Họ tên người nhận')}
        {/* register() gives name, ref, onChange and onBlur: RHF reads the input through the ref */}
        <input {...register('recipientName')} {...a11y('recipientName')} className={INPUT} autoComplete="name" />
        {errorOf('recipientName')}
      </label>

      <label className="block text-sm">
        {t('Số điện thoại')}
        <input
          {...register('phone')}
          {...a11y('phone')}
          type="tel"
          inputMode="numeric"
          className={INPUT}
          autoComplete="tel"
          placeholder="0901234567"
        />
        {errorOf('phone')}
      </label>

      <label className="block text-sm">
        {t('Địa chỉ nhận hàng')}
        <textarea
          {...register('addressLine')}
          {...a11y('addressLine')}
          rows={3}
          className={INPUT}
          autoComplete="street-address"
          placeholder={t('Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành')}
        />
        {errorOf('addressLine')}
      </label>

      {/* The default address can only lose its flag by giving it to another address */}
      {!address?.isDefault && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" {...register('isDefault')} className="size-4 accent-brand-600" />
          {t('Đặt làm địa chỉ mặc định')}
        </label>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <Dialog.Close asChild>
          <button type="button" className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">
            {t('Huỷ')}
          </button>
        </Dialog.Close>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {isSubmitting ? t('Đang lưu...') : t('Lưu địa chỉ')}
        </button>
      </div>
    </form>
  )
}
