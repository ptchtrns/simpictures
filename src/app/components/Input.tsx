"use client";

import {
  ChangeEvent,
  FocusEventHandler,
  ForwardedRef,
  useEffect,
  useState,
} from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import FormMessage from "./FormMessage";
import { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { twMerge } from "tailwind-merge";
import clsx from "clsx";

const Input = 
(
  {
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
    contrast,
    noBottomMargin,
    label,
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
    name: string;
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
    contrast?: boolean;
    noBottomMargin?: boolean;
    label?: string;
    withCount?: boolean;
    onKeyDown?: React.KeyboardEventHandler;
    inputMode?:
      | "search"
      | "email"
      | "tel"
      | "text"
      | "url"
      | "none"
      | "numeric"
      | "decimal"
      | undefined;
    ref?: ForwardedRef<HTMLInputElement>
  }
) => {
  const [inputValue, setInputValue] = useState(defaultValue);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    if (onChange) onChange(e);
  };

  useEffect(() => {
    setInputValue(defaultValue);
  }, [defaultValue]);

  return (
    <>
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
      <div className={noBottomMargin ? "" : "mb-4"}>
        <div className="block relative">
          <FontAwesomeIcon
            icon={icon}
            className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none text-xs"
            color="#5E5E5E"
          />
          <input
            ref={ref}
            className={twMerge(
              clsx(
                "pl-10 pr-3 py-2 w-full rounded-xl outline-hidden border",
                contrast
                  ? "bg-white dark:bg-sp-gray-700"
                  : "bg-sp-gray-100 dark:bg-sp-gray-700",
                "border-sp-gray-200 dark:border-sp-gray-600",
                "focus:border-sp-gray-300 dark:focus:border-sp-gray-400",
                message && "border-sp-red-600! focus:border-sp-red-400!",
                className
              )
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
            required={required}
            disabled={disabled}
            onFocus={onFocus}
            onBlur={onBlur}
            onKeyDown={onKeyDown}
            inputMode={inputMode}
          />
          {withCount && (
            <div className="absolute right-2 bottom-2 text-xs text-sp-gray-500 dark:text-sp-gray-400">
              <span id="current">{inputValue?.length}</span>
              <span id="maximum">/{maxLength}</span>
            </div>
          )}
        </div>
        <FormMessage>{message}</FormMessage>
      </div>
    </>
  );
};

Input.displayName = "Input";

export default Input;
