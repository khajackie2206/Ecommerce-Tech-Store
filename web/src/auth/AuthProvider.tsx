import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { api, setUnauthorizedHandler, TOKEN_KEY } from '../lib/api.ts'
import type { AuthResponse, User } from '../lib/types.ts'
import { AuthContext, type AuthState, type RegisterInput } from './auth-context.ts'

// First part of the queryKey of every cached query that holds personal data
const PRIVATE_QUERY_KEYS = ['me', 'orders', 'order', 'addresses', 'admin']

// Forget everything that belongs to the logged-in user, so the next person
// on this browser never sees the previous user's orders from the cache
function forgetUserData(queryClient: QueryClient) {
  for (const key of PRIVATE_QUERY_KEYS) queryClient.removeQueries({ queryKey: [key] })
}

export default function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  // Survives a page reload: the token saved at the last login
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY))

  // Who is logged in? Only asked when there is a token.
  const me = useQuery({
    queryKey: ['me'],
    queryFn: () => api<User>('/auth/me'),
    enabled: token !== null,
    staleTime: Infinity, // the profile does not change by itself
    retry: false,
  })

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY)
    setToken(null)
    forgetUserData(queryClient)
  }

  // lib/api.ts calls this when the API answers 401 to a request that carried our token
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setToken(null)
      forgetUserData(queryClient)
    })
  }, [queryClient])

  function saveSession(response: AuthResponse) {
    localStorage.setItem(TOKEN_KEY, response.accessToken)
    // We already have the user from the response: put it in the cache, no extra request
    queryClient.setQueryData(['me'], response.user)
    setToken(response.accessToken)
  }

  const value: AuthState = {
    user: token ? (me.data ?? null) : null,
    isLoading: token !== null && me.isPending,
    login: async (email, password) => {
      saveSession(await api<AuthResponse>('/auth/login', { method: 'POST', body: { email, password } }))
    },
    register: async (input: RegisterInput) => {
      saveSession(await api<AuthResponse>('/auth/register', { method: 'POST', body: input }))
    },
    logout: clearSession,
    updateUser: (user) => queryClient.setQueryData(['me'], user),
  }

  return <AuthContext value={value}>{children}</AuthContext>
}
