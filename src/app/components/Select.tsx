"use client";

import { ChangeEvent, ReactNode } from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { faAngleDown } from "@fortawesome/free-solid-svg-icons"; // for select input
import FormMessage from "./FormMessage";

export default function Select({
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
              <span className="dark:text-sp-red-400 text-sp-red-400">*</span>
            </>
          )}
        </label>
      )}
      <div className={`relative ${className}`}>
        <select
          name={name}
          className={`appearance-none pl-3 pr-3 py-2 rounded-xl border-sp-gray-200 dark:border-sp-gray-500 border w-full outline-hidden focus:border-sp-gray-300 dark:focus:border-sp-gray-400 ${message && "border-sp-red-400 hover:border-sp-red-400"} ${
            contrast ? "bg-white dark:bg-sp-gray-700" : "bg-sp-gray-100 dark:bg-sp-gray-700"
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
