'use client';

import { Fragment, type Key, type ReactNode, useEffect, useState } from 'react';
import SkeletonElement from '@/components/common/SkeletonElement';

/* Search results of an entry kind, database managers only for now. */
const ListEntries = <T,>({
  q,
  path,
  emptyText,
  entryKey,
  children,
}: {
  q: string;
  // Search route of the kind under /api/v1/moderation/database
  path: string;
  emptyText: string;
  entryKey: (entry: T) => Key;
  // Card of an entry
  children: (entry: T) => ReactNode;
}) => {
  const [result, setResult] = useState<{ q: string; entries: T[] } | null>(
    null,
  );

  useEffect(() => {
    if (!q) return;
    let stale = false;
    const loadEntries = async () => {
      const response = await fetch(
        `/api/v1/moderation/database/${path}?${new URLSearchParams({ q, limit: '100' })}`,
      ).then((r) => r.json());
      if (!stale) setResult({ q, entries: response.data ?? [] });
    };
    loadEntries();
    return () => {
      stale = true;
    };
  }, [q, path]);

  const entries = result?.q === q ? result.entries : null;

  if (entries && entries.length === 0) {
    return (
      <p className="text-sp-gray-500 dark:text-sp-gray-400">{emptyText}</p>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {entries?.map((entry) => (
        <Fragment key={entryKey(entry)}>{children(entry)}</Fragment>
      ))}
      {q &&
        !entries &&
        Array.from({ length: 20 }).map((_, index) => (
          <SkeletonElement key={`entry-skeleton-${index}`} className="h-32" />
        ))}
    </div>
  );
};

export default ListEntries;
