import { EntryCard } from '@/components/feature/search/EntryCard';
import { formatCount } from '@/lib/utils/entryFormat';
import { FIND_LIMIT } from '@/lib/utils/findParams';
import { findFlightsims } from '@/services/data/data.service';
import FindResults from './FindResults';

const FindFlightsims = ({ q }: { q: string }) => (
  <FindResults
    searchKey={q}
    noun="flight simulators"
    load={() => findFlightsims(q, FIND_LIMIT)}
    entryKey={(flightsim) => flightsim.id}
  >
    {(flightsim) => (
      <EntryCard
        href={`/flightsim/${flightsim.shortName}`}
        title={flightsim.name}
        details={[
          flightsim.developerName,
          formatCount(flightsim.pictureCount, 'picture'),
        ]}
      />
    )}
  </FindResults>
);

export default FindFlightsims;
