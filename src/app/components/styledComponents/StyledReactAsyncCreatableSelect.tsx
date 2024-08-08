'use client'

import React from 'react'

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import AsyncCreatableSelect from 'react-select/async-creatable'
import FormMessage from '../FormMessage'

export default function StyledReactAsyncCreatableSelect({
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
  onCreateOption,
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
  onCreateOption?: any
}) {
  return (
    <div className="mb-4">
      <div className="block relative">
        <FontAwesomeIcon
          icon={icon}
          className="absolute left-4 top-[18px] pointer-events-none z-10"
          color="#5E5E5E"
        />
        <AsyncCreatableSelect
          cacheOptions
          loadOptions={loadOptions}
          defaultOptions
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
          value={value}
          unstyled={true}
          name={name}
          id={id}
          onChange={onChange}
          isMulti={isMulti}
          onCreateOption={onCreateOption}
        />
      </div>
      <FormMessage>{message}</FormMessage>
    </div>
  )
}
