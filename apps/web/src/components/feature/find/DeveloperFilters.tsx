'use client';

import { DEVELOPER_TYPES } from '@/schemas/catalog.schema';
import FilterSelect from './FilterSelect';
import { useFindFilters } from './useFindFilters';

const DeveloperFilters = () => {
  const [filterOf, setFilter] = useFindFilters();

  return (
    <div className="sm:w-64">
      <FilterSelect
        id="findDevelopersType"
        label="Type"
        value={filterOf('type')}
        onChange={(value) => setFilter('type', value)}
        options={DEVELOPER_TYPES}
      />
    </div>
  );
};

export default DeveloperFilters;
