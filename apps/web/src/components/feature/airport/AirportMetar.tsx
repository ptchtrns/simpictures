import { mutedText } from '@/components/feature/catalog/EntryBlocks';
import { displayTimestamp } from '@/lib/utils/displayTimestamp';
import type { Metar } from '@/services/data/metar.service';

/* Latest METAR of the airport, for the header footer. The report starts with
 * its type, so it needs no title. */
const AirportMetar = ({ metar }: { metar: Metar }) => (
  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
    <p className="min-w-0 font-mono break-words">{metar.raw}</p>
    <span className={mutedText}>
      Observed {displayTimestamp(new Date(metar.observedAt))} UTC
    </span>
  </div>
);

export default AirportMetar;
