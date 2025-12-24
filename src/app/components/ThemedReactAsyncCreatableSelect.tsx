"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import AsyncCreatableSelect from "react-select/async-creatable";
import FormMessage from "./FormMessage";
import { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import createReactSelectClassNames from "./ThemedReactSelectClassNames";

interface OptionType {
  value: string;
  label: string;
}

export default function ThemedReactAsyncCreatableSelect({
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
  required,
  contrast,
  className,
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
  required?: boolean;
  contrast?: boolean;
  className?: string;
}) {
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
        </label>
      )}
      <div className={`block relative ${className}`}>
        <FontAwesomeIcon
          icon={icon}
          className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none z-2 text-xs"
          color="#5E5E5E"
        />
        <AsyncCreatableSelect
          cacheOptions={cacheOptions}
          loadOptions={loadOptions}
          defaultOptions={defaultOptions}
          classNames={createReactSelectClassNames({ message: !!message, contrast })}
          placeholder={<div className="text-sp-gray-400">{placeholder}</div>}
          components={{
            DropdownIndicator: () => null,
            IndicatorSeparator: () => null,
          }}
          styles={{
            // Fixes the overlapping problem of the component
            menu: (base) => ({ ...base, zIndex: 5 }),
          }}
          value={value}
          unstyled={true}
          name={name}
          id={id}
          onChange={onChange}
          isMulti={isMulti}
          onCreateOption={onCreateOption}
        />
      </div>
      <FormMessage>{message}</FormMessage>
    </div>
  );
}
