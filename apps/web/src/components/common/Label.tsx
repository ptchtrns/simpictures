import Link from 'next/link';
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
  ...rest
}: {
  text: string;
  className?: string;
}) => {
  return (
    <button
      className={cn(
        'inline-block px-2.5 py-0.5 bg-sp-blue-400 text-white rounded-full font-normal! mr-1 mb-1 text-sm truncate max-w-full',
        className,
      )}
      {...rest}
    >
      {text}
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
