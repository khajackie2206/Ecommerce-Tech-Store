import { z } from 'zod'
import { tk } from '../../i18n/tk.ts'

// Rules of the admin banner form: the same limits as the server (CreateBannerDto).
// Messages are translation keys (tk), rendered with t(message).

// Same patterns as the server: /uploads/..., /images/... or a full http(s) URL
const IMAGE_URL = /^(https?:\/\/\S+|\/(uploads|images)\/\S+)$/
// Empty (no link), a path inside the site, or a full http(s) URL
const LINK_URL = /^$|^(\/\S*|https?:\/\/\S+)$/

// Optional text: "" is allowed and is sent as null
const optionalText = (max: number, message: string) => z.string().trim().max(max, { error: message })

export const bannerSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, { error: tk('Tiêu đề không được để trống') })
      .max(150, { error: tk('Tiêu đề tối đa 150 ký tự') }),
    titleEn: optionalText(150, tk('Tiêu đề tiếng Anh tối đa 150 ký tự')),
    subtitle: optionalText(300, tk('Mô tả tối đa 300 ký tự')),
    subtitleEn: optionalText(300, tk('Mô tả tiếng Anh tối đa 300 ký tự')),
    buttonText: optionalText(50, tk('Chữ trên nút tối đa 50 ký tự')),
    buttonTextEn: optionalText(50, tk('Chữ trên nút (tiếng Anh) tối đa 50 ký tự')),
    imageUrl: z
      .string()
      .trim()
      // abort: stop here when empty. Zod 4 otherwise runs the next checks too, and
      // the regex message would replace this clearer one.
      .min(1, { error: tk('Hãy tải ảnh lên hoặc nhập đường dẫn ảnh'), abort: true })
      .max(500, { error: tk('Đường dẫn ảnh tối đa 500 ký tự') })
      .regex(IMAGE_URL, { error: tk('Ảnh banner không hợp lệ') }),
    linkUrl: z
      .string()
      .trim()
      .max(500, { error: tk('Liên kết tối đa 500 ký tự') })
      .regex(LINK_URL, { error: tk('Liên kết phải bắt đầu bằng / hoặc http(s)://') }),
    showText: z.boolean(),
    // <input type="number"> registered with valueAsNumber: an empty input gives NaN,
    // which z.number() refuses with this message
    sortOrder: z
      .number({ error: tk('Thứ tự phải là số nguyên') })
      .int({ error: tk('Thứ tự phải là số nguyên') })
      .min(0, { error: tk('Thứ tự không được âm') }),
    isActive: z.boolean(),
    // null = no limit (starts now / never ends). The DateTimeField gives Date objects.
    startsAt: z.date().nullable(),
    endsAt: z.date().nullable(),
  })
  // A rule about TWO fields goes on the object. path: the message shows under endsAt.
  .refine((banner) => !banner.startsAt || !banner.endsAt || banner.endsAt > banner.startsAt, {
    path: ['endsAt'],
    error: tk('Ngày kết thúc phải sau ngày bắt đầu'),
    // By default Zod skips this check while another field has the wrong TYPE (an emptied
    // "order" input gives NaN, not a number), so the date error would only appear after
    // fixing that one. `when` runs it as soon as the two dates themselves are valid.
    // (A too-short text does not block it: that kind of issue lets checks continue.)
    when: ({ value }) => {
      const dates = value as { startsAt?: unknown; endsAt?: unknown }
      return isDateOrNull(dates.startsAt) && isDateOrNull(dates.endsAt)
    },
  })

function isDateOrNull(value: unknown): boolean {
  return value === null || value instanceof Date
}

export type BannerFormValues = z.infer<typeof bannerSchema>
