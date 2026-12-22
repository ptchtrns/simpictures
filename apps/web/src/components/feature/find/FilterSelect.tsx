'use client';

import Select from '@/components/common/Select';

/* Find page filter with a fixed set of options. */
const FilterSelect = ({
  id,
  label,
  value,
  onChange,
  options,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly { value: string | number; label: string }[];
}) => (
  <Select
    label={label}
    id={id}
    value={value}
    onChange={(e) => onChange(e.target.value)}
  >
    <option value="">All</option>
    {options.map(({ value, label }) => (
      <option key={value} value={value}>
        {label}
      </option>
    ))}
  </Select>
);

export default FilterSelect;
