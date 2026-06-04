import { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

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
    <fieldset
      className={cn(
        'relative border border-sp-gray-200 dark:border-sp-gray-500 rounded-xl mt-1',
        className,
      )}
    >
      <legend className="ml-2 px-2 font-bold">{title}</legend>
      {children}
    </fieldset>
  );
};

export default FormGroup;
