"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import AsyncCreatableSelect from "react-select/async-creatable";
import FormMessage from "./FormMessage";
import { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { twMerge } from "tailwind-merge";
import clsx from "clsx";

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
              <span className="dark:text-sp-red-400 text-sp-red-400">*</span>
            </>
          )}
        </label>
      )}
      <div className="block relative">
        <FontAwesomeIcon
          icon={icon}
          className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none z-2 text-xs"
          color="#5E5E5E"
        />
        <AsyncCreatableSelect
          cacheOptions={cacheOptions}
          loadOptions={loadOptions}
          defaultOptions={defaultOptions}
          classNames={{
            container: () => "",
            control: (state) =>
              twMerge(
                clsx(
                  "pl-10 pr-3 py-2 w-full rounded-xl bg-sp-gray-100 dark:bg-sp-gray-700 dark:text-sp-gray-100 outline-hidden border",
                  "border-sp-gray-200 dark:border-sp-gray-600",
                  message && "border-sp-red-400! hover:border-sp-red-400!",
                  state.menuIsOpen && "rounded-b-none! hover:cursor-text!",
                  state.isFocused && "outline-hidden border border-sp-gray-300 dark:border-sp-gray-400"
                )
              ),
            menu: () =>
              "bg-white dark:bg-sp-gray-700 rounded-xl overflow-visible rounded-t-none! border-t-0! border! border-sp-gray-300! !dark:border-sp-gray-400",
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
