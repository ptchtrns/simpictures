import { EntryCard } from '@/components/feature/search/EntryCard';
import { formatCount } from '@/lib/utils/entryFormat';
import { FIND_LIMIT } from '@/lib/utils/findParams';
import { findAirframes } from '@/services/data/data.service';
import FindResults from './FindResults';

const FindAirframes = ({ q }: { q: string }) => (
  <FindResults
    searchKey={q}
    noun="airframes"
    load={() => findAirframes(q, FIND_LIMIT)}
    entryKey={(airframe) => airframe.key}
  >
    {(airframe) => (
      <EntryCard
        href={`/airframe/${airframe.key}`}
        title={airframe.registration}
        details={[
          [...airframe.designators, ...airframe.airlines].join(', '),
          formatCount(airframe.pictureCount, 'picture'),
        ]}
      />
    )}
  </FindResults>
);

export default FindAirframes;
