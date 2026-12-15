import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api.ts'
import type { Banner, BannerInput } from '../lib/types.ts'

// Hooks for /api/v1/admin/banners (admin token needed).
// Keys start with 'admin': logout removes them (PRIVATE_QUERY_KEYS in AuthProvider).

export function useAdminBanners() {
  return useQuery({
    queryKey: ['admin', 'banners'],
    queryFn: () => api<Banner[]>('/admin/banners'),
  })
}

export function useAdminBanner(id: number) {
  return useQuery({
    queryKey: ['admin', 'banner', id],
    queryFn: () => api<Banner>(`/admin/banners/${id}`),
  })
}

// After any change: the admin list AND the home page slider may show old data
function useRefreshBanners() {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'banners'] })
    queryClient.invalidateQueries({ queryKey: ['admin', 'banner'] })
    queryClient.invalidateQueries({ queryKey: ['banners'] })
  }
}

export function useCreateBanner() {
  const refresh = useRefreshBanners()
  return useMutation({
    mutationFn: (input: BannerInput) => api<Banner>('/admin/banners', { method: 'POST', body: input }),
    onSuccess: refresh,
  })
}

export function useUpdateBanner() {
  const refresh = useRefreshBanners()
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: Partial<BannerInput> }) =>
      api<Banner>(`/admin/banners/${id}`, { method: 'PATCH', body: input }),
    onSuccess: refresh,
  })
}

export function useDeleteBanner() {
  const refresh = useRefreshBanners()
  return useMutation({
    mutationFn: (id: number) => api<void>(`/admin/banners/${id}`, { method: 'DELETE' }),
    onSuccess: refresh,
  })
}

// Upload a picture first, then save its URL in the banner (POST /admin/banners/image)
export function useUploadBannerImage() {
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData()
      form.append('file', file)
      return api<{ url: string }>('/admin/banners/image', { method: 'POST', body: form })
    },
  })
}
