"use client";

import { ChangeEvent, ReactNode, Ref } from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { faAngleDown } from "@fortawesome/free-solid-svg-icons"; // for select input
import FormMessage from "./FormMessage";
import { twMerge } from "tailwind-merge";
import clsx from "clsx";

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
  ref,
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
  ref?: Ref<HTMLSelectElement>;
}) {
  const handleSelectChange = (e: ChangeEvent<HTMLSelectElement>) => {
    if (onChange) onChange(e);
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
      <div className={`relative ${className}`}>
        <select
          ref={ref}
          name={name}
          className={twMerge(
            clsx(
              "appearance-none w-full pl-3 pr-3 py-1.75 rounded-xl outline-hidden",
              "border border-sp-gray-200 dark:border-sp-gray-600",
              "focus:border-sp-gray-300 dark:focus:border-sp-gray-400",
              contrast
                ? "bg-white dark:bg-sp-gray-800"
                : "bg-sp-gray-100 dark:bg-sp-gray-700",
              "dark:text-sp-gray-100",
              message &&
                "border-sp-red-400! hover:border-sp-red-400! focus:border-sp-red-400!",
              className
            )
          )}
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
