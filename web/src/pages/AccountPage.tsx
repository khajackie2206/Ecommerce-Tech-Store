import { useMutation } from '@tanstack/react-query'
import { useRef, useState, type ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { useAuth } from '../auth/auth-context.ts'
import AddressBook from '../components/AddressBook.tsx'
import Avatar from '../components/Avatar.tsx'
import { CameraIcon, Trash2Icon } from 'lucide-react'
import { api } from '../lib/api.ts'
import { formatDate } from '../lib/format.ts'
import type { User } from '../lib/types.ts'

// Same rules as the server (uploads/image-file.pipe.ts): checked here first for a quick message,
// the server checks again (and looks at the file's real content, not its name)
const MAX_AVATAR_SIZE = 2 * 1024 * 1024
const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp']

// Protected page: App.tsx wraps it in <RequireAuth>, so user is never null here
export default function AccountPage() {
  const { t } = useTranslation()
  const { user, logout, updateUser } = useAuth()
  const fileInput = useRef<HTMLInputElement>(null)
  const [localError, setLocalError] = useState('')

  // POST /auth/me/avatar answers with the updated user: put it straight into the auth state
  const upload = useMutation({
    mutationFn: (file: File) => {
      const form = new FormData()
      form.append('file', file)
      return api<User>('/auth/me/avatar', { method: 'POST', body: form })
    },
    onSuccess: (user) => {
      updateUser(user)
      toast.success(t('Đã đổi ảnh đại diện'))
    },
  })
  const remove = useMutation({
    mutationFn: () => api<User>('/auth/me/avatar', { method: 'DELETE' }),
    onSuccess: (user) => {
      updateUser(user)
      toast.success(t('Đã xoá ảnh đại diện'))
    },
  })

  if (!user) return null

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // choosing the same file again must fire onChange again
    if (!file) return
    setLocalError('')
    if (!AVATAR_TYPES.includes(file.type)) return setLocalError(t('Chỉ nhận ảnh JPG, PNG hoặc WebP'))
    if (file.size > MAX_AVATAR_SIZE) return setLocalError(t('Ảnh tối đa 2MB'))
    upload.mutate(file)
  }

  const busy = upload.isPending || remove.isPending
  const error = localError || upload.error?.message || remove.error?.message

  const rows = [
    [t('Họ tên'), user.fullName],
    ['Email', user.email],
    [t('Số điện thoại'), user.phone ?? t('Chưa cập nhật')],
    [t('Vai trò'), user.role === 'admin' ? t('Quản trị viên') : t('Khách hàng')],
    [t('Ngày tạo'), formatDate(user.createdAt)],
  ]

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold">{t('Tài khoản của tôi')}</h1>

        <div className="mt-5 flex items-center gap-5">
          <div className="relative">
            <Avatar user={user} className={`size-24 text-3xl ring-4 ring-brand-50 ${busy ? 'opacity-50' : ''}`} />
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={busy}
              title={t('Đổi ảnh đại diện')}
              className="absolute -bottom-1 -right-1 grid size-9 place-items-center rounded-full bg-brand-600 text-white shadow ring-4 ring-white hover:bg-brand-700 disabled:opacity-60"
            >
              <CameraIcon className="size-4" />
              <span className="sr-only">{t('Đổi ảnh đại diện')}</span>
            </button>
          </div>
          <div className="min-w-0 space-y-2">
            <p className="truncate text-lg font-semibold">{user.fullName}</p>
            <div className="flex flex-wrap gap-2 text-sm">
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={busy}
                className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:border-brand-600 hover:text-brand-600 disabled:opacity-60"
              >
                {upload.isPending ? t('Đang tải lên...') : t('Đổi ảnh đại diện')}
              </button>
              {user.avatarUrl && (
                <button
                  type="button"
                  onClick={() => remove.mutate()}
                  disabled={busy}
                  className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
                >
                  <Trash2Icon className="size-4" />
                  {t('Xoá ảnh')}
                </button>
              )}
            </div>
            <p className="text-xs text-slate-400">{t('JPG, PNG hoặc WebP, tối đa 2MB')}</p>
          </div>
          {/* Hidden: the buttons above open it */}
          <input
            ref={fileInput}
            type="file"
            accept={AVATAR_TYPES.join(',')}
            onChange={handleFile}
            className="hidden"
          />
        </div>
        {error && (
          <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <dl className="mt-6 divide-y divide-slate-100 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between py-2">
              <dt className="text-slate-500">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <Link
          to="/tai-khoan/don-hang"
          className="mt-6 block rounded-lg bg-brand-600 px-4 py-2 text-center font-medium text-white hover:bg-brand-700"
        >
          {t('Đơn hàng của tôi')}
        </Link>
        <button type="button" onClick={logout} className="mt-6 text-sm text-red-600 underline">
          {t('Đăng xuất')}
        </button>
      </section>

      <AddressBook />
    </div>
  )
}
