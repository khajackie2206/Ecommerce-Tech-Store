import { z } from 'zod'
import { tk } from '../../i18n/tk.ts'

// Rules of the address form. Same limits as the server (CreateAddressDto), so most
// mistakes are caught here without a request; the server checks again anyway.
// Messages are translation keys (tk): the form renders them with t(message).
export const addressSchema = z.object({
  // .trim() runs BEFORE .min(): "   " becomes "" and fails, and the trimmed value is
  // what handleSubmit receives
  recipientName: z
    .string()
    .trim()
    .min(2, { error: tk('Tên người nhận tối thiểu 2 ký tự') })
    .max(100, { error: tk('Tên người nhận tối đa 100 ký tự') }),
  phone: z
    .string()
    .trim()
    .regex(/^0\d{9}$/, { error: tk('Số điện thoại phải gồm 10 số, bắt đầu bằng 0') }),
  addressLine: z
    .string()
    .trim()
    .min(10, { error: tk('Địa chỉ tối thiểu 10 ký tự') })
    .max(500, { error: tk('Địa chỉ tối đa 500 ký tự') }),
  isDefault: z.boolean(),
})

// The TypeScript type comes from the schema: one source of truth, no type written by hand
export type AddressFormValues = z.infer<typeof addressSchema>
