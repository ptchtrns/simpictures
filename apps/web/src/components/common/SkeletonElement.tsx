import { HTMLAttributes, Ref } from 'react';
import { twMerge } from 'tailwind-merge';
import clsx from 'clsx';

interface SkeletonElementProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  bgVariant?: 'default' | 'alternative';
}

const SkeletonElement = ({
  className,
  bgVariant = 'default',
  ...rest
}: SkeletonElementProps) => {
  const bg =
    bgVariant == 'default'
      ? 'bg-sp-gray-300 dark:bg-sp-gray-500'
      : 'bg-sp-gray-100 dark:bg-sp-gray-800';
  return (
    <div
      className={twMerge(clsx('rounded-xl animate-pulse', bg, className))}
      aria-busy="true"
      {...rest}
    ></div>
  );
};

export default SkeletonElement;
