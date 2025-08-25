"use client";

import {
  ChangeEvent,
  FocusEventHandler,
  ForwardedRef,
  forwardRef,
  useEffect,
  useState,
} from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import FormMessage from "../FormMessage";
import { IconDefinition } from "@fortawesome/fontawesome-svg-core";

const StyledInput = forwardRef(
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
      onBlur?: () => void;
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
    },
    ref: ForwardedRef<HTMLInputElement>,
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
                <span className="text-color-warning">*</span>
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
              className={`form-input with-rounded ${contrast ? "bg-white dark:bg-sp-gray-700" : "with-background"} with-border with-border-focus ${message && "input-warning"} ${className}`} // className={`form-input ${state?.username !== '' ? 'input-warning' : ''}`}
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
              <div className="absolute right-2 bottom-2 text-xs text-color-secondary">
                <span id="current">{inputValue?.length}</span>
                <span id="maximum">/{maxLength}</span>
              </div>
            )}
          </div>
          <FormMessage>{message}</FormMessage>
        </div>
      </>
    );
  },
);

StyledInput.displayName = "StyledInput";

export default StyledInput;
