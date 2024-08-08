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
  required,
  message,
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
  required?: boolean
  message?: string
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
      <div className="block relative">
        <FontAwesomeIcon
          icon={icon}
          className="absolute left-4 top-5 pointer-events-none"
          color="#5E5E5E"
        />
        <textarea
          className={`form-input with-border with-rounded with-background overflow-auto min-h-18 ${message && "input-warning"}`}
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
      </div>
      <FormMessage>{message}</FormMessage>
    </div>
  )
}
