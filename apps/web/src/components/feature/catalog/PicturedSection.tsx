import type { ReactNode } from 'react';

import type { PicturedEntry } from '@/db/queries/data';
import {
  EntryLink,
  InnerLineSection,
  LineItem,
  LineRow,
  formatCount,
  mutedText,
} from './EntryBlocks';

type PicturedRow = {
  caption: string;
  // Entries without a count show their name only
  entries: (Omit<PicturedEntry, 'pictureCount'> & { pictureCount?: number })[];
  // Entry page of the kind, names are plain text without one
  hrefBase?: string;
};

/*
 * Entries with their picture counts inside an entry header, one row per kind,
 * empty ones left out.
 */
const PicturedSection = ({
  title,
  rows,
}: {
  title: string;
  rows: PicturedRow[];
}) => {
  const shown = rows.filter(({ entries }) => entries.length > 0);
  if (shown.length === 0) return null;

  return (
    <InnerLineSection title={title}>
      {shown.map(({ caption, entries, hrefBase }) => (
        <LineRow key={caption} caption={caption} columns>
          {entries.map(({ id, name, pictureCount }) => {
            const label: ReactNode = hrefBase ? (
              <EntryLink href={`${hrefBase}/${id}`}>{name}</EntryLink>
            ) : (
              name
            );
            return (
              <LineItem key={id}>
                {label}
                {pictureCount !== undefined && (
                  <span className={mutedText}>
                    {' '}
                    ({formatCount(pictureCount, 'picture')})
                  </span>
                )}
              </LineItem>
            );
          })}
        </LineRow>
      ))}
    </InnerLineSection>
  );
};

export default PicturedSection;
