import { ReactNode } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleQuestion } from '@fortawesome/free-solid-svg-icons';
import Tooltip from './Tooltip';
import { cn } from '@/lib/utils/cn';

const FormGroup = ({
  children,
  title,
  hint,
  className,
}: {
  children: ReactNode;
  title: string;
  hint?: string;
  className?: string;
}) => {
  return (
    <fieldset
      className={cn(
        'relative min-w-0 border border-sp-gray-200 dark:border-sp-gray-500 rounded-xl mt-1',
        className,
      )}
    >
      <legend className="px-2 font-bold">
        {title}
        {hint && (
          <Tooltip content={hint}>
            <FontAwesomeIcon
              icon={faCircleQuestion}
              className="ml-1.5 cursor-help"
              tabIndex={0}
              aria-label={hint}
            />
          </Tooltip>
        )}
      </legend>
      {children}
    </fieldset>
  );
};

export default FormGroup;
