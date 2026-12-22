import type { ComponentProps } from 'react';

import { EntryCard } from '@/components/feature/search/EntryCard';
import type { AddonSearchFilters } from '@/db/queries/data';
import { formatCount, labelOf } from '@/lib/utils/entryFormat';
import { FIND_LIMIT } from '@/lib/utils/findParams';
import { ADDON_TYPES } from '@/schemas/catalog.schema';
import { findAddons } from '@/services/moderation/catalog.service';
import AddonFilters from './AddonFilters';
import FindResults from './FindResults';

/* Addon search with filters, lists all without a query. */
const FindAddons = ({
  filters,
  ...options
}: { filters: AddonSearchFilters } & ComponentProps<typeof AddonFilters>) => (
  <div className="flex flex-col gap-4">
    <AddonFilters {...options} />
    <FindResults
      searchKey={JSON.stringify(filters)}
      noun="addons"
      load={() => findAddons(filters, FIND_LIMIT)}
      entryKey={(addon) => addon.id}
    >
      {(addon) => (
        <EntryCard
          href={`/addon/${addon.id}`}
          title={addon.name}
          details={[
            [
              ...addon.types.map((type) => labelOf(ADDON_TYPES, type)),
              ...addon.designators,
            ].join(', '),
            formatCount(addon.pictureCount, 'picture'),
          ]}
        />
      )}
    </FindResults>
  </div>
);

export default FindAddons;
