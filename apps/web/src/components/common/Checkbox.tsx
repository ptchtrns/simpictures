'use client';

import { ReactNode, Ref, useState } from 'react';
import FormMessage from './FormMessage';
import { twMerge } from 'tailwind-merge';
import clsx from 'clsx';

export default function StyledCheckbox({
  children,
  checked = false,
  id,
  name,
  onChange,
  message,
  className,
  required = false,
  disabled,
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
  ref?: Ref<HTMLInputElement>;
}) {
  const [isChecked, setIsChecked] = useState<boolean>(checked);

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
          required={required}
          disabled={disabled}
          ref={ref}
          aria-describedby={message ? `${id}-error` : undefined}
        />
        <span
          className={twMerge(
            clsx(
              'relative w-6 h-6 mr-3 shrink-0 rounded-lg border transition-colors flex items-center justify-center',
              'peer-focus-visible:ring-2 peer-focus-visible:ring-sp-blue-400 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-sp-gray-100 dark:peer-focus-visible:ring-offset-sp-gray-900',
              'peer-disabled:opacity-50 peer-disabled:cursor-not-allowed',
              {
                'border-sp-blue-500 bg-sp-blue-400': isChecked,
                'border-sp-red-400 hover:border-sp-red-400':
                  !isChecked && message,
                'border-sp-gray-200 dark:border-sp-gray-600':
                  !isChecked && !message,
              },
            ),
          )}
        >
          {isChecked && (
            <svg className="w-4 h-4 text-white" viewBox="0 0 16 16" fill="none">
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
        </span>
      </label>
      <FormMessage id={message ? `${id}-error` : undefined}>
        {message}
      </FormMessage>
    </div>
  );
}
