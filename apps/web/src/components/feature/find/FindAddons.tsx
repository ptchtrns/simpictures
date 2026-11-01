'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { faCode } from '@fortawesome/free-solid-svg-icons';

import Select from '@/components/common/Select';
import SearchableSelect from '@/components/common/SearchableSelect';
import ListAddons from '@/components/feature/search/ListAddons';
import { useAsyncSelectLoaders } from '@/lib/hooks/useAsyncSelectLoaders';
import { ADDON_PRICING, ADDON_TYPES } from '@/schemas/catalog.schema';

type SelectOption = { value: string; label: string };

/* Addon search with sim, type, pricing and developer filters. */
const FindAddons = ({
  flightsims,
}: {
  flightsims: { id: number; name: string }[];
}) => {
  const searchParams = useSearchParams();
  const q = searchParams.get('q') || '';
  const [flightsimId, setFlightsimId] = useState('');
  const [type, setType] = useState('');
  const [pricing, setPricing] = useState('');
  const [developer, setDeveloper] = useState<SelectOption | null>(null);
  const { loadDeveloperOptions } = useAsyncSelectLoaders();

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Select
          label="Flight simulator"
          id="findAddonsFlightsim"
          value={flightsimId}
          onChange={(e) => setFlightsimId(e.target.value)}
        >
          <option value="">All</option>
          {flightsims.map((flightsim) => (
            <option key={flightsim.id} value={flightsim.id}>
              {flightsim.name}
            </option>
          ))}
        </Select>
        <Select
          label="Type"
          id="findAddonsType"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          <option value="">All</option>
          {ADDON_TYPES.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        <Select
          label="Pricing"
          id="findAddonsPricing"
          value={pricing}
          onChange={(e) => setPricing(e.target.value)}
        >
          <option value="">All</option>
          {ADDON_PRICING.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        <SearchableSelect
          label="Developer"
          id="findAddonsDeveloper"
          loadOptions={loadDeveloperOptions}
          icon={faCode}
          value={developer}
          onChange={(option) => setDeveloper(option)}
          placeholder="All"
          isClearable
        />
      </div>
      <ListAddons
        q={q}
        filters={{
          flightsimId,
          type,
          pricing,
          developerId: developer?.value,
        }}
      />
    </div>
  );
};

export default FindAddons;
