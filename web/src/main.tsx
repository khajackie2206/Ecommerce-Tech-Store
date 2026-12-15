import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { LucideProvider } from 'lucide-react'
import { Toaster } from 'sonner'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
// Sets up translations before the first render
import './i18n/index.ts'
import App from './App.tsx'
import LanguageRoot from './i18n/LanguageRoot.tsx'
import AuthProvider from './auth/AuthProvider.tsx'
import CartProvider from './cart/CartProvider.tsx'
import { ApiError } from './lib/api.ts'

// Cache + request manager shared by the whole app
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Data counts as fresh for 30s: switching pages back and forth reuses it
      staleTime: 30_000,
      // Retry network/server errors once, never 4xx (a 404 will not fix itself)
      retry: (failureCount, error) =>
        !(error instanceof ApiError && error.status >= 400 && error.status < 500) &&
        failureCount < 1,
      refetchOnWindowFocus: false,
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      {/* Who is logged in: available to every component through useAuth() */}
      <AuthProvider>
        {/* The cart: available everywhere through useCart() */}
        <CartProvider>
          {/* Lets every component read and change the URL (<Link>, useParams, useNavigate...) */}
          <BrowserRouter>
            {/* Re-renders the whole app in the new language when the user switches */}
            <LanguageRoot>
              {/* Default look of every lucide icon: 20px, slightly thinner lines than lucide's 2.
                  A className such as "size-4" still overrides the size where needed. */}
              <LucideProvider size={20} strokeWidth={1.8}>
                <App />
              </LucideProvider>
            </LanguageRoot>
            {/* Where toast() messages appear. Placed outside the pages, so a toast survives
                navigation (e.g. "Đã xoá sản phẩm" still shows on the list page).
                Top right (the chat button already sits in the bottom right corner), pushed below
                the cart button so it never hides the cart count that just went up.
                On phones the header wraps onto more rows: the cart ends 96px from the top. */}
            <Toaster position="top-right" offset={{ top: 72 }} mobileOffset={{ top: 104 }} richColors closeButton />
          </BrowserRouter>
        </CartProvider>
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
)
