"use client";

import { ReactNode, useState } from "react";
import FormMessage from "../FormMessage";

export default function Checkbox({
  children,
  checked = false,
  id,
  name,
  onChange,
  message,
  className,
  required = false,
  disabled,
}: {
  children: ReactNode;
  checked?: boolean;
  id: string;
  name: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  message?: string;
  className?: string;
  required?: boolean;
  disabled?: boolean;
}) {
  const [isChecked, setIsChecked] = useState<boolean>(checked);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setIsChecked(event.target.checked);
    onChange(event);
  };

  return (
    <div className={`${className}`}>
      <label className={`custom-checkbox flex items-start cursor-pointer mb-2`}>
        <input
          type="checkbox"
          checked={isChecked}
          id={id}
          name={name}
          onChange={handleChange}
          className="hidden"
          disabled={disabled}
        />
        <span
          className={`w-6 h-6 inline-block mr-3 with-border-active ${message && "input-warning"} rounded-lg custom-checkbox-box shrink-0`}
        ></span>
        <span className="">
          {children}{" "}
          {required && (
            <>
              &nbsp;
              <span className="text-color-warning">*</span>
            </>
          )}
        </span>
      </label>
      <FormMessage>{message}</FormMessage>
    </div>
  );
}
