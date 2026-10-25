'use client';

import Checkbox from '@/components/common/Checkbox';
import FormMessage from '@/components/common/FormMessage';

export type FlightsimOption = { id: number; name: string };

const FlightsimCheckboxes = ({
  id,
  flightsims,
  value,
  onChange,
  message,
}: {
  id: string;
  flightsims: FlightsimOption[];
  value: number[];
  onChange: (value: number[]) => void;
  message?: string;
}) => {
  return (
    <fieldset aria-describedby={message ? `${id}-error` : undefined}>
      <legend className="block mb-2">
        Flight simulators&nbsp;
        <span className="dark:text-sp-red-400 text-sp-red-400">*</span>
      </legend>
      {flightsims.map((flightsim) => (
        <Checkbox
          key={flightsim.id}
          id={`${id}-${flightsim.id}`}
          checked={value.includes(flightsim.id)}
          onChange={(e) =>
            onChange(
              e.target.checked
                ? [...value, flightsim.id]
                : value.filter((flightsimId) => flightsimId !== flightsim.id),
            )
          }
        >
          {flightsim.name}
        </Checkbox>
      ))}
      <FormMessage id={`${id}-error`}>{message}</FormMessage>
    </fieldset>
  );
};

export default FlightsimCheckboxes;
