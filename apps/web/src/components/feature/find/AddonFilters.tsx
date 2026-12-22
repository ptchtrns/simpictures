'use client';

import { useState } from 'react';
import { faCode } from '@fortawesome/free-solid-svg-icons';

import SearchableSelect from '@/components/common/SearchableSelect';
import { useAsyncSelectLoaders } from '@/lib/hooks/useAsyncSelectLoaders';
import { ADDON_PRICING, ADDON_TYPES } from '@/schemas/catalog.schema';
import FilterSelect from './FilterSelect';
import { useFindFilters } from './useFindFilters';

type SelectOption = { value: string; label: string };

const AddonFilters = ({
  flightsims,
  developer,
}: {
  flightsims: { id: number; name: string }[];
  // Developer in the URL, for its name
  developer: { id: number; name: string } | null;
}) => {
  const [filterOf, setFilter] = useFindFilters();
  const { loadDeveloperOptions } = useAsyncSelectLoaders();
  // Names the picked developer until the server does
  const [picked, setPicked] = useState<SelectOption | null>(null);
  const developerOption = [
    picked,
    developer && { value: String(developer.id), label: developer.name },
  ].find((option) => option?.value === filterOf('developer_id'));

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <FilterSelect
        id="findAddonsFlightsim"
        label="Flight simulator"
        value={filterOf('flightsim_id')}
        onChange={(value) => setFilter('flightsim_id', value)}
        options={flightsims.map(({ id, name }) => ({ value: id, label: name }))}
      />
      <FilterSelect
        id="findAddonsType"
        label="Type"
        value={filterOf('type')}
        onChange={(value) => setFilter('type', value)}
        options={ADDON_TYPES}
      />
      <FilterSelect
        id="findAddonsPricing"
        label="Pricing"
        value={filterOf('pricing')}
        onChange={(value) => setFilter('pricing', value)}
        options={ADDON_PRICING}
      />
      <SearchableSelect
        label="Developer"
        id="findAddonsDeveloper"
        loadOptions={loadDeveloperOptions}
        icon={faCode}
        value={developerOption ?? null}
        onChange={(option: SelectOption | null) => {
          setPicked(option);
          setFilter('developer_id', option?.value ?? '');
        }}
        placeholder="All"
        isClearable
      />
    </div>
  );
};

export default AddonFilters;
