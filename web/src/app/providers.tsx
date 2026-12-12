'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { ApiError } from '@/lib/api';
import { authKey } from '@/lib/auth';

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: (count, error) => !(error instanceof ApiError && error.status < 500 && error.status > 0) && count < 2,
            refetchOnWindowFocus: false,
          },
          mutations: {
            // An expired session sends the user back to the login page.
            onError: (error) => {
              if (error instanceof ApiError && error.status === 401 && error.code === 'unauthenticated') {
                queryClient.invalidateQueries({ queryKey: authKey });
              }
            },
          },
        },
      }),
  );
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
