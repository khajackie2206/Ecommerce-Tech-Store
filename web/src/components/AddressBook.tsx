import { MapPinIcon, PencilIcon, PlusIcon, StarIcon, Trash2Icon } from 'lucide-react'
import { AlertDialog } from 'radix-ui'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { MAX_ADDRESSES, useDeleteAddress, useMyAddresses, useSetDefaultAddress } from '../lib/addresses.ts'
import type { Address } from '../lib/types.ts'
import AddressFormDialog from './AddressFormDialog.tsx'
import ErrorBox from './ErrorBox.tsx'

const SMALL_BUTTON =
  'flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-60'

// "Sổ địa chỉ" block of the account page
export default function AddressBook() {
  const { t } = useTranslation()
  const { data: addresses, isPending, error, refetch } = useMyAddresses()
  const full = (addresses?.length ?? 0) >= MAX_ADDRESSES

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">
          {t('Sổ địa chỉ')}
          {addresses && (
            <span className="ml-2 text-sm font-normal text-slate-500">
              {addresses.length}/{MAX_ADDRESSES}
            </span>
          )}
        </h2>
        <AddressFormDialog
          trigger={
            <button
              type="button"
              disabled={!addresses || full}
              title={full ? t('Đã đủ {{n}} địa chỉ, hãy xoá bớt để thêm mới', { n: MAX_ADDRESSES }) : undefined}
              className="flex items-center gap-1 rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              <PlusIcon className="size-4" />
              {t('Thêm địa chỉ')}
            </button>
          }
        />
      </div>

      {isPending && <p className="mt-4 text-sm text-slate-500">{t('Đang tải...')}</p>}
      {error && (
        <div className="mt-4">
          <ErrorBox error={error} onRetry={() => refetch()} />
        </div>
      )}
      {addresses?.length === 0 && (
        <p className="mt-4 flex items-center gap-2 text-sm text-slate-500">
          <MapPinIcon className="size-4" />
          {t('Chưa có địa chỉ nào. Thêm một địa chỉ để thanh toán nhanh hơn.')}
        </p>
      )}

      <ul className="mt-4 space-y-3">
        {addresses?.map((address) => (
          <AddressRow key={address.id} address={address} />
        ))}
      </ul>
    </section>
  )
}

function AddressRow({ address }: { address: Address }) {
  const { t } = useTranslation()
  const setDefault = useSetDefaultAddress()

  function makeDefault() {
    setDefault.mutate(address.id, {
      onSuccess: () => toast.success(t('Đã đặt làm địa chỉ mặc định')),
      onError: (error) => toast.error(error.message),
    })
  }

  return (
    <li
      className={`rounded-xl border p-4 text-sm ${address.isDefault ? 'border-brand-600 bg-brand-50' : 'border-slate-200'}`}
    >
      <p className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">{address.recipientName}</span>
        <span className="text-slate-400">|</span>
        <span>{address.phone}</span>
        {address.isDefault && (
          <span className="rounded-full bg-brand-600 px-2 py-0.5 text-xs font-medium text-white">
            {t('Mặc định')}
          </span>
        )}
      </p>
      <p className="mt-1 whitespace-pre-line text-slate-600">{address.addressLine}</p>

      <div className="mt-3 flex flex-wrap gap-1">
        <AddressFormDialog
          address={address}
          trigger={
            <button type="button" className={SMALL_BUTTON}>
              <PencilIcon className="size-4" />
              {t('Sửa')}
            </button>
          }
        />
        {!address.isDefault && (
          <button type="button" onClick={makeDefault} disabled={setDefault.isPending} className={SMALL_BUTTON}>
            <StarIcon className="size-4" />
            {t('Đặt làm mặc định')}
          </button>
        )}
        <DeleteAddressButton address={address} />
      </div>
    </li>
  )
}

// Radix AlertDialog: like Dialog, but for a question that needs an answer. It does not
// close on a click outside, and the focus starts on "Huỷ" (the safe choice), so Enter
// pressed by mistake deletes nothing.
function DeleteAddressButton({ address }: { address: Address }) {
  const { t } = useTranslation()
  const remove = useDeleteAddress()

  function handleDelete() {
    remove.mutate(address.id, {
      onSuccess: () => toast.success(t('Đã xoá địa chỉ')),
      onError: (error) => toast.error(error.message),
    })
  }

  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger asChild>
        <button
          type="button"
          disabled={remove.isPending}
          className={`${SMALL_BUTTON} hover:bg-red-50 hover:text-red-600`}
        >
          <Trash2Icon className="size-4" />
          {t('Xoá')}
        </button>
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-slate-900/50" />
        <AlertDialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-xl">
          <AlertDialog.Title className="text-lg font-bold">{t('Xoá địa chỉ này?')}</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm text-slate-600">
            {address.recipientName} - {address.addressLine}
            {address.isDefault && (
              <span className="mt-2 block">{t('Đây là địa chỉ mặc định. Địa chỉ mới nhất còn lại sẽ thành mặc định.')}</span>
            )}
          </AlertDialog.Description>
          <div className="mt-6 flex justify-end gap-2">
            <AlertDialog.Cancel className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">
              {t('Huỷ')}
            </AlertDialog.Cancel>
            <AlertDialog.Action
              onClick={handleDelete}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              {t('Xoá')}
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
