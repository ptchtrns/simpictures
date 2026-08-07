'use client';

import { ChangeEvent, Ref } from 'react';

import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleQuestion } from '@fortawesome/free-solid-svg-icons';
import FormMessage from './FormMessage';
import Tooltip from './Tooltip';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { cn } from '@/lib/utils/cn';

const Textarea = ({
  icon,
  className,
  placeholder,
  rows,
  id,
  name,
  maxLength,
  defaultValue,
  onChange,
  onBlur,
  autoComplete,
  message,
  label,
  hint,
  required,
  withCount = false,
  ref,
}: {
  icon: IconDefinition;
  className?: string;
  placeholder: string;
  rows: number;
  id: string;
  name: string;
  maxLength?: number;
  defaultValue?: string;
  onChange?: (e: ChangeEvent<HTMLTextAreaElement>) => void;
  onBlur?: (event: React.FocusEvent<HTMLTextAreaElement>) => void;
  autoComplete?: string;
  message?: string;
  label?: string;
  hint?: string;
  required?: boolean;
  withCount?: boolean;
  ref?: Ref<HTMLTextAreaElement>;
}) => {
  const [inputValue, setInputValue] = useState(defaultValue);

  const handleTextAreaChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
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
      <div className={`block relative ${className}`}>
        <FontAwesomeIcon
          aria-hidden="true"
          icon={icon}
          className="absolute left-4 top-3.25 pointer-events-none text-xs text-sp-gray-400"
        />
        <textarea
          className={cn(
            'pl-10 pr-3 py-1.75 w-full min-h-18 overflow-auto rounded-xl outline-hidden',
            'border border-sp-gray-200 dark:border-sp-gray-600',
            'focus:border-sp-gray-300 dark:focus:border-sp-gray-400',
            'bg-sp-gray-100 dark:bg-sp-gray-800',
            'dark:text-sp-gray-200',
            message &&
              'border-sp-red-400! hover:border-sp-red-400! focus:border-sp-red-400!',
            className,
          )}
          placeholder={placeholder}
          rows={rows}
          name={name}
          id={id}
          defaultValue={defaultValue}
          onChange={handleTextAreaChange}
          maxLength={maxLength}
          autoComplete={autoComplete}
          onBlur={onBlur}
          ref={ref}
          aria-required={required}
          aria-invalid={!!message}
          aria-describedby={message ? `${id}-error` : undefined}
        ></textarea>
        {withCount && (
          <div className="absolute right-2 bottom-3.5 text-xs text-sp-gray-500 dark:text-sp-gray-400">
            <span id="current">{inputValue?.length}</span>
            <span id="maximum">/{maxLength}</span>
          </div>
        )}
      </div>
      <FormMessage id={`${id}-error`}>{message}</FormMessage>
    </div>
  );
};

export default Textarea;
