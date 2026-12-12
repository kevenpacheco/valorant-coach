'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/ui/password-input';
import { Footer } from '@/components/Footer';
import { Logo } from '@/components/Logo';
import { t } from '@/i18n';
import { errorText } from '@/lib/api';
import { useCredentialsMutation } from '@/lib/auth';

const MIN_PASSWORD_LENGTH = 8;

export function AuthPage({ kind }: { kind: 'login' | 'signup' }) {
  const router = useRouter();
  const mutation = useCredentialsMutation(kind);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [mismatch, setMismatch] = useState(false);
  const isSignup = kind === 'signup';

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (isSignup && password !== confirmation) {
      setMismatch(true);
      return;
    }
    mutation.mutate({ email, password }, { onSuccess: () => router.replace('/') });
  };

  return (
    <div className="flex min-h-screen flex-col">
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <Logo className="mb-8" />
          <Card>
            <CardTitle className="text-2xl leading-[29px]">{t(isSignup ? 'auth.signupTitle' : 'auth.loginTitle')}</CardTitle>
            {isSignup ? <CardDescription className="leading-[17px]">{t('auth.signupIntro')}</CardDescription> : <div className="mb-6" />}
            <form onSubmit={submit} className="flex flex-col gap-4">
              <div>
                <Label htmlFor="email">{t('auth.email')}</Label>
                <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="password">{t('auth.password')}</Label>
                <PasswordInput
                  id="password"
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  required
                  minLength={isSignup ? MIN_PASSWORD_LENGTH : undefined}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setMismatch(false);
                  }}
                />
                {isSignup && <p className="mt-1 text-xs leading-[17px] text-muted">{t('auth.passwordHint', { min: MIN_PASSWORD_LENGTH })}</p>}
              </div>
              {isSignup && (
                <div>
                  <Label htmlFor="confirm-password">{t('auth.confirmPassword')}</Label>
                  <PasswordInput
                    id="confirm-password"
                    autoComplete="new-password"
                    required
                    value={confirmation}
                    onChange={(e) => {
                      setConfirmation(e.target.value);
                      setMismatch(false);
                    }}
                  />
                </div>
              )}
              {mismatch && <Alert>{t('auth.passwordMismatch')}</Alert>}
              {mutation.error && !mismatch && <Alert>{errorText(mutation.error)}</Alert>}
              <Button type="submit" disabled={mutation.isPending}>
                {t(isSignup ? 'auth.signupSubmit' : 'auth.loginSubmit')}
              </Button>
            </form>
          </Card>
          {!isSignup && <p className="mt-4 text-xs leading-[16.5px] text-muted">{t('auth.forgot')}</p>}
        </div>
      </div>
      <Footer />
    </div>
  );
}
