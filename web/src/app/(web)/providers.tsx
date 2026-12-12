'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { ApiError } from '@/lib/api';
import { authKey } from '@/lib/auth';
import type { AuthState } from '@/lib/types';

export function Providers({ children, initialAuth }: { children: ReactNode; initialAuth: AuthState }) {
  const [queryClient] = useState(() => {
    const client = new QueryClient({
      defaultOptions: {
        queries: {
          retry: (count, error) => !(error instanceof ApiError && error.status < 500 && error.status > 0) && count < 2,
          refetchOnWindowFocus: false,
        },
        mutations: {
          // An expired session makes the Shell send the user back to the login page.
          onError: (error) => {
            if (error instanceof ApiError && error.status === 401 && error.code === 'unauthenticated') {
              client.invalidateQueries({ queryKey: authKey });
            }
          },
        },
      },
    });
    client.setQueryData(authKey, initialAuth);
    return client;
  });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
