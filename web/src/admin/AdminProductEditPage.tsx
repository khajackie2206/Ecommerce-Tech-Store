import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import ErrorBox from '../components/ErrorBox.tsx'
import FormErrors from '../components/FormErrors.tsx'
import { ApiError } from '../lib/api.ts'
import type { AdminProduct } from '../lib/types.ts'
import NotFoundPage from '../pages/NotFoundPage.tsx'
import { useAddVariant, useAdminProduct, useDeleteProduct, useUpdateProduct } from './admin-products.ts'
import ProductFields from './ProductFields.tsx'
import ProductImages from './ProductImages.tsx'
import { EMPTY_VARIANT, fromProduct, toProductInput, toVariantInput } from './product-form.ts'
import VariantFields from './VariantFields.tsx'
import VariantRow from './VariantRow.tsx'

// /admin/san-pham/:id
export default function AdminProductEditPage() {
  const id = Number(useParams().id)
  const { data: product, isPending, isError, error, refetch } = useAdminProduct(id)

  if (isPending) return <div className="h-96 animate-pulse rounded-xl bg-slate-200" />
  if (isError) {
    if (error instanceof ApiError && error.status === 404) return <NotFoundPage />
    return <ErrorBox error={error} onRetry={() => refetch()} />
  }
  // key: a fresh editor (fresh form state) for each product
  return <ProductEditor key={product.id} product={product} />
}

function ProductEditor({ product }: { product: AdminProduct }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const updateProduct = useUpdateProduct(product.id)
  const addVariant = useAddVariant(product.id)
  const deleteProduct = useDeleteProduct()

  // The form starts from the saved product; later refetches do not overwrite what is being typed
  const [form, setForm] = useState(() => fromProduct(product))
  const [formErrors, setFormErrors] = useState<string[]>([])
  const [newVariant, setNewVariant] = useState(EMPTY_VARIANT)
  const [variantErrors, setVariantErrors] = useState<string[]>([])
  const [deleteError, setDeleteError] = useState('')

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormErrors([])
    try {
      await updateProduct.mutateAsync(toProductInput(form))
      toast.success(t('Đã lưu'))
    } catch (error) {
      setFormErrors(error instanceof ApiError ? error.messages : [t('Có lỗi xảy ra')])
    }
  }

  async function saveNewVariant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setVariantErrors([])
    try {
      await addVariant.mutateAsync(toVariantInput(newVariant))
      setNewVariant(EMPTY_VARIANT)
      toast.success(t('Đã thêm phiên bản'))
    } catch (error) {
      setVariantErrors(error instanceof ApiError ? error.messages : [t('Có lỗi xảy ra')])
    }
  }

  async function handleDelete() {
    const question = t('Xoá hẳn "{{name}}"? Sản phẩm đã có người mua thì không xoá được, hãy ẩn nó.', {
      name: product.name,
    })
    if (!window.confirm(question)) return
    setDeleteError('')
    try {
      await deleteProduct.mutateAsync(product.id)
      navigate('/admin/san-pham', { replace: true })
      // The toast lives outside the pages (see main.tsx), so it is still shown on the list page
      toast.success(t('Đã xoá sản phẩm'))
    } catch (error) {
      setDeleteError(error instanceof ApiError ? error.message : t('Có lỗi xảy ra'))
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold">{product.name}</h1>
        <div className="flex gap-4 text-sm">
          {product.isActive && (
            <Link to={`/san-pham/${product.slug}`} className="text-brand-600 hover:underline">
              {t('Xem trên cửa hàng')} ↗
            </Link>
          )}
          <Link to="/admin/san-pham" className="text-brand-600 hover:underline">
            ‹ {t('Danh sách')}
          </Link>
        </div>
      </div>

      <form onSubmit={saveProduct} noValidate className="space-y-4 rounded-xl bg-white p-4 shadow-sm">
        <h2 className="font-semibold">{t('Thông tin sản phẩm')}</h2>
        <FormErrors messages={formErrors} />
        <ProductFields value={form} onChange={setForm} />
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={updateProduct.isPending}
            className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold hover:bg-brand-700 disabled:opacity-50 text-white"
          >
            {t('Lưu thông tin')}
          </button>
        </div>
      </form>

      <section className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
        <h2 className="font-semibold">{t('Phiên bản')}</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-slate-500">
              <tr>
                <th className="p-2">SKU</th>
                <th className="p-2">{t('Tên')}</th>
                <th className="p-2">{t('Giá')}</th>
                <th className="p-2">{t('Giá KM')}</th>
                <th className="p-2">{t('Tồn kho')}</th>
                <th className="p-2">{t('Đang bán')}</th>
                <th className="p-2" />
              </tr>
            </thead>
            <tbody>
              {product.variants.map((variant) => (
                <VariantRow key={variant.id} productId={product.id} variant={variant} />
              ))}
            </tbody>
          </table>
        </div>

        <form onSubmit={saveNewVariant} noValidate className="space-y-2 border-t border-slate-200 pt-3">
          <h3 className="text-sm font-medium">{t('Thêm phiên bản')}</h3>
          <FormErrors messages={variantErrors} />
          <VariantFields value={newVariant} onChange={setNewVariant} />
          <button
            type="submit"
            disabled={addVariant.isPending}
            className="rounded-lg border border-brand-600 px-4 py-1.5 text-sm font-medium text-brand-700 disabled:opacity-50"
          >
            {t('Thêm phiên bản')}
          </button>
        </form>
      </section>

      <ProductImages product={product} />

      <section className="rounded-xl border border-red-200 bg-white p-4">
        <h2 className="font-semibold text-red-700">{t('Xoá sản phẩm')}</h2>
        <p className="mt-1 text-sm text-slate-500">
          {t('Chỉ xoá được sản phẩm chưa ai đặt mua. Muốn ngừng bán, bỏ chọn "Đang bán" ở trên.')}
        </p>
        {deleteError && (
          <p role="alert" className="mt-2 text-sm text-red-700">
            {deleteError}
          </p>
        )}
        <button
          type="button"
          onClick={handleDelete}
          className="mt-3 rounded-lg border border-red-300 px-4 py-1.5 text-sm text-red-600 hover:bg-red-50"
        >
          {t('Xoá sản phẩm')}
        </button>
      </section>
    </div>
  )
}
