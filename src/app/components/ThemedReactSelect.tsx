"use client";

import { useRef } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import ReactSelect from "react-select";
import FormMessage from "./FormMessage";
import { faXmark, IconDefinition } from "@fortawesome/free-solid-svg-icons";
import createReactSelectClassNames from "./ThemedReactSelectClassNames";

interface OptionType {
  value: string;
  label: string;
}

export default function ThemedReactSelect({
  isMulti,
  id,
  options,
  icon,
  name,
  onChange,
  placeholder,
  message,
  value,
  label,
  required,
  contrast,
  className,
}: {
  isMulti?: boolean;
  id: string;
  options: OptionType[];
  icon: IconDefinition;
  name: string;
  onChange?: (newValue: any) => void; // eslint-disable-line @typescript-eslint/no-explicit-any
  placeholder?: string;
  message?: string;
  value?: OptionType[] | OptionType | null;
  label?: string;
  required?: boolean;
  contrast?: boolean;
  className?: string;
}) {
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
        </label>
      )}
      <div className={`block relative ${className}`}>
        <FontAwesomeIcon
          icon={icon}
          className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none z-2 text-xs"
          color="#5E5E5E"
        />
        <ReactSelect
          options={options}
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
          onChange={onChange}
          id={id}
          isMulti={isMulti}
          ref={selectInputRef}
        />
        <button
          type="button"
          onClick={onClear}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-sp-gray-500 dark:text-sp-gray-400"
        >
          <FontAwesomeIcon icon={faXmark} />
        </button>
      </div>
      <FormMessage>{message}</FormMessage>
    </div>
  );
}
