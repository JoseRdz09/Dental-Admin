import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { AdminApiError } from '../../../../lib/adminApi'
import { isSessionError } from './organizationQueries'

export function OrganizationsQueryProvider({ onSessionExpired }: { onSessionExpired: () => void }) {
  const [client] = useState(() => new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => {
        if (isSessionError(error)) onSessionExpired()
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (failureCount, error) => failureCount < 1 && (
          error instanceof TypeError || (error instanceof AdminApiError && error.status >= 500)
        ),
      },
      mutations: { retry: false, networkMode: 'always' },
    },
  }))

  return (
    <QueryClientProvider client={client}>
      <Outlet />
    </QueryClientProvider>
  )
}
