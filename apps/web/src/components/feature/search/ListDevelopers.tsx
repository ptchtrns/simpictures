'use client';

import { useEffect, useState } from 'react';
import { DeveloperCard } from './DeveloperCard';
import SkeletonElement from '@/components/common/SkeletonElement';
import type { FoundDeveloper } from '@/db/queries/data';

/* Developer search results, database managers only for now. */
const ListDevelopers = ({
  q,
  type,
  limit,
}: {
  q: string;
  type?: string;
  limit?: number;
}) => {
  const params = new URLSearchParams({ q, limit: String(limit || 100) });
  if (type) params.set('type', type);
  const query = params.toString();

  const [result, setResult] = useState<{
    query: string;
    developers: FoundDeveloper[];
  } | null>(null);

  useEffect(() => {
    const loadDevelopers = async () => {
      const response = await fetch(
        `/api/v1/moderation/database/developers?${query}`,
      ).then((r) => r.json());
      setResult({ query, developers: response.data ?? [] });
    };
    loadDevelopers();
  }, [query]);

  const developers = result?.query === query ? result.developers : null;

  if (developers && developers.length === 0) {
    return (
      <p className="text-sp-gray-500 dark:text-sp-gray-400">
        No developers found.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {developers &&
        developers.map((developer) => (
          <DeveloperCard key={developer.id} developer={developer} />
        ))}
      {!developers &&
        Array.from({ length: limit || 20 }).map((_, index) => (
          <SkeletonElement
            key={`developer-skeleton-${index}`}
            className="h-24"
          />
        ))}
    </div>
  );
};

export default ListDevelopers;
