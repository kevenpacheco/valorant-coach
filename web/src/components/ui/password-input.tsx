import { Eye, EyeOff } from 'lucide-react';
import { useState, type InputHTMLAttributes } from 'react';
import { Input } from '@/components/ui/input';
import { t } from '@/i18n';
import { cn } from '@/lib/utils';

/** Campo de senha com o olho para mostrar o que foi digitado. */
export function PasswordInput({ className, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <div className="relative">
      <Input {...props} type={visible ? 'text' : 'password'} className={cn('pr-10', className)} />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={t(visible ? 'auth.hidePassword' : 'auth.showPassword')}
        className="focus-visible:outline-offset-[-2px] absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted hover:text-bone"
      >
        <Icon className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}
