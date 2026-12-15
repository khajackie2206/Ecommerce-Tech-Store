import { zodResolver } from '@hookform/resolvers/zod'
import { startOfDay } from 'date-fns'
import { useId, useState, type ChangeEvent, type ReactNode } from 'react'
import { Controller, useForm, useWatch, type Control, type FieldError } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import ErrorBox from '../components/ErrorBox.tsx'
import FormErrors from '../components/FormErrors.tsx'
import DateTimeField from '../components/ui/DateTimeField.tsx'
import { ApiError } from '../lib/api.ts'
import { bannerText } from '../lib/banners.ts'
import { bannerSchema, type BannerFormValues } from '../lib/schemas/banner.ts'
import type { Banner, BannerInput } from '../lib/types.ts'
import { useAdminBanner, useCreateBanner, useUpdateBanner, useUploadBannerImage } from './admin-banners.ts'
import { ADMIN_INPUT } from './product-form.ts'

const EMPTY: BannerFormValues = {
  title: '',
  titleEn: '',
  subtitle: '',
  subtitleEn: '',
  buttonText: 'Mua ngay', // i18n-ignore: Vietnamese default text of a new banner (data, not UI)
  buttonTextEn: 'Shop now',
  imageUrl: '',
  linkUrl: '',
  showText: true,
  sortOrder: 0,
  isActive: true,
  startsAt: null, // null = no limit
  endsAt: null,
}

// Same rules as the server (uploads/image-file.pipe.ts)
const MAX_IMAGE_SIZE = 2 * 1024 * 1024
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

// API banner -> form values: null texts become "", ISO dates become Date objects
function fromBanner(banner: Banner): BannerFormValues {
  return {
    title: banner.title,
    titleEn: banner.titleEn ?? '',
    subtitle: banner.subtitle ?? '',
    subtitleEn: banner.subtitleEn ?? '',
    buttonText: banner.buttonText ?? '',
    buttonTextEn: banner.buttonTextEn ?? '',
    imageUrl: banner.imageUrl,
    linkUrl: banner.linkUrl ?? '',
    showText: banner.showText,
    sortOrder: banner.sortOrder,
    isActive: banner.isActive,
    startsAt: banner.startsAt ? new Date(banner.startsAt) : null,
    endsAt: banner.endsAt ? new Date(banner.endsAt) : null,
  }
}

// Form values (already trimmed by the schema) -> API body.
// Empty optional texts are sent as null, so clearing an input really clears it.
function toInput(values: BannerFormValues): BannerInput {
  const text = (s: string) => s || null
  return {
    ...values,
    titleEn: text(values.titleEn),
    subtitle: text(values.subtitle),
    subtitleEn: text(values.subtitleEn),
    buttonText: text(values.buttonText),
    buttonTextEn: text(values.buttonTextEn),
    linkUrl: text(values.linkUrl),
    // A Date is an instant: toISOString sends it in UTC, the API stores TIMESTAMPTZ
    startsAt: values.startsAt?.toISOString() ?? null,
    endsAt: values.endsAt?.toISOString() ?? null,
  }
}

// /admin/banner/moi (create) and /admin/banner/:id (edit) share this page
export default function AdminBannerFormPage() {
  const { id } = useParams()
  return id ? <EditBanner id={Number(id)} /> : <BannerForm initial={EMPTY} />
}

function EditBanner({ id }: { id: number }) {
  const { data: banner, isPending, isError, error, refetch } = useAdminBanner(id)
  if (isPending) return <div className="h-96 animate-pulse rounded-xl bg-slate-200" />
  if (isError) return <ErrorBox error={error} onRetry={() => refetch()} />
  // key: a fresh form when the banner changes
  return <BannerForm key={banner.id} id={banner.id} initial={fromBanner(banner)} />
}

