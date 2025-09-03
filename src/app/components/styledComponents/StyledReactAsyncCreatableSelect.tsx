"use client";

import React from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import AsyncCreatableSelect from "react-select/async-creatable";
import FormMessage from "../FormMessage";
import { IconDefinition } from "@fortawesome/fontawesome-svg-core";

interface OptionType {
  value: string;
  label: string;
}

export default function StyledReactAsyncCreatableSelect({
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
  noBottomMargin,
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
  noBottomMargin?: boolean;
}) {
  return (
    <div className={`${!noBottomMargin && "mb-4"}`}>
      {label && (
        <label htmlFor={id} className={`block mb-2`}>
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
        <AsyncCreatableSelect
          cacheOptions={cacheOptions}
          loadOptions={loadOptions}
          defaultOptions={defaultOptions}
          classNames={{
            container: () => "",
            control: (state) =>
              `form-input with-rounded with-background with-border-focus ${message && "input-warning"} ${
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
