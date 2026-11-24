'use client';

import { labelOf } from '@/components/feature/catalog/EntryBlocks';
import { AIRCRAFT_CLASSES } from '@/schemas/catalog.schema';
import type { FoundAircraftType } from '@/db/queries/catalog';
import { EntryCard } from './EntryCard';
import ListEntries from './ListEntries';

/* Aircraft type search results. */
const ListAircraftTypes = ({ q }: { q: string }) => (
  <ListEntries<FoundAircraftType>
    q={q}
    path="aircraft-types"
    emptyText="No aircraft types found."
    entryKey={(type) => type.id}
  >
    {(type) => (
      <EntryCard
        href={`/aircraft-type/${type.designator}`}
        title={type.designator}
        details={[
          type.models.slice(0, 3).join(', '),
          [
            type.class && labelOf(AIRCRAFT_CLASSES, type.class),
            type.withdrawnAt && 'Withdrawn',
          ]
            .filter(Boolean)
            .join(', '),
        ]}
      />
    )}
  </ListEntries>
);

export default ListAircraftTypes;
