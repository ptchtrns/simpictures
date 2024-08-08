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
  onBlur?: () => void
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
    <div className="mb-4">
      <div className="block relative">
        <FontAwesomeIcon
          icon={icon}
          className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
          color="#5E5E5E"
        />
        <input
          className={`form-input with-rounded with-background with-border ${message && "input-warning"} ${className}`} // className={`form-input ${state?.username !== '' ? 'input-warning' : ''}`}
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
  )
}
