'use client'

import React, { useRef } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'

import ReactSelect from 'react-select'
import FormMessage from '../FormMessage'
import { faX, faXmark } from '@fortawesome/free-solid-svg-icons'

export default function StyledReactSelect({
  isMulti,
  id,
  options,
  icon,
  name,
  onChange,
  placeholder,
  message,
  value,
  label,
  required,
}: {
  isMulti?: boolean
  id: string
  options: any
  icon: any
  name: string
  onChange?: any
  placeholder?: string
  message?: string
  value?: any
  label?: string
  required?: boolean
}) {
  const selectInputRef = useRef<any>();

  const onClear = () => {
    selectInputRef.current.clearValue();
  };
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
          className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none z-10 text-xs"
          color="#5E5E5E"
        />
        <ReactSelect
          options={options}
          classNames={{
            container: (state) => '',
            control: (state) =>
              `form-input with-border-focus with-rounded with-background ${message && "input-warning"} ${
                state.menuIsOpen && '!rounded-b-none hover:!cursor-text'
              } ${
                state.isFocused ? 'with-active-border' : 'with-border'
              }`,
            menu: (state) => 'block-element !rounded-t-none !border-t-0 !border !border-bw4 !dark:border-bw3',
            option: (state) =>
              'px-4 py-2 dark:hover:bg-bw2 hover:bg-bw5 rounded-xl',
          }}
          placeholder={
            <div className="text-color-secondary">{placeholder}</div>
          }
          components={{
            DropdownIndicator: () => null,
            IndicatorSeparator: () => null,
          }}
          styles={{
            // Fixes the overlapping problem of the component
            menu: (base) => ({ ...base, zIndex: 15 }),
          }}
          value={value}
          unstyled={true}
          name={name}
          onChange={onChange}
          id={id}
          isMulti={isMulti}
          ref={selectInputRef}
        />
        <button type="button" onClick={onClear} className="absolute right-4 top-1/2 -translate-y-1/2 text-color-secondary">
          <FontAwesomeIcon icon={faXmark} />
        </button>
      </div>
      <FormMessage>{message}</FormMessage>
    </div>
  )
}
