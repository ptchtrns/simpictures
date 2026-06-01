import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';

export default function FormMessage({
  children,
  className,
  type = 'error',
  id,
}: {
  children?: React.ReactNode;
  className?: string;
  type?: 'error' | 'success';
  id?: string;
}) {
  const color = type == 'error' ? 'text-sp-red-400' : 'text-sp-green-400';
  return (
    <p
      id={id}
      role={type === 'error' ? 'alert' : undefined}
      aria-live={type === 'error' ? 'assertive' : 'polite'}
      className={twMerge(clsx(color, className))}
    >
      {children}
    </p>
  );
}
