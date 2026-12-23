'use client';

import { KeyboardEvent, useMemo, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCircleQuestion,
  IconDefinition,
} from '@fortawesome/free-solid-svg-icons';
import FormMessage from './FormMessage';
import Tooltip from './Tooltip';
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxClear,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxInputGroup,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxStatus,
} from './Combobox';
import { cn } from '@/lib/utils/cn';

interface OptionType {
  value: string;
  label: string;
  // Listed under the label, separated by commas, e.g. airline codes
  details?: string[];
}

// Options listed under a heading, the heading is searchable too.
interface OptionGroup {
  label: string;
  items: OptionType[];
}

// Synthetic list entry offering to create the typed text as a new option.
interface CreateOptionType extends OptionType {
  create: string;
}

type ListItem = OptionType | CreateOptionType;

const isCreateOption = (item: ListItem): item is CreateOptionType =>
  'create' in item;

const isSameOption = (a: OptionType, b: OptionType) => a.value === b.value;

const isOptionGroup = (entry: ListItem | OptionGroup): entry is OptionGroup =>
  'items' in entry;

const toArray = (value?: OptionType[] | OptionType | null): OptionType[] =>
  Array.isArray(value) ? value : value ? [value] : [];

// Folds case and accents, so "zurich" matches Zürich.
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase();

const optionText = ({ label, details = [] }: OptionType) =>
  [label, ...details].join(' ');

/**
 * Searchable select with static `options` or async `loadOptions`. Static
 * options may be grouped and match when every typed word is found in the
 * label, details or group label, in any order. Passing
 * `onCreateOption` offers the typed text as a new option. `onChange` receives
 * the selected option, an array of them with `isMulti`, or null once cleared.
 */
