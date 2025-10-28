import { ButtonHTMLAttributes } from 'react';
import { clsx } from 'clsx';

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary';
};

export function Button({ variant = 'primary', className, ...props }: ButtonProps) {
  const base = 'inline-flex items-center justify-center rounded border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 shadow-none';
  const styles = variant === 'primary' ? 'bg-sky-600 text-white hover:bg-sky-700' : 'bg-white text-slate-900 border-slate-200 hover:bg-slate-50';

  return <button className={clsx(base, styles, className)} {...props} />;
}
