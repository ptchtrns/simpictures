"use client";

import { ChangeEvent, ReactNode } from "react";

import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { faAngleDown } from "@fortawesome/free-solid-svg-icons"; // for select input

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
}: {
  children: ReactNode;
  name: string;
  value: string;
  onChange?: (e: ChangeEvent<HTMLSelectElement>) => void;
  className?: string;
  label?: string;
  required?: boolean;
  id: string;
  contrast?: boolean;
}) {
  const [selectValue, setSelectValue] = useState(value);

  const handleSelectChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const newValue = e.target.value;
    setSelectValue(newValue);
    if (onChange) onChange(e);
  };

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
      <div className={`relative mb-4 ${className}`}>
        <select
          name={name}
          className={`form-input-select with-border-focus with-rounded  ${
            contrast ? "bg-white dark:bg-bw1" : "with-background"
          }`}
          onChange={handleSelectChange}
          value={selectValue}
        >
          {children}
        </select>
        <FontAwesomeIcon
          icon={faAngleDown}
          className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none"
          color="#5E5E5E"
        />
      </div>
    </>
  );
}
