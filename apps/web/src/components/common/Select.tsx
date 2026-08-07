'use client';

import { ChangeEvent, ReactNode, Ref } from 'react';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import {
  faAngleDown,
  faCircleQuestion,
} from '@fortawesome/free-solid-svg-icons'; // for select input
import FormMessage from './FormMessage';
import Tooltip from './Tooltip';
import { cn } from '@/lib/utils/cn';

const Select = ({
  children,
  name,
  value,
  onChange,
  className,
  label,
  hint,
  required = false,
  id,
  defaultValue,
  message,
  ref,
}: {
  children: ReactNode;
  name?: string;
  value?: string;
  onChange?: (e: ChangeEvent<HTMLSelectElement>) => void;
  className?: string;
  label?: string;
  hint?: string;
  required?: boolean;
  id?: string;
  defaultValue?: string;
  message?: string;
  ref?: Ref<HTMLSelectElement>;
}) => {
  const handleSelectChange = (e: ChangeEvent<HTMLSelectElement>) => {
    if (onChange) onChange(e);
  };

  return (
    <div>
      {label && (
        <label htmlFor={id} className="block mb-2">
          {label}
          {required && (
            <>
              &nbsp;
              <span className="dark:text-sp-red-400 text-sp-red-400">*</span>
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
        </label>
      )}
      <div className={`relative ${className}`}>
        <select
          ref={ref}
          id={id}
          name={name}
          className={cn(
            'appearance-none w-full pl-3 pr-3 py-1.75 rounded-xl outline-hidden',
            'border border-sp-gray-200 dark:border-sp-gray-600',
            'focus:border-sp-gray-300 dark:focus:border-sp-gray-400',
            'bg-sp-gray-100 dark:bg-sp-gray-800',
            'dark:text-sp-gray-200',
            message &&
              'border-sp-red-400! hover:border-sp-red-400! focus:border-sp-red-400!',
            className,
          )}
          onChange={handleSelectChange}
          value={value}
          defaultValue={defaultValue}
          aria-invalid={!!message}
          aria-describedby={message && id ? `${id}-error` : undefined}
        >
          {children}
        </select>
        <FontAwesomeIcon
          aria-hidden="true"
          icon={faAngleDown}
          className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none"
          color="#5E5E5E"
        />
      </div>
      {message && (
        <FormMessage id={id ? `${id}-error` : undefined}>{message}</FormMessage>
      )}
    </div>
  );
};

export default Select;
