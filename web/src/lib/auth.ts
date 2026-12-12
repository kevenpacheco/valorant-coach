import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api.ts';
import type { AuthState, User } from './types.ts';

export const authKey = ['auth', 'state'] as const;

export function useAuthState() {
  return useQuery({ queryKey: authKey, queryFn: () => api<AuthState>('GET', '/api/auth/state') });
}

export function useCredentialsMutation(kind: 'login' | 'signup') {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: { email: string; password: string }) => api<{ user: User }>('POST', `/api/auth/${kind}`, body),
    onSuccess: ({ user }) => client.setQueryData<AuthState>(authKey, { setupRequired: false, user }),
  });
}

export function useLogout() {
  const router = useRouter();
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api('POST', '/api/auth/logout'),
    onSuccess: () => {
      // clear() would also drop the auth query the route guard is watching.
      client.setQueryData<AuthState>(authKey, { setupRequired: false, user: null });
      client.removeQueries({ predicate: (query) => query.queryKey[0] !== authKey[0] });
      router.replace('/login');
    },
  });
}
