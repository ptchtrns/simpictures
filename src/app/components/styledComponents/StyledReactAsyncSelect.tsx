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
  value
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
}) {
  const selectInputRef = useRef<any>();

  const onClear = () => {
    selectInputRef.current.clearValue();
  };
  return (
    <div className="mb-4">
      <div className="block relative">
        <FontAwesomeIcon
          icon={icon}
          className="absolute left-4 top-[18px] pointer-events-none z-10"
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
              `form-input with-rounded with-background with-border ${message && "input-warning"} ${
                state.menuIsOpen && '!rounded-b-none hover:!cursor-text'
              }`,
            menu: (state) => 'block-element !rounded-t-none !border-t-0',
            option: (state) =>
              'px-4 py-3 dark:hover:bg-bw2 hover:bg-bw5 rounded-xl',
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
        <button type="button" onClick={onClear} className="absolute right-4 top-[16px] text-color-secondary">
          <FontAwesomeIcon icon={faXmark} />
        </button>
      </div>
      <FormMessage>{message}</FormMessage>
    </div>
  )
}
