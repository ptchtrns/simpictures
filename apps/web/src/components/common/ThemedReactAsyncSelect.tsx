'use client';

import { useRef } from 'react';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import AsyncSelect from 'react-select/async';
import FormMessage from './FormMessage';
import Tooltip from './Tooltip';
import {
  faCircleQuestion,
  faXmark,
  IconDefinition,
} from '@fortawesome/free-solid-svg-icons';
import createReactSelectClassNames from './ThemedReactSelectClassNames';

interface OptionType {
  value: string;
  label: string;
}

const ThemedReactAsyncSelect = ({
  isMulti,
  id,
  cacheOptions,
  loadOptions,
  defaultOptions,
  icon,
  name,
  onChange,
  placeholder,
  message,
  value,
  label,
  hint,
  required,
  className,
  isClearable = false,
}: {
  isMulti?: boolean;
  id?: string;
  cacheOptions: unknown;
  loadOptions: (inputValue: string, callback: (options: any) => void) => void; // eslint-disable-line @typescript-eslint/no-explicit-any
  defaultOptions: boolean;
  icon: IconDefinition;
  name?: string;
  onChange?: (newValue: any) => void; // eslint-disable-line @typescript-eslint/no-explicit-any
  placeholder?: string;
  message?: string;
  value?: OptionType[] | OptionType | null;
  label?: string;
  hint?: string;
  required?: boolean;
  className?: string;
  isClearable?: boolean;
}) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const selectInputRef = useRef<any>(null);

  const onClear = () => {
    selectInputRef.current.clearValue();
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
          className="absolute left-4 top-3.25 pointer-events-none z-2 text-xs text-sp-gray-400"
          color="#5E5E5E"
        />
        <AsyncSelect
          cacheOptions={cacheOptions}
          loadOptions={loadOptions}
          defaultOptions={defaultOptions}
          value={value}
          classNames={createReactSelectClassNames({ message: !!message })}
          placeholder={
            <span className="text-sp-gray-400 whitespace-nowrap overflow-hidden text-ellipsis">
              {placeholder}
            </span>
          }
          components={{
            DropdownIndicator: () => null,
            IndicatorSeparator: () => null,
          }}
          unstyled={true}
          name={name}
          inputId={id}
          onChange={onChange}
          isMulti={isMulti}
          ref={selectInputRef}
          aria-invalid={!!message}
          aria-describedby={message && id ? `${id}-error` : undefined}
        />
        {isClearable && (
          <button
            type="button"
            onClick={onClear}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-sp-gray-500 dark:text-sp-gray-400"
          >
            <FontAwesomeIcon aria-hidden="true" icon={faXmark} />
          </button>
        )}
      </div>
      <FormMessage id={id ? `${id}-error` : undefined}>{message}</FormMessage>
    </div>
  );
};

export default ThemedReactAsyncSelect;
