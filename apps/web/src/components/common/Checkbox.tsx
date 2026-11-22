'use client';

import { ReactNode, Ref, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleQuestion } from '@fortawesome/free-solid-svg-icons';
import FormMessage from './FormMessage';
import Tooltip from './Tooltip';
import { cn } from '@/lib/utils/cn';

const StyledCheckbox = ({
  children,
  checked = false,
  id,
  name,
  onChange,
  message,
  className,
  required = false,
  disabled,
  hint,
  ref,
}: {
  children: ReactNode;
  checked?: boolean;
  id: string;
  name?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  message?: string;
  className?: string;
  required?: boolean;
  disabled?: boolean;
  hint?: string;
  ref?: Ref<HTMLInputElement>;
}) => {
  const [isChecked, setIsChecked] = useState<boolean>(checked);
  // Follows the prop when the parent changes it, e.g. a filter cleared
  // elsewhere, while still working without a parent keeping the state.
  const [lastChecked, setLastChecked] = useState(checked);
  if (checked !== lastChecked) {
    setLastChecked(checked);
    setIsChecked(checked);
  }

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setIsChecked(event.target.checked);
    if (onChange) onChange(event);
  };

  return (
    <div className={className}>
      <label className="flex items-start cursor-pointer mb-2">
        <input
          type="checkbox"
          checked={isChecked}
          id={id}
          name={name}
          onChange={handleChange}
          className="sr-only peer"
          disabled={disabled}
          ref={ref}
          aria-required={required}
          aria-invalid={!!message}
          aria-describedby={message ? `${id}-error` : undefined}
        />
        <span
          className={cn(
            'relative w-6 h-6 mr-3 shrink-0 rounded-lg border flex items-center justify-center',
            'peer-focus-visible:ring-2 peer-focus-visible:ring-sp-blue-400 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-sp-gray-100 dark:peer-focus-visible:ring-offset-sp-gray-900',
            'peer-disabled:opacity-50 peer-disabled:cursor-not-allowed',
            {
              'border-sp-blue-500 bg-sp-blue-400': isChecked,
              'border-sp-red-400 hover:border-sp-red-400':
                !isChecked && message,
              'border-sp-gray-200 dark:border-sp-gray-600':
                !isChecked && !message,
            },
          )}
        >
          {isChecked && (
            <svg
              className="size-4.5 text-white"
              viewBox="0 0 16 16"
              fill="none"
            >
              <path
                d="M12.207 4.793a1 1 0 00-1.414-1.414l-4.586 4.586-1.793-1.793a1 1 0 00-1.414 1.414l2.5 2.5a1 1 0 001.414 0l5.293-5.293z"
                fill="currentColor"
              />
            </svg>
          )}
        </span>
        <span>
          {children}{' '}
          {required && (
            <>
              &nbsp;
              <span className="text-sp-red-400 dark:text-sp-red-400">*</span>
            </>
          )}
          {hint && (
            <Tooltip content={hint}>
              <FontAwesomeIcon
                icon={faCircleQuestion}
                className="ml-1.5 cursor-help"
                tabIndex={0}
                aria-label={hint}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
              />
            </Tooltip>
          )}
        </span>
      </label>
      <FormMessage id={message ? `${id}-error` : undefined}>
        {message}
      </FormMessage>
    </div>
  );
};

export default StyledCheckbox;
