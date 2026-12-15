import { bannerSchema, type BannerFormValues } from './banner.ts'

// Vitest globals (describe, it, expect): see vitest.config.ts
const valid: BannerFormValues = {
  title: 'Flash sale cuối tuần',
  titleEn: '',
  subtitle: '',
  subtitleEn: '',
  buttonText: 'Mua ngay',
  buttonTextEn: '',
  imageUrl: '/images/banners/sale.jpg',
  linkUrl: '',
  showText: true,
  sortOrder: 0,
  isActive: true,
  startsAt: null,
  endsAt: null,
}

// { field: message } of every problem found
function errorsOf(input: Partial<BannerFormValues>): Record<string, string> {
  const result = bannerSchema.safeParse({ ...valid, ...input })
  if (result.success) return {}
  return Object.fromEntries(result.error.issues.map((issue) => [issue.path.join('.'), issue.message]))
}

describe('bannerSchema', () => {
  it('accepts a banner without dates (always shown)', () => {
    expect(errorsOf({})).toEqual({})
  })

  it('requires a title and a valid image URL', () => {
    expect(errorsOf({ title: '   ', imageUrl: '' })).toEqual({
      title: 'Tiêu đề không được để trống',
      imageUrl: 'Hãy tải ảnh lên hoặc nhập đường dẫn ảnh',
    })
    expect(errorsOf({ imageUrl: 'C:\\banner.jpg' })).toEqual({ imageUrl: 'Ảnh banner không hợp lệ' })
    expect(errorsOf({ imageUrl: 'https://cdn.example.com/a.jpg' })).toEqual({})
  })

  it('accepts an empty link, a site path or a full URL', () => {
    expect(errorsOf({ linkUrl: '/san-pham?category=laptop' })).toEqual({})
    expect(errorsOf({ linkUrl: 'https://example.com' })).toEqual({})
    expect(errorsOf({ linkUrl: 'san-pham' })).toEqual({ linkUrl: 'Liên kết phải bắt đầu bằng / hoặc http(s)://' })
  })

  it('refuses an empty or negative display order', () => {
    // An emptied <input type="number" /> with valueAsNumber gives NaN
    expect(errorsOf({ sortOrder: Number.NaN })).toEqual({ sortOrder: 'Thứ tự phải là số nguyên' })
    expect(errorsOf({ sortOrder: -1 })).toEqual({ sortOrder: 'Thứ tự không được âm' })
  })

  it('needs the end after the start, and shows the message under endsAt', () => {
    const startsAt = new Date(2026, 11, 20, 8, 0)
    expect(errorsOf({ startsAt, endsAt: new Date(2026, 11, 20, 8, 0) })).toEqual({
      endsAt: 'Ngày kết thúc phải sau ngày bắt đầu',
    })
    expect(errorsOf({ startsAt, endsAt: new Date(2026, 11, 19) })).toEqual({
      endsAt: 'Ngày kết thúc phải sau ngày bắt đầu',
    })
    expect(errorsOf({ startsAt, endsAt: new Date(2026, 11, 20, 8, 1) })).toEqual({})
    // Only one side: no limit on the other side
    expect(errorsOf({ startsAt })).toEqual({})
    expect(errorsOf({ endsAt: startsAt })).toEqual({})
  })

  it('reports the date error together with a wrong-type field (refine `when`)', () => {
    // NaN is an invalid_type issue: without `when`, Zod would skip the date check
    expect(
      errorsOf({ sortOrder: Number.NaN, startsAt: new Date(2026, 11, 20), endsAt: new Date(2026, 11, 1) }),
    ).toEqual({
      sortOrder: 'Thứ tự phải là số nguyên',
      endsAt: 'Ngày kết thúc phải sau ngày bắt đầu',
    })
  })

  it('trims the texts it returns', () => {
    const result = bannerSchema.parse({ ...valid, title: '  Sale  ', linkUrl: ' /sale ' })
    expect(result.title).toBe('Sale')
    expect(result.linkUrl).toBe('/sale')
  })
})
