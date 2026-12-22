import { EntryCard } from '@/components/feature/search/EntryCard';
import { formatCount, labelOf } from '@/lib/utils/entryFormat';
import { FIND_LIMIT } from '@/lib/utils/findParams';
import { DEVELOPER_TYPES } from '@/schemas/catalog.schema';
import { findDevelopers } from '@/services/moderation/catalog.service';
import DeveloperFilters from './DeveloperFilters';
import FindResults from './FindResults';

/* Developer search with a type filter, lists all without a query. */
const FindDevelopers = ({
  filters,
}: {
  filters: Parameters<typeof findDevelopers>[0];
}) => (
  <div className="flex flex-col gap-4">
    <DeveloperFilters />
    <FindResults
      searchKey={JSON.stringify(filters)}
      noun="developers"
      load={() => findDevelopers(filters, FIND_LIMIT)}
      entryKey={(developer) => developer.id}
    >
      {(developer) => (
        <EntryCard
          href={`/developer/${developer.id}`}
          title={developer.name}
          details={[
            [
              developer.type && labelOf(DEVELOPER_TYPES, developer.type),
              formatCount(developer.addonCount, 'addon'),
            ]
              .filter(Boolean)
              .join(', '),
          ]}
        />
      )}
    </FindResults>
  </div>
);

export default FindDevelopers;
