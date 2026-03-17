import clsx from 'clsx';
import { ReactNode } from 'react';
import { twMerge } from 'tailwind-merge';

const FormGroup = ({
  children,
  title,
  className,
}: {
  children: ReactNode;
  title: string;
  className?: string;
}) => {
  return (
    <div
      className={twMerge(
        clsx(
          'relative border border-sp-gray-200 dark:border-sp-gray-500 rounded-xl mt-1',
          className,
        ),
      )}
    >
      <span className="absolute bg-white dark:bg-sp-gray-700 px-2 left-2 -top-3.5 font-bold">
        {title}
      </span>
      {children}
    </div>
  );
};

export default FormGroup;
