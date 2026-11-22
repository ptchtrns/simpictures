import Link from 'next/link';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils/cn';

export const LabelDiv = ({
  text,
  className,
  ...rest
}: {
  text: string;
  className?: string;
}) => {
  return (
    <div
      className={cn(
        'inline-block px-2.5 py-0.5 bg-sp-blue-400 text-white rounded-full font-normal! mr-1 mb-1 text-sm truncate max-w-full',
        className,
      )}
      {...rest}
    >
      {text}
    </div>
  );
};

export const LabelButton = ({
  text,
  className,
  children,
  type = 'button',
  ...rest
}: ComponentProps<'button'> & {
  text: string;
}) => {
  return (
    <button
      type={type}
      className={cn(
        'inline-block px-2.5 py-0.5 bg-sp-blue-400 text-white rounded-full font-normal! mr-1 mb-1 text-sm truncate max-w-full',
        className,
      )}
      {...rest}
    >
      {text}
      {children}
    </button>
  );
};

export const LabelLink = ({
  text,
  className,
  href,
  ...rest
}: {
  text: string;
  className?: string;
  href: string;
}) => {
  return (
    <Link
      className={cn(
        'inline-block px-2.5 py-0.5 bg-sp-blue-400 text-white rounded-full font-normal! mr-1 mb-1 text-sm truncate max-w-full',
        className,
      )}
      href={href}
      {...rest}
    >
      {text}
    </Link>
  );
};
