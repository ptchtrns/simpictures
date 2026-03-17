import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';

export default function FormMessage({
  children,
  className,
  type = 'error',
}: {
  children?: React.ReactNode;
  className?: string;
  type?: 'error' | 'success';
}) {
  const color = type == 'error' ? 'text-sp-red-400' : 'text-sp-green-400';
  return (
    <p aria-live="polite" className={twMerge(clsx(color, className))}>
      {children}
    </p>
  );
}
