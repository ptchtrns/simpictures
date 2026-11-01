'use client';

import { useEffect, useState } from 'react';
import { AddonCard } from './AddonCard';
import SkeletonElement from '@/components/common/SkeletonElement';
import type { FoundAddon } from '@/db/queries/data';

export type AddonListFilters = {
  flightsimId?: string;
  type?: string;
  pricing?: string;
  developerId?: string;
};

/* Addon search results, most pictured first. Database managers only for now. */
const ListAddons = ({
  q,
  filters = {},
  limit,
}: {
  q: string;
  filters?: AddonListFilters;
  limit?: number;
}) => {
  const params = new URLSearchParams({ q, limit: String(limit || 100) });
  const { flightsimId, type, pricing, developerId } = filters;
  if (flightsimId) params.set('flightsim_id', flightsimId);
  if (type) params.set('type', type);
  if (pricing) params.set('pricing', pricing);
  if (developerId) params.set('developer_id', developerId);
  const query = params.toString();

  const [result, setResult] = useState<{
    query: string;
    addons: FoundAddon[];
  } | null>(null);

  useEffect(() => {
    const loadAddons = async () => {
      const response = await fetch(
        `/api/v1/moderation/database/addons?${query}`,
      ).then((r) => r.json());
      setResult({ query, addons: response.data ?? [] });
    };
    loadAddons();
  }, [query]);

  const addons = result?.query === query ? result.addons : null;

  if (addons && addons.length === 0) {
    return (
      <p className="text-sp-gray-500 dark:text-sp-gray-400">No addons found.</p>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {addons &&
        addons.map((addon) => <AddonCard key={addon.id} addon={addon} />)}
      {!addons &&
        Array.from({ length: limit || 20 }).map((_, index) => (
          <SkeletonElement key={`addon-skeleton-${index}`} className="h-32" />
        ))}
    </div>
  );
};

export default ListAddons;
