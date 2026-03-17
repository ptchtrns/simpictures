import clsx from 'clsx';
import Link from 'next/link';
import { twMerge } from 'tailwind-merge';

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
      className={twMerge(
        clsx(
          'inline-block px-2.5 py-0.5 bg-sp-blue-400 text-white rounded-full font-normal! mr-1 mb-1 text-sm',
          className,
        ),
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
      className={twMerge(
        clsx(
          'inline-block px-2.5 py-0.5 bg-sp-blue-400 text-white rounded-full font-normal! mr-1 mb-1 text-sm',
          className,
        ),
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
      className={twMerge(
        clsx(
          'inline-block px-2.5 py-0.5 bg-sp-blue-400 text-white rounded-full font-normal! mr-1 mb-1 text-sm',
          className,
        ),
      )}
      href={href}
      {...rest}
    >
      {text}
    </Link>
  );
};
