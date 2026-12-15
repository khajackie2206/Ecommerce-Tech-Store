import { useState, type ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ApiError } from '../lib/api.ts'
import type { AdminProduct } from '../lib/types.ts'
import { useDeleteImage, useUpdateProduct, useUploadImage } from './admin-products.ts'

// Upload, delete and pick the thumbnail (the picture shown on product cards)
export default function ProductImages({ product }: { product: AdminProduct }) {
  const { t } = useTranslation()
  const upload = useUploadImage(product.id)
  const deleteImage = useDeleteImage(product.id)
  const updateProduct = useUpdateProduct(product.id)
  const [error, setError] = useState('')

  // Run one request: a toast when it worked, a message under the title when it failed
  async function run(action: () => Promise<unknown>, success: string) {
    setError('')
    try {
      await action()
      toast.success(success)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('Có lỗi xảy ra'))
    }
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // so choosing the same file again still triggers onChange
    if (file) run(() => upload.mutateAsync(file), t('Đã tải ảnh lên'))
  }

  const images = product.images ?? []

  return (
    <section className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">{t('Ảnh sản phẩm ({{total}})', { total: images.length })}</h2>
        <label className="cursor-pointer rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium hover:bg-brand-700 text-white">
          {upload.isPending ? t('Đang tải lên...') : t('+ Tải ảnh lên')}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFile}
            disabled={upload.isPending}
            className="hidden"
          />
        </label>
      </div>
      <p className="text-xs text-slate-500">{t('JPG, PNG hoặc WebP, tối đa 2MB.')}</p>
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {images.map((image) => {
          const isThumbnail = image.url === product.thumbnailUrl
          return (
            <li key={image.id} className="space-y-1 text-xs">
              <img
                src={image.url}
                alt=""
                className={`aspect-square w-full rounded-lg bg-slate-100 object-cover ${isThumbnail ? 'ring-2 ring-brand-600' : ''}`}
              />
              {isThumbnail ? (
                <p className="font-medium text-brand-600">{t('Ảnh đại diện')}</p>
              ) : (
                <button
                  type="button"
                  onClick={() => run(() => updateProduct.mutateAsync({ thumbnailUrl: image.url }), t('Đã đổi ảnh đại diện sản phẩm'))}
                  className="text-brand-600 underline"
                >
                  {t('Đặt làm ảnh đại diện')}
                </button>
              )}
              <button
                type="button"
                onClick={() => window.confirm(t('Xoá ảnh này?')) && run(() => deleteImage.mutateAsync(image.id), t('Đã xoá ảnh'))}
                className="ml-3 text-red-600 underline"
              >
                {t('Xoá')}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
