import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import FormErrors from '../components/FormErrors.tsx'
import { ApiError } from '../lib/api.ts'
import { useCreateProduct } from './admin-products.ts'
import ProductFields from './ProductFields.tsx'
import { EMPTY_PRODUCT, EMPTY_VARIANT, toProductInput, toVariantInput } from './product-form.ts'
import VariantFields from './VariantFields.tsx'

// /admin/san-pham/moi: the product and its first variants, sent in ONE request
export default function AdminProductCreatePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const createProduct = useCreateProduct()
  const [product, setProduct] = useState(EMPTY_PRODUCT)
  const [variants, setVariants] = useState([EMPTY_VARIANT])
  const [errors, setErrors] = useState<string[]>([])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!product.categoryId || !product.brandId) {
      setErrors([t('Chọn danh mục và hãng')])
      return
    }
    setErrors([])
    try {
      const created = await createProduct.mutateAsync({
        ...toProductInput(product),
        variants: variants.map(toVariantInput),
      })
      // Continue on the edit page: images can only be added once the product exists
      navigate(`/admin/san-pham/${created.id}`, { replace: true })
      toast.success(t('Đã tạo sản phẩm, giờ có thể thêm ảnh'))
    } catch (error) {
      setErrors(error instanceof ApiError ? error.messages : [t('Có lỗi xảy ra')])
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{t('Thêm sản phẩm')}</h1>
        <Link to="/admin/san-pham" className="text-sm text-brand-600 hover:underline">
          ‹ {t('Danh sách')}
        </Link>
      </div>
      <FormErrors messages={errors} />

      <section className="rounded-xl bg-white p-4 shadow-sm">
        <ProductFields value={product} onChange={setProduct} autoSlug />
      </section>

      <section className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
        <h2 className="font-semibold">{t('Phiên bản (ít nhất một)')}</h2>
        {variants.map((variant, index) => (
          <div key={index} className="flex items-end gap-2 border-b border-slate-100 pb-3">
            <div className="flex-1">
              <VariantFields
                value={variant}
                onChange={(changed) => setVariants(variants.map((v, i) => (i === index ? changed : v)))}
              />
            </div>
            <button
              type="button"
              disabled={variants.length === 1}
              onClick={() => setVariants(variants.filter((_, i) => i !== index))}
              className="mb-1 text-sm text-red-600 disabled:opacity-30"
            >
              {t('Xoá')}
            </button>
          </div>
        ))}
        <button type="button" onClick={() => setVariants([...variants, EMPTY_VARIANT])} className="text-sm text-brand-600 underline">
          + {t('Thêm phiên bản')}
        </button>
      </section>

      <button
        type="submit"
        disabled={createProduct.isPending}
        className="rounded-lg bg-brand-600 px-6 py-2 font-semibold hover:bg-brand-700 disabled:opacity-50 text-white"
      >
        {createProduct.isPending ? t('Đang lưu...') : t('Tạo sản phẩm')}
      </button>
    </form>
  )
}
