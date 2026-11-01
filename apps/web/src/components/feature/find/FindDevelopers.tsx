'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';

import Select from '@/components/common/Select';
import ListDevelopers from '@/components/feature/search/ListDevelopers';
import { DEVELOPER_TYPES } from '@/schemas/catalog.schema';

/* Developer search with a type filter. */
const FindDevelopers = () => {
  const searchParams = useSearchParams();
  const q = searchParams.get('q') || '';
  const [type, setType] = useState('');

  return (
    <div className="flex flex-col gap-4">
      <div className="sm:w-64">
        <Select
          label="Type"
          id="findDevelopersType"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          <option value="">All</option>
          {DEVELOPER_TYPES.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </div>
      <ListDevelopers q={q} type={type} />
    </div>
  );
};

export default FindDevelopers;
