'use client';

import { ChangeEvent, FocusEventHandler, ForwardedRef, useState } from 'react';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleQuestion } from '@fortawesome/free-solid-svg-icons';
import FormMessage from './FormMessage';
import Tooltip from './Tooltip';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { cn } from '@/lib/utils/cn';

const Input = ({
  icon,
  className,
  type,
  placeholder,
  id,
  name,
  maxLength,
  defaultValue,
  value,
  onChange,
  autoComplete,
  required,
  disabled,
  message,
  onFocus,
  onBlur,
  label,
  hint,
  withCount = false,
  onKeyDown,
  inputMode,
  ref,
}: {
  icon: IconDefinition;
  className?: string;
  type: string;
  placeholder: string;
  id: string;
  name?: string;
  maxLength?: number;
  defaultValue?: string;
  value?: string;
  onChange?: (e: ChangeEvent<HTMLInputElement>) => void;
  autoComplete?: string;
  required?: boolean;
  disabled?: boolean;
  message?: string;
  onFocus?: FocusEventHandler<HTMLInputElement>;
  onBlur?: (event: React.FocusEvent<HTMLInputElement>) => void;
  label?: string;
  hint?: string;
  withCount?: boolean;
  onKeyDown?: React.KeyboardEventHandler;
  inputMode?:
    | 'search'
    | 'email'
    | 'tel'
    | 'text'
    | 'url'
    | 'none'
    | 'numeric'
    | 'decimal'
    | undefined;
  ref?: ForwardedRef<HTMLInputElement>;
}) => {
  const [inputValue, setInputValue] = useState(defaultValue);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);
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
      <div>
        <div className="block relative">
          <FontAwesomeIcon
            aria-hidden="true"
            icon={icon}
            className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none text-xs text-sp-gray-400"
          />
          <input
            ref={ref}
            className={cn(
              'pl-10 pr-3 py-1.75 w-full rounded-xl outline-hidden border',
              'bg-sp-gray-100 dark:bg-sp-gray-800',
              'border-sp-gray-200 dark:border-sp-gray-600',
              'focus:border-sp-gray-300 dark:focus:border-sp-gray-400',
              message && 'border-sp-red-600! focus:border-sp-red-400!',
              className,
            )}
            type={type}
            placeholder={placeholder}
            id={id}
            name={name}
            maxLength={maxLength}
            defaultValue={defaultValue}
            value={value}
            onChange={handleInputChange}
            autoComplete={autoComplete}
            disabled={disabled}
            onFocus={onFocus}
            onBlur={onBlur}
            onKeyDown={onKeyDown}
            inputMode={inputMode}
            aria-required={required}
            aria-invalid={!!message}
            aria-describedby={message ? `${id}-error` : undefined}
          />
          {withCount && (
            <div className="absolute right-2 bottom-2 text-xs text-sp-gray-500 dark:text-sp-gray-400">
              <span id="current">{inputValue?.length}</span>
              <span id="maximum">/{maxLength}</span>
            </div>
          )}
        </div>
        <FormMessage id={`${id}-error`}>{message}</FormMessage>
      </div>
    </div>
  );
};

Input.displayName = 'Input';

export default Input;
