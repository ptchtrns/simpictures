"use client";

import { ReactNode, useState } from "react";
import FormMessage from "./FormMessage";

export default function StyledCheckbox({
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
    <div className={className}>
      <label className="flex items-start cursor-pointer mb-2">
        <input
          type="checkbox"
          checked={isChecked}
          id={id}
          name={name}
          onChange={handleChange}
          className="sr-only"
          disabled={disabled}
        />
        <span
          className={`
            relative w-6 h-6 inline-block mr-3 shrink-0 rounded-xl
            border transition-colors
            ${isChecked 
              ? 'border-sp-blue-500 bg-sp-blue-400' 
              : message 
                ? 'border-sp-red-400 hover:border-sp-red-400' 
                : 'border-sp-gray-200 dark:border-sp-gray-600'
            }
            flex items-center justify-center
          `}
        >
          {isChecked && (
            <svg
              className="w-4 h-4 text-white"
              viewBox="0 0 16 16"
              fill="none"
            >
              <path
                d="M12.207 4.793a1 1 0 00-1.414-1.414l-4.586 4.586-1.793-1.793a1 1 0 00-1.414 1.414l2.5 2.5a1 1 0 001.414 0l5.293-5.293z"
                fill="currentColor"
              />
            </svg>
          )}
        </span>
        <span>
          {children}{" "}
          {required && (
            <>
              &nbsp;<span className="text-sp-red-400 dark:text-sp-red-400">*</span>
            </>
          )}
        </span>
      </label>
      <FormMessage>{message}</FormMessage>
    </div>
  );
}
