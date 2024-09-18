'use client'

import React, { useEffect } from 'react'

import { useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import FormMessage from '../FormMessage'

export default function StyledTextarea({
  icon,
  className,
  placeholder,
  rows,
  id,
  name,
  maxLength,
  defaultValue,
  onChange,
  autoComplete,
  message,
  label,
  required,
  withCount = false,
}: {
  icon: any
  className?: string
  placeholder: string
  rows: number
  id: string
  name: string
  maxLength: number
  defaultValue?: string
  onChange?: any
  autoComplete?: string
  message?: string
  label?: string
  required?: boolean
  withCount?: boolean
}) {
  const [inputValue, setInputValue] = useState(defaultValue)

  const handleTextAreaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value
    setInputValue(newValue)
    if (onChange) {
      onChange(newValue)
    }
  }

  return (
    <div className="mb-4">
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
      <div className="block relative">
        <FontAwesomeIcon
          icon={icon}
          className="absolute left-4 top-4 pointer-events-none text-xs"
          color="#5E5E5E"
        />
        <textarea
          className={`form-input with-border-focus with-rounded with-background overflow-auto min-h-18 ${message && "input-warning"}`}
          placeholder={placeholder}
          rows={rows}
          name={name}
          id={id}
          defaultValue={defaultValue}
          onChange={handleTextAreaChange}
          maxLength={maxLength}
          autoComplete={autoComplete}
          required={required}
        ></textarea>
        { withCount &&
          <div className="absolute right-2 bottom-3.5 text-xs text-color-secondary"><span id="current">{inputValue?.length}</span><span id="maximum">/{maxLength}</span></div>
        }
      </div>
      <FormMessage>{message}</FormMessage>
    </div>
  )
}
