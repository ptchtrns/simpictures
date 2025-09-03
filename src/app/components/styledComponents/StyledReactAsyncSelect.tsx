"use client";

import React, { useRef } from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import AsyncSelect from "react-select/async";
import FormMessage from "../FormMessage";
import { faXmark, IconDefinition } from "@fortawesome/free-solid-svg-icons";

interface OptionType {
  value: string;
  label: string;
}

export default function StyledReactAsyncSelect({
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
  required,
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
  value?: OptionType | null;
  label?: string;
  required?: boolean;
}) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const selectInputRef = useRef<any>(null);

  const onClear = () => {
    selectInputRef.current.clearValue();
  };
  return (
    <div className="mb-4">
      {label && (
        <label htmlFor={id} className="block mb-2">
          {label}
          {required && (
            <>
              &nbsp;
              <span className="text-color-warning">*</span>
            </>
          )}
        </label>
      )}
      <div className="block relative">
        <FontAwesomeIcon
          icon={icon}
          className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none z-[2] text-xs"
          color="#5E5E5E"
        />
        <AsyncSelect
          cacheOptions={cacheOptions}
          loadOptions={loadOptions}
          defaultOptions={defaultOptions}
          value={value}
          classNames={{
            container: () => "",
            control: (state) =>
              `form-input with-rounded with-background ${message && "input-warning"} ${
                state.menuIsOpen && "!rounded-b-none hover:!cursor-text"
              } ${state.isFocused ? "with-active-border" : "with-border"}`,
            menu: () =>
              "block-element !rounded-t-none !border-t-0 !border !border-sp-gray-300 !dark:border-sp-gray-400",
            option: () =>
              "px-4 py-2 dark:hover:bg-sp-gray-500 hover:bg-sp-gray-200 rounded-xl",
            multiValue: () =>
              "bg-sp-blue-400 px-3 rounded-full border-2 border-sp-blue-500 mr-2",
            multiValueLabel: () => "pr-3",
          }}
          placeholder={<div className="text-sp-gray-400">{placeholder}</div>}
          components={{
            DropdownIndicator: () => null,
            IndicatorSeparator: () => null,
          }}
          styles={{
            // Fixes the overlapping problem of the component
            menu: (base) => ({ ...base, zIndex: 5 }),
          }}
          unstyled={true}
          name={name}
          id={id}
          onChange={onChange}
          isMulti={isMulti}
          ref={selectInputRef}
        />
        <button
          type="button"
          onClick={onClear}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-color-secondary"
        >
          <FontAwesomeIcon icon={faXmark} />
        </button>
      </div>
      <FormMessage>{message}</FormMessage>
    </div>
  );
}
