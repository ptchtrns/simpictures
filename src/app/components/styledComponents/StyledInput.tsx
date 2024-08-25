'use client'

import React, { useEffect } from 'react'

import { useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import FormMessage from '../FormMessage'

export default function StyledInput({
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
}: {
  icon: any
  className?: string
  type: string
  placeholder: string
  id: string
  name: string
  maxLength?: number
  defaultValue?: string
  value?: string
  onChange?: any
  autoComplete?: string
  required?: boolean
  disabled?: boolean
  message?: string
  onFocus?: React.FocusEventHandler<HTMLInputElement>
  onBlur?: () => void,
  contrast?: boolean,
  noBottomMargin?: boolean,
  label?: string,
}) {
  const [inputValue, setInputValue] = useState(defaultValue)

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value
    setInputValue(newValue)
    if (onChange) {
      onChange(newValue)
    }
  }

  useEffect(() => {
    setInputValue(defaultValue)
  }, [defaultValue])

  return (
    <>
      {label && (
        <label htmlFor={id} className="block mb-2">
          {label}
          { required &&
            <>
              &nbsp;
              <span className="text-color-warning">*</span>
            </>
          }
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
            className={`form-input with-rounded ${contrast ? "bg-white dark:bg-bw1" : "with-background"} with-border with-border-focus ${message && "input-warning"} ${className}`} // className={`form-input ${state?.username !== '' ? 'input-warning' : ''}`}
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
          />
        </div>
        <FormMessage>{message}</FormMessage>
      </div>
    </>
  )
}
