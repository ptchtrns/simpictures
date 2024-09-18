'use client'

import React, { useRef } from 'react'

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import AsyncSelect from 'react-select/async'
import FormMessage from '../FormMessage'
import { faXmark } from '@fortawesome/free-solid-svg-icons'

export default function StyledReactAsyncSelect({
  isMulti,
  id,
  cacheOptions,
  loadOptions,
  defaultOptions,
  icon,
  name,
  onChange,
  placeholder,
  message,
  value,
  label,
  required
}: {
  isMulti?: boolean
  id: string
  cacheOptions: any
  loadOptions: any
  defaultOptions: any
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
        <AsyncSelect
          cacheOptions
          loadOptions={loadOptions}
          defaultOptions
          value={value}
          classNames={{
            container: (state) => '',
            control: (state) =>
              `form-input with-rounded with-background ${message && "input-warning"} ${
                state.menuIsOpen && '!rounded-b-none hover:!cursor-text'
              } ${
                state.isFocused ? 'with-active-border' : 'with-border'
              }`,
            menu: (state) => 'block-element !rounded-t-none !border-t-0 !border !border-bw4 !dark:border-bw3',
            option: (state) =>
              'px-4 py-2 dark:hover:bg-bw2 hover:bg-bw5 rounded-xl',
            multiValue: (state) =>
              'bg-bmain px-3 rounded-full border-2 border-bd1 mr-2',
            multiValueLabel: (state) => 'pr-3',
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
          unstyled={true}
          name={name}
          id={id}
          onChange={onChange}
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
