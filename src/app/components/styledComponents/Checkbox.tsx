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
}: {
  children: ReactNode;
  checked?: boolean;
  id: string;
  name: string;
  onChange: (checked: boolean) => void;
  message?: string;
  className?: string;
  required?: boolean;
}) {
  const [isChecked, setIsChecked] = useState<boolean>(checked);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setIsChecked(event.target.checked);
    onChange(event.target.checked);
  };

  return (
    <div className={`${className}`}>
      <label
        className={`custom-checkbox flex items-center cursor-pointer mb-2`}
      >
        <input
          type="checkbox"
          checked={isChecked}
          id={id}
          name={name}
          onChange={handleChange}
          className="hidden"
        />
        <span
          className={`w-6 h-6 inline-block mr-2 with-border-active ${message && "input-warning"} rounded-lg custom-checkbox-box shrink-0`}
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
