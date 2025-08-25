"use client";

import { ChangeEvent, ReactNode } from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { faAngleDown } from "@fortawesome/free-solid-svg-icons"; // for select input
import FormMessage from "../FormMessage";

export default function StyledSelect({
  children,
  name,
  value,
  onChange,
  className,
  label,
  required = false,
  id,
  contrast,
  defaultValue,
  message,
  noBottomMargin,
}: {
  children: ReactNode;
  name?: string;
  value?: string;
  onChange?: (e: ChangeEvent<HTMLSelectElement>) => void;
  className?: string;
  label?: string;
  required?: boolean;
  id?: string;
  contrast?: boolean;
  defaultValue?: string;
  message?: string;
  noBottomMargin?: boolean;
}) {
  const handleSelectChange = (e: ChangeEvent<HTMLSelectElement>) => {
    if (onChange) onChange(e);
  };

  return (
    <div className={`${!noBottomMargin && "mb-4"}`}>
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
      <div className={`relative ${className}`}>
        <select
          name={name}
          className={`form-input-select with-border-focus with-rounded ${message && "input-warning"} ${
            contrast ? "bg-white dark:bg-sp-gray-700" : "with-background"
          }`}
          onChange={handleSelectChange}
          value={value}
          defaultValue={defaultValue}
        >
          {children}
        </select>
        <FontAwesomeIcon
          icon={faAngleDown}
          className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none"
          color="#5E5E5E"
        />
      </div>
      {message && <FormMessage>{message}</FormMessage>}
    </div>
  );
}
