import { cva, type VariantProps } from 'class-variance-authority';
import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export const buttonVariants = cva(
  'chamfer-sm focus-visible:outline-offset-[-4px] inline-flex items-center justify-center gap-2 font-display text-sm font-medium uppercase tracking-wider transition-colors disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-brand text-ink hover:bg-brand-light focus-visible:outline-ink',
        secondary: 'bg-raised text-bone hover:bg-line focus-visible:outline-bone',
        ghost: 'text-muted hover:bg-raised hover:text-bone focus-visible:outline-bone',
      },
      size: {
        md: 'h-10 px-5',
        sm: 'h-8 px-3 text-xs',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export function Button({
  className,
  variant,
  size,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
