import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './api.ts'
import type { AddressFormValues } from './schemas/address.ts'
import type { Address } from './types.ts'

// Address book of the logged-in user (routes /addresses of the API, all need a token).
// The key starts with 'addresses': logout removes it (PRIVATE_QUERY_KEYS in AuthProvider).

// Same limit as the server (MAX_ADDRESSES in addresses.service.ts)
export const MAX_ADDRESSES = 5

const ADDRESSES_KEY = ['addresses']

// Default address first, then newest first (the server sorts them)
export function useMyAddresses() {
  return useQuery({
    queryKey: ADDRESSES_KEY,
    queryFn: () => api<Address[]>('/addresses'),
  })
}

// Every change can move the "default" flag to another row: read the whole list again
function useInvalidateAddresses() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: ADDRESSES_KEY })
}

// One mutation for both forms: no `address` = add, an `address` = edit it
export function useSaveAddress() {
  const invalidate = useInvalidateAddresses()
  return useMutation({
    mutationFn: async ({ address, values }: { address?: Address; values: AddressFormValues }) => {
      if (!address) return api<Address>('/addresses', { method: 'POST', body: values })

      // PATCH /addresses/:id refuses isDefault (it has its own route), so leave it out
      const { isDefault, ...fields } = values
      const saved = await api<Address>(`/addresses/${address.id}`, { method: 'PATCH', body: fields })
      if (isDefault && !address.isDefault) {
        return api<Address>(`/addresses/${address.id}/default`, { method: 'PATCH' })
      }
      return saved
    },
    onSuccess: invalidate,
  })
}

export function useSetDefaultAddress() {
  const invalidate = useInvalidateAddresses()
  return useMutation({
    mutationFn: (id: number) => api<Address>(`/addresses/${id}/default`, { method: 'PATCH' }),
    onSuccess: invalidate,
  })
}

export function useDeleteAddress() {
  const invalidate = useInvalidateAddresses()
  return useMutation({
    mutationFn: (id: number) => api<void>(`/addresses/${id}`, { method: 'DELETE' }),
    onSuccess: invalidate,
  })
}