function BannerForm({ id, initial }: { id?: number; initial: BannerFormValues }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const formId = useId()
  const [imageError, setImageError] = useState('')
  const create = useCreateBanner()
  const update = useUpdateBanner()
  const upload = useUploadBannerImage()
  const saveError = create.error ?? update.error

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<BannerFormValues>({ resolver: zodResolver(bannerSchema), defaultValues: initial })

  // The end date cannot be before the start date (nor before today).
  // "Today" is read once when the form opens: new Date() during render would give a
  // different value on every render (an impure render).
  const [today] = useState(() => startOfDay(new Date()))
  const startsAt = useWatch({ control, name: 'startsAt' })
  const minEnd = startsAt && startsAt > today ? startsAt : today

  function handleImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setImageError('')
    if (!IMAGE_TYPES.includes(file.type)) return setImageError(t('Chỉ nhận ảnh JPG, PNG hoặc WebP'))
    if (file.size > MAX_IMAGE_SIZE) return setImageError(t('Ảnh tối đa 2MB'))
    // setValue: change a field from code. shouldValidate clears an "image missing" error.
    upload.mutate(file, {
      onSuccess: ({ url }) => setValue('imageUrl', url, { shouldValidate: true, shouldDirty: true }),
    })
  }

  // Only called when the schema passes; `values` are the parsed (trimmed) values
  async function onSubmit(values: BannerFormValues) {
    const input = toInput(values)
    try {
      if (id === undefined) await create.mutateAsync(input)
      else await update.mutateAsync({ id, input })
      navigate('/admin/banner')
      toast.success(t('Đã lưu banner'))
    } catch {
      // Shown by <FormErrors> from create.error / update.error
    }
  }

  // id of the error line under a field, so the input can point to it (aria-describedby)
  const errorId = (name: keyof BannerFormValues) => `${formId}-${name}-error`
  const a11y = (name: keyof BannerFormValues) => ({
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? errorId(name) : undefined,
  })
  const fieldProps = (name: keyof BannerFormValues) => ({ error: errors[name], errorId: errorId(name) })

  return (
    // noValidate: no browser bubbles, Zod shows our own messages
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/admin/banner" className="text-sm text-slate-500 hover:underline">
            ← {t('Banner trang chủ')}
          </Link>
          <h1 className="mt-1 text-xl font-bold">{id === undefined ? t('Thêm banner') : t('Sửa banner')}</h1>
        </div>
        <button
          type="submit"
          disabled={isSubmitting || upload.isPending}
          className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {isSubmitting ? t('Đang lưu...') : t('Lưu banner')}
        </button>
      </div>

      {saveError && <FormErrors messages={saveError instanceof ApiError ? saveError.messages : [saveError.message]} />}

      <BannerPreview control={control} />

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title={t('Ảnh và liên kết')}>
          <div>
            <span className="text-sm font-medium">{t('Ảnh banner')}</span>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <label className="cursor-pointer rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:border-brand-600 hover:text-brand-600">
                {upload.isPending ? t('Đang tải lên...') : t('Tải ảnh lên')}
                <input type="file" accept={IMAGE_TYPES.join(',')} onChange={handleImage} className="hidden" />
              </label>
              <span className="text-xs text-slate-400">{t('JPG, PNG hoặc WebP, tối đa 2MB. Nên dùng ảnh ngang 1200×460.')}</span>
            </div>
            {(imageError || upload.error) && (
              <p className="mt-1 text-sm text-red-600">{imageError || upload.error?.message}</p>
            )}
          </div>
          <Field label={t('Hoặc đường dẫn ảnh')} {...fieldProps('imageUrl')}>
            <input
              {...register('imageUrl')}
              {...a11y('imageUrl')}
              placeholder={t('/images/banners/... hoặc https://...')}
              className={ADMIN_INPUT}
            />
          </Field>
          <Field label={t('Liên kết khi bấm vào banner')} {...fieldProps('linkUrl')}>
            <input
              {...register('linkUrl')}
              {...a11y('linkUrl')}
              placeholder="/san-pham?category=laptop"
              className={ADMIN_INPUT}
            />
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" {...register('showText')} />
            {t('Hiện chữ trên ảnh (bỏ chọn nếu ảnh đã có sẵn chữ)')}
          </label>
        </Panel>

        <Panel title={t('Lịch hiển thị')}>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" {...register('isActive')} />
            {t('Đang bật')}
          </label>
          <DateField
            control={control}
            name="startsAt"
            label={t('Bắt đầu (để trống = ngay)')}
            defaultTime="00:00"
            minDate={today}
            errorId={errorId('startsAt')}
          />
          <DateField
            control={control}
            name="endsAt"
            label={t('Kết thúc (để trống = không hạn)')}
            defaultTime="23:59"
            minDate={minEnd}
            errorId={errorId('endsAt')}
          />
          <Field label={t('Thứ tự (số nhỏ hiện trước)')} {...fieldProps('sortOrder')}>
            {/* valueAsNumber: the field holds a number, not the text "3" */}
            <input
              type="number"
              min={0}
              {...register('sortOrder', { valueAsNumber: true })}
              {...a11y('sortOrder')}
              className={`${ADMIN_INPUT} block sm:w-32`}
            />
          </Field>
        </Panel>

        <Panel title={t('Nội dung tiếng Việt')}>
          <Field label={t('Tiêu đề')} {...fieldProps('title')}>
            <input {...register('title')} {...a11y('title')} className={ADMIN_INPUT} />
          </Field>
          <Field label={t('Mô tả')} {...fieldProps('subtitle')}>
            <textarea rows={2} {...register('subtitle')} {...a11y('subtitle')} className={ADMIN_INPUT} />
          </Field>
          <Field label={t('Chữ trên nút')} {...fieldProps('buttonText')}>
            <input {...register('buttonText')} {...a11y('buttonText')} className={ADMIN_INPUT} />
          </Field>
        </Panel>

        <Panel title={t('Nội dung tiếng Anh (để trống = dùng tiếng Việt)')}>
          <Field label={t('Tiêu đề')} {...fieldProps('titleEn')}>
            <input {...register('titleEn')} {...a11y('titleEn')} className={ADMIN_INPUT} />
          </Field>
          <Field label={t('Mô tả')} {...fieldProps('subtitleEn')}>
            <textarea rows={2} {...register('subtitleEn')} {...a11y('subtitleEn')} className={ADMIN_INPUT} />
          </Field>
          <Field label={t('Chữ trên nút')} {...fieldProps('buttonTextEn')}>
            <input {...register('buttonTextEn')} {...a11y('buttonTextEn')} className={ADMIN_INPUT} />
          </Field>
        </Panel>
      </div>
    </form>
  )
}

