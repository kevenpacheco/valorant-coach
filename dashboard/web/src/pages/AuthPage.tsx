import { useState, type FormEvent } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Footer } from '@/components/Footer';
import { Logo } from '@/components/Logo';
import { t } from '@/i18n';
import { errorText } from '@/lib/api';
import { useCredentialsMutation } from '@/lib/auth';

const MIN_PASSWORD_LENGTH = 8;

export function AuthPage({ kind }: { kind: 'login' | 'signup' }) {
  const mutation = useCredentialsMutation(kind);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const isSignup = kind === 'signup';

  const submit = (event: FormEvent) => {
    event.preventDefault();
    mutation.mutate({ email, password });
  };

  return (
    <div className="flex min-h-screen flex-col">
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <Logo className="mb-8" />
          <Card>
            <CardTitle className="text-2xl">{t(isSignup ? 'auth.signupTitle' : 'auth.loginTitle')}</CardTitle>
            {isSignup ? <CardDescription>{t('auth.signupIntro')}</CardDescription> : <div className="mb-5" />}
            <form onSubmit={submit} className="flex flex-col gap-4">
              <div>
                <Label htmlFor="email">{t('auth.email')}</Label>
                <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="password">{t('auth.password')}</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  required
                  minLength={isSignup ? MIN_PASSWORD_LENGTH : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                {isSignup && <p className="mt-1 text-xs text-muted">{t('auth.passwordHint', { min: MIN_PASSWORD_LENGTH })}</p>}
              </div>
              {mutation.error && <Alert>{errorText(mutation.error)}</Alert>}
              <Button type="submit" disabled={mutation.isPending}>
                {t(isSignup ? 'auth.signupSubmit' : 'auth.loginSubmit')}
              </Button>
            </form>
          </Card>
          {!isSignup && <p className="mt-4 text-xs text-muted">{t('auth.forgot')}</p>}
        </div>
      </div>
      <Footer />
    </div>
  );
}
