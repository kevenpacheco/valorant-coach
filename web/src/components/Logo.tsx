import { APP_NAME } from '@/lib/app';

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <img src="/logo.svg" alt="" className="h-8 w-8" />
      <span className="font-display text-xl font-bold uppercase tracking-widest text-bone">{APP_NAME}</span>
    </span>
  );
}