const SearchableSelect = ({
  isMulti = false,
  id,
  options,
  loadOptions,
  onCreateOption,
  icon,
  name,
  onChange,
  placeholder,
  message,
  value,
  label,
  hint,
  required,
  className,
  isClearable = false,
}: {
  isMulti?: boolean;
  id?: string;
  options?: OptionType[] | OptionGroup[];
  loadOptions?: (
    inputValue: string,
    callback: (options: OptionType[]) => void,
  ) => void;
  onCreateOption?: (inputValue: string) => void;
  icon: IconDefinition;
  name?: string;
  onChange?: (newValue: any) => void; // eslint-disable-line @typescript-eslint/no-explicit-any
  placeholder?: string;
  message?: string;
  value?: OptionType[] | OptionType | null;
  label?: string;
  hint?: string;
  required?: boolean;
  className?: string;
  isClearable?: boolean;
}) => {
  const [query, setQuery] = useState('');
  const [loadedOptions, setLoadedOptions] = useState<OptionType[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const latestRequest = useRef(0);

  const selected = useMemo(() => toArray(value), [value]);
  const trimmedQuery = query.trim();

  const search = (inputValue: string) => {
    if (!loadOptions) return;
    const request = ++latestRequest.current;
    setIsLoading(true);
    loadOptions(inputValue, (results) => {
      // Drop responses to queries the user has already typed past.
      if (request !== latestRequest.current) return;
      setLoadedOptions(results);
      setIsLoading(false);
    });
  };

  // Text the static options are searched by, with their details and group
  // label.
  const searchTexts = useMemo(
    () =>
      new Map<OptionType, string>(
        (options ?? []).flatMap((entry) =>
          isOptionGroup(entry)
            ? entry.items.map(
                (item) =>
                  [
                    item,
                    normalize(`${entry.label} ${optionText(item)}`),
                  ] as const,
              )
            : [[entry, normalize(optionText(entry))] as const],
        ),
      ),
    [options],
  );

  const filterByWords = (item: ListItem, inputValue: string) => {
    const text = searchTexts.get(item) ?? normalize(item.label);
    return normalize(inputValue)
      .split(/\s+/)
      .every((word) => text.includes(word));
  };

  const items = useMemo<ListItem[] | OptionGroup[]>(() => {
    if (!loadOptions && options?.some(isOptionGroup)) {
      return options as OptionGroup[];
    }
    const source = loadOptions
      ? loadedOptions
      : ((options ?? []) as OptionType[]);
    // Multi select hides picked options, they're shown as chips instead.
    const available = isMulti
      ? source.filter((o) => !selected.some((s) => isSameOption(o, s)))
      : source;
    if (!onCreateOption || !trimmedQuery) return available;

    const lowered = trimmedQuery.toLocaleLowerCase();
    const exists = [...source, ...selected].some(
      (o) =>
        o.label.toLocaleLowerCase() === lowered ||
        o.value.toLocaleLowerCase() === lowered,
    );
    if (exists) return available;
    return [
      ...available,
      {
        value: `create:${trimmedQuery}`,
        label: `Create "${trimmedQuery}"`,
        create: trimmedQuery,
      },
    ];
  }, [
    loadOptions,
    loadedOptions,
    options,
    isMulti,
    selected,
    onCreateOption,
    trimmedQuery,
  ]);

  const handleValueChange = (next: ListItem[] | ListItem | null) => {
    const created = toArray(next).find(isCreateOption);
    if (created) {
      onCreateOption?.(created.create);
      setQuery('');
      return;
    }
    onChange?.(next ?? (isMulti ? [] : null));
  };

  // Backspace on an empty input clears a single value, matching how chips
  // are removed in multi mode.
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!isMulti && e.key === 'Backspace' && query === '' && selected.length) {
      onChange?.(null);
    }
  };

  const renderItem = (item: ListItem) => (
    <ComboboxItem key={item.value} value={item} className="group">
      {item.label}
      {!!item.details?.length && (
        <span className="block text-sp-gray-500 dark:text-sp-gray-400 dark:group-data-highlighted:text-sp-gray-200">
          {item.details.join(', ')}
        </span>
      )}
    </ComboboxItem>
  );

  const describedBy = message && id ? `${id}-error` : undefined;
  const singleValue = !isMulti ? selected[0] : undefined;
  // Group of the selected option, shown after its label
  const singleValueGroup = singleValue
    ? (options ?? [])
        .filter(isOptionGroup)
        .find((group) =>
          group.items.some((item) => isSameOption(item, singleValue)),
        )?.label
    : undefined;

  return (
    <div>
      {label && (
        <label htmlFor={id} className="block mb-2">
          {label}
          {required && (
            <>
              &nbsp;
              <span className="dark:text-sp-red-400 text-sp-red-400">*</span>
            </>
          )}
          {hint && (
            <Tooltip content={hint}>
              <FontAwesomeIcon
                icon={faCircleQuestion}
                className="ml-1.5 cursor-help"
                tabIndex={0}
                aria-label={hint}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
              />
            </Tooltip>
          )}
        </label>
      )}
      <Combobox<ListItem, boolean>
        items={items}
        multiple={isMulti}
        value={isMulti ? selected : (singleValue ?? null)}
        onValueChange={handleValueChange}
        inputValue={query}
        onInputValueChange={(next, { reason }) => {
          // Only typing sets the query, selected labels are rendered apart
          // from the input, like a placeholder.
          const nextQuery = reason === 'input-change' ? next : '';
          setQuery(nextQuery);
          if (reason === 'input-change') search(nextQuery);
        }}
        onOpenChange={(open) => {
          if (!open) setQuery('');
        }}
        filter={loadOptions ? null : filterByWords}
        isItemEqualToValue={isSameOption}
        name={name}
        autoHighlight
      >
        <ComboboxInputGroup
          className={cn(
            message && 'border-sp-red-400! focus-within:border-sp-red-400!',
            isClearable && 'pr-10',
            className,
          )}
        >
          <FontAwesomeIcon
            aria-hidden="true"
            icon={icon}
            className="absolute left-4 top-3.25 pointer-events-none text-xs text-sp-gray-400"
          />
          {isMulti ? (
            <ComboboxChips>
              {selected.map((option) => (
                <ComboboxChip
                  key={option.value}
                  aria-label={option.label}
                  removeLabel={`Remove ${option.label}`}
                >
                  {option.label}
                </ComboboxChip>
              ))}
              <ComboboxInput
                id={id}
                placeholder={selected.length ? undefined : placeholder}
                aria-invalid={!!message}
                aria-describedby={describedBy}
              />
            </ComboboxChips>
          ) : (
            <>
              {singleValue && query === '' && (
                <span
                  className={cn(
                    'absolute left-10 top-1/2 -translate-y-1/2 truncate pointer-events-none',
                    isClearable ? 'right-10' : 'right-3',
                  )}
                >
                  {singleValue.label}
                  {singleValueGroup && (
                    <span className="ml-2 text-sp-gray-400">
                      {singleValueGroup}
                    </span>
                  )}
                </span>
              )}
              <ComboboxInput
                id={id}
                placeholder={singleValue ? undefined : placeholder}
                onKeyDown={handleKeyDown}
                aria-invalid={!!message}
                aria-describedby={describedBy}
                className="placeholder:truncate"
              />
            </>
          )}
          {isClearable && <ComboboxClear />}
        </ComboboxInputGroup>
        <ComboboxContent>
          <ComboboxStatus>{isLoading ? 'Loading...' : null}</ComboboxStatus>
          {!isLoading && <ComboboxEmpty>No options</ComboboxEmpty>}
          <ComboboxList>
            {(entry: ListItem | OptionGroup) =>
              isOptionGroup(entry) ? (
                <ComboboxGroup key={entry.label} items={entry.items}>
                  <ComboboxLabel>{entry.label}</ComboboxLabel>
                  <ComboboxCollection>{renderItem}</ComboboxCollection>
                </ComboboxGroup>
              ) : (
                renderItem(entry)
              )
            }
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <FormMessage id={id ? `${id}-error` : undefined}>{message}</FormMessage>
    </div>
  );
};

export default SearchableSelect;
