'use client';

import {
  CodeValue,
  CommaList,
  ExpandableSections,
  Fact,
  formatNumber,
} from '@/components/feature/catalog/EntryBlocks';
import EntryHeader from '@/components/feature/catalog/EntryHeader';
import { EntryPictures } from '@/components/feature/catalog/EntryPictures';
import PicturedSection from '@/components/feature/catalog/PicturedSection';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import type { AirframeDetails, PictureSummary } from '@/db/queries/data';

/* Airlines and addons it was pictured with, collapsed until opened. */
const AirframeSections = ({ airframe }: { airframe: AirframeDetails }) => {
  const { airlines, aircraft, addons } = airframe;
  if (![airlines, aircraft, addons].some(({ length }) => length > 0))
    return null;

  return (
    <ExpandableSections label="airlines and addons">
      <PicturedSection
        title="Pictured with"
        rows={[
          { caption: 'Airlines', entries: airlines, hrefBase: '/airline' },
          { caption: 'Aircraft', entries: aircraft, hrefBase: '/addon' },
          { caption: 'Addons', entries: addons, hrefBase: '/addon' },
        ]}
      />
    </ExpandableSections>
  );
};

/*
 * Airframe page: header with its most liked picture, the airlines and addons
 * it was pictured with, then its pictures.
 */
const Airframe = ({
  airframe,
  summary,
  flightsims,
}: {
  airframe: AirframeDetails;
  summary: PictureSummary;
  flightsims: FlightsimOption[];
}) => (
  <div className="flex flex-col gap-4">
    <EntryHeader
      title={airframe.registration}
      featured={summary.featured}
      footer={<AirframeSections airframe={airframe} />}
    >
      {airframe.designators.length > 0 && (
        <Fact
          label={
            airframe.designators.length === 1
              ? 'Aircraft type'
              : 'Aircraft types'
          }
        >
          <CommaList
            items={airframe.designators}
            itemKey={(designator) => designator}
          >
            {(designator) => <CodeValue>{designator}</CodeValue>}
          </CommaList>
        </Fact>
      )}
      <Fact label="Pictures">{formatNumber(summary.pictureCount)}</Fact>
    </EntryHeader>

    <EntryPictures
      summary={summary}
      baseFilter={{ aircraftRegistration: airframe.key }}
      flightsims={flightsims}
      emptyText="No pictures with this airframe yet."
    />
  </div>
);

export default Airframe;
