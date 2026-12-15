import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import ErrorBox from '../components/ErrorBox.tsx'
import FormErrors from '../components/FormErrors.tsx'
import { FacebookIcon, MessengerIcon, ZaloIcon } from '../components/BrandIcons.tsx'
import { tk } from '../i18n/index.ts'
import { ApiError } from '../lib/api.ts'
import { useShopSettings } from '../lib/queries.ts'
import type { ShopSettings } from '../lib/types.ts'
import { useUpdateSettings } from './admin-settings.ts'
import { ADMIN_INPUT } from './product-form.ts'

// One input per link, with an example of what to paste
const FIELDS = [
  {
    key: 'messengerUrl',
    label: tk('Link Messenger'),
    hint: tk('Dạng https://m.me/ten-fanpage. Khách bấm "Chat qua Messenger" là mở cuộc trò chuyện với fanpage.'),
    placeholder: 'https://m.me/techstore',
    icon: MessengerIcon,
  },
  {
    key: 'zaloUrl',
    label: tk('Link Zalo'),
    hint: tk('Dạng https://zalo.me/số-điện-thoại hoặc link Zalo OA của shop.'),
    placeholder: 'https://zalo.me/0900000000',
    icon: ZaloIcon,
  },
  {
    key: 'facebookUrl',
    label: tk('Link fanpage Facebook'),
    hint: tk('Hiện ở chân trang. Dạng https://www.facebook.com/ten-fanpage.'),
    placeholder: 'https://www.facebook.com/techstore',
    icon: FacebookIcon,
  },
] as const

// Admin page "Cài đặt": the links of the chat widget and the footer.
// An empty link hides its button.
export default function AdminSettingsPage() {
  const { t } = useTranslation()
  const { data, isPending, isError, error, refetch } = useShopSettings()

  if (isPending) return <div className="h-80 animate-pulse rounded-xl bg-slate-200" />
  if (isError) return <ErrorBox error={error} onRetry={() => refetch()} />
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold">{t('Cài đặt')}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {t('Link mạng xã hội hiện trong khung chat và chân trang. Để trống để ẩn nút.')}
        </p>
      </div>
      <SettingsForm saved={data} />
    </div>
  )
}

// Rendered once the settings are loaded: the inputs start from the saved values
function SettingsForm({ saved }: { saved: ShopSettings }) {
  const { t } = useTranslation()
  const [value, setValue] = useState(saved)
  const update = useUpdateSettings()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = Object.fromEntries(
      Object.entries(value).map(([key, link]) => [key, link.trim()]),
    ) as ShopSettings
    update.mutate(trimmed, { onSuccess: () => toast.success(t('Đã lưu cài đặt.')) })
  }

  const saveError = update.error
  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-4 rounded-xl bg-white p-5 shadow-sm">
      {saveError && <FormErrors messages={saveError instanceof ApiError ? saveError.messages : [saveError.message]} />}

      {FIELDS.map(({ key, label, hint, placeholder, icon: FieldIcon }) => (
        <label key={key} className="block text-sm font-medium">
          <span className="flex items-center gap-2">
            <FieldIcon className="size-4 text-brand-600" />
            {t(label)}
          </span>
          <input
            type="url"
            value={value[key]}
            onChange={(event) => setValue({ ...value, [key]: event.target.value })}
            placeholder={placeholder}
            maxLength={500}
            className={ADMIN_INPUT}
          />
          <span className="mt-1 block text-xs font-normal text-slate-500">{t(hint)}</span>
        </label>
      ))}

      <button
        type="submit"
        disabled={update.isPending}
        className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
      >
        {update.isPending ? t('Đang lưu...') : t('Lưu cài đặt')}
      </button>
    </form>
  )
}