// Live preview, the same size ratio as the home page slider.
// useWatch lives in this small component: typing re-renders the preview only,
// not the whole form (watch() inside BannerForm would re-render everything).
function BannerPreview({ control }: { control: Control<BannerFormValues> }) {
  const { t } = useTranslation()
  const [previewLang, setPreviewLang] = useState<'vi' | 'en'>('vi')
  const [title, titleEn, subtitle, subtitleEn, buttonText, buttonTextEn, imageUrl, linkUrl, showText] = useWatch({
    control,
    name: ['title', 'titleEn', 'subtitle', 'subtitleEn', 'buttonText', 'buttonTextEn', 'imageUrl', 'linkUrl', 'showText'],
  })
  // The preview uses the same text rules as the home page
  const preview = bannerText({ title, titleEn, subtitle, subtitleEn, buttonText, buttonTextEn }, previewLang)

  return (
    <div className="rounded-xl bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">{t('Xem trước')}</h2>
        <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-bold">
          {(['vi', 'en'] as const).map((language) => (
            <button
              key={language}
              type="button"
              onClick={() => setPreviewLang(language)}
              className={`rounded-md px-2 py-1 ${previewLang === language ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500'}`}
            >
              {language.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
      <div className="relative aspect-[1200/460] max-h-80 w-full overflow-hidden rounded-xl bg-slate-200">
        {imageUrl ? (
          <img src={imageUrl} alt="" className="absolute inset-0 size-full object-cover object-right" />
        ) : (
          <p className="absolute inset-0 grid place-items-center text-sm text-slate-500">{t('Chưa có ảnh')}</p>
        )}
        {showText && (
          <>
            <div className="absolute inset-0 bg-gradient-to-r from-black/35 via-black/10 to-transparent" />
            <div className="relative flex h-full max-w-md flex-col justify-center px-8 text-white">
              <p className="text-2xl font-extrabold leading-tight drop-shadow sm:text-3xl">
                {preview.title.trim() || t('Tiêu đề banner')}
              </p>
              {preview.subtitle && <p className="mt-2 text-sm text-white/90 drop-shadow">{preview.subtitle}</p>}
              {preview.buttonText && linkUrl && (
                <span className="mt-4 w-fit rounded-xl bg-white px-4 py-2 text-sm font-bold text-brand-600">
                  {preview.buttonText}
                </span>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

// A date + time field. DateTimeField is not a native input (no ref, no event.target),
// so register() cannot drive it: <Controller> hands it value / onChange instead.
function DateField({
  control,
  name,
  label,
  defaultTime,
  minDate,
  errorId,
}: {
  control: Control<BannerFormValues>
  name: 'startsAt' | 'endsAt'
  label: string
  defaultTime: string
  minDate: Date
  errorId: string
}) {
  const { t } = useTranslation()
  const labelId = useId()
  return (
    <div className="text-sm">
      <span id={labelId} className="font-medium">
        {label}
      </span>
      <Controller
        control={control}
        name={name}
        // Changing the start re-checks the end: "end after start" is shown under endsAt,
        // and should disappear as soon as an earlier start fixes it
        rules={name === 'startsAt' ? { deps: ['endsAt'] } : undefined}
        render={({ field, fieldState }) => (
          <>
            <DateTimeField
              value={field.value}
              onChange={field.onChange}
              labelledBy={labelId}
              defaultTime={defaultTime}
              minDate={minDate}
              invalid={fieldState.invalid}
              describedBy={fieldState.error ? errorId : undefined}
            />
            {fieldState.error?.message && (
              <span id={errorId} className="mt-1 block text-sm text-red-600">
                {t(fieldState.error.message)}
              </span>
            )}
          </>
        )}
      />
    </div>
  )
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
      <h2 className="font-semibold">{title}</h2>
      {children}
    </section>
  )
}

// Label + input + the field's error (a translation key from the schema)
function Field({
  label,
  error,
  errorId,
  children,
}: {
  label: string
  error?: FieldError
  errorId: string
  children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <label className="block text-sm font-medium">
      {label}
      {children}
      {error?.message && (
        <span id={errorId} className="mt-1 block font-normal text-red-600">
          {t(error.message)}
        </span>
      )}
    </label>
  )
}
