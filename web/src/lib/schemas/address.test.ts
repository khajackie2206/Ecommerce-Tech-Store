import { addressSchema } from './address.ts'

const valid = {
  recipientName: 'Trần Thị Bình',
  phone: '0901234567',
  addressLine: '12 Nguyễn Huệ, Quận 1, TP.HCM',
  isDefault: false,
}

// The messages of the failed fields, e.g. { phone: ['Số điện thoại phải ...'] }
function errorsOf(input: object) {
  const result = addressSchema.safeParse(input)
  return result.success ? {} : byField(result.error.issues)
}
function byField(issues: { path: PropertyKey[]; message: string }[]) {
  const out: Record<string, string[]> = {}
  for (const issue of issues) (out[String(issue.path[0])] ??= []).push(issue.message)
  return out
}

describe('addressSchema', () => {
  it('accepts a valid address', () => {
    expect(addressSchema.safeParse(valid).success).toBe(true)
  })

  it('trims spaces before checking, and returns the trimmed values', () => {
    const result = addressSchema.parse({ ...valid, recipientName: '  Bình  ', phone: ' 0901234567 ' })
    expect(result.recipientName).toBe('Bình')
    expect(result.phone).toBe('0901234567')
  })

  it('refuses a name made only of spaces', () => {
    expect(errorsOf({ ...valid, recipientName: '     ' })).toEqual({
      recipientName: ['Tên người nhận tối thiểu 2 ký tự'],
    })
  })

  it.each(['090123456', '09012345678', '+84901234567', '1901234567', '09012abcde'])(
    'refuses the phone number %s',
    (phone) => {
      expect(errorsOf({ ...valid, phone })).toHaveProperty('phone')
    },
  )

  it('refuses an address shorter than 10 or longer than 500 characters', () => {
    expect(errorsOf({ ...valid, addressLine: 'Quận 1' })).toHaveProperty('addressLine')
    expect(errorsOf({ ...valid, addressLine: 'a'.repeat(501) })).toHaveProperty('addressLine')
  })

  it('reports every wrong field at once', () => {
    expect(Object.keys(errorsOf({ recipientName: '', phone: '', addressLine: '', isDefault: false }))).toEqual([
      'recipientName',
      'phone',
      'addressLine',
    ])
  })
})
