'use client';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import AsyncCreatableSelect from 'react-select/async-creatable';
import FormMessage from './FormMessage';
import Tooltip from './Tooltip';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import createReactSelectClassNames from './ThemedReactSelectClassNames';
import { faCircleQuestion, faXmark } from '@fortawesome/free-solid-svg-icons';
import { useRef } from 'react';

interface OptionType {
  value: string;
  label: string;
}

const ThemedReactAsyncCreatableSelect = ({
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
  onCreateOption,
  label,
  hint,
  required,
  className,
  isClearable = false,
}: {
  isMulti?: boolean;
  id: string;
  cacheOptions: unknown;
  loadOptions: (inputValue: string, callback: (options: any) => void) => void; // eslint-disable-line @typescript-eslint/no-explicit-any
  defaultOptions: boolean;
  icon: IconDefinition;
  name: string;
  onChange?: (newValue: any) => void; // eslint-disable-line @typescript-eslint/no-explicit-any
  placeholder?: string;
  message?: string;
  value?: OptionType[] | OptionType | null;
  onCreateOption?: ((inputValue: string) => void) | undefined;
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
        <label htmlFor={id} className={`block mb-2`}>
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
        <AsyncCreatableSelect
          cacheOptions={cacheOptions}
          loadOptions={loadOptions}
          defaultOptions={defaultOptions}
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
          value={value}
          unstyled={true}
          name={name}
          inputId={id}
          onChange={onChange}
          isMulti={isMulti}
          onCreateOption={onCreateOption}
          ref={selectInputRef}
          aria-invalid={!!message}
          aria-describedby={message ? `${id}-error` : undefined}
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
      <FormMessage id={`${id}-error`}>{message}</FormMessage>
    </div>
  );
};

export default ThemedReactAsyncCreatableSelect;
