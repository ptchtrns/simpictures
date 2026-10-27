'use client';

import { useEffect, useState } from 'react';
import { AirlineCard } from './AirlineCard';
import SkeletonElement from '@/components/common/SkeletonElement';
import type { FoundAirline } from '@/db/queries/data';

/* Airline search results, database managers only for now. */
const ListAirlines = ({ q, limit }: { q: string; limit?: number }) => {
  const [result, setResult] = useState<{
    q: string;
    airlines: FoundAirline[];
  } | null>(null);

  useEffect(() => {
    if (!q) return;
    const loadAirlines = async () => {
      const response = await fetch(
        `/api/v1/moderation/database/airlines?${new URLSearchParams({ q, limit: String(limit || 100) })}`,
      ).then((r) => r.json());
      setResult({ q, airlines: response.data ?? [] });
    };
    loadAirlines();
  }, [q, limit]);

  const airlines = result?.q === q ? result.airlines : null;

  if (airlines && airlines.length === 0) {
    return (
      <p className="text-sp-gray-500 dark:text-sp-gray-400">
        No airlines found.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {airlines &&
        airlines.map((airline) => (
          <AirlineCard key={airline.id} airline={airline} />
        ))}
      {q &&
        !airlines &&
        Array.from({ length: limit || 20 }).map((_, index) => (
          <SkeletonElement key={`airline-skeleton-${index}`} className="h-32" />
        ))}
    </div>
  );
};

export default ListAirlines;
