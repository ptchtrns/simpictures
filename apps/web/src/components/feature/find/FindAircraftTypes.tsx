import { EntryCard } from '@/components/feature/search/EntryCard';
import { labelOf } from '@/lib/utils/entryFormat';
import { FIND_LIMIT } from '@/lib/utils/findParams';
import { AIRCRAFT_CLASSES } from '@/schemas/catalog.schema';
import { searchAircraftTypes } from '@/services/moderation/catalog.service';
import FindResults from './FindResults';

const FindAircraftTypes = ({ q }: { q: string }) => (
  <FindResults
    searchKey={q}
    noun="aircraft types"
    load={() => searchAircraftTypes(q, { limit: FIND_LIMIT })}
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
  </FindResults>
);

export default FindAircraftTypes;
