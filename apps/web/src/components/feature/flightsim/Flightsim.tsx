'use client';

import { InnerAddonsSection } from '@/components/feature/catalog/AddonsSection';
import {
  EntryLink,
  EntryMoreMenu,
  ExpandableSections,
  Fact,
  formatNumber,
  labelOf,
} from '@/components/feature/catalog/EntryBlocks';
import EntryHeader from '@/components/feature/catalog/EntryHeader';
import { EntryPictures } from '@/components/feature/catalog/EntryPictures';
import PicturedSection from '@/components/feature/catalog/PicturedSection';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import { ADDON_COMPATIBILITY } from '@/schemas/catalog.schema';
import type { FlightsimDetails, PictureSummary } from '@/db/queries/data';

/* Addons with their compatibility and most pictured entries, collapsed. */
const FlightsimSections = ({ flightsim }: { flightsim: FlightsimDetails }) => {
  const { addons, topAirports, topAircraft } = flightsim;
  if (![addons, topAirports, topAircraft].some(({ length }) => length > 0))
    return null;

  return (
    <ExpandableSections label="addons and most pictured">
      <InnerAddonsSection
        addons={addons.map(({ compatibility, includedWithSim, ...addon }) => ({
          ...addon,
          note: [
            labelOf(ADDON_COMPATIBILITY, compatibility),
            includedWithSim && 'included with the sim',
          ]
            .filter(Boolean)
            .join(', '),
        }))}
      />
      <PicturedSection
        title="Most pictured"
        rows={[
          { caption: 'Airports', entries: topAirports },
          { caption: 'Aircraft', entries: topAircraft, hrefBase: '/addon' },
        ]}
      />
    </ExpandableSections>
  );
};

/*
 * Flight simulator page: header with its most liked picture, its addons with
 * their compatibility, most pictured airports and aircraft, then its pictures.
 */
const Flightsim = ({
  flightsim,
  summary,
  flightsims,
}: {
  flightsim: FlightsimDetails;
  summary: PictureSummary;
  flightsims: FlightsimOption[];
}) => (
  <div className="flex flex-col gap-4">
    <EntryHeader
      title={flightsim.name}
      subtitle={
        <>
          By{' '}
          <EntryLink href={`/developer/${flightsim.developerId}`}>
            {flightsim.developerName}
          </EntryLink>
        </>
      }
      featured={summary.featured}
      menu={
        <EntryMoreMenu entryLabel="flight simulator" entryId={flightsim.id} />
      }
      footer={<FlightsimSections flightsim={flightsim} />}
    >
      <Fact label="Addons">{formatNumber(flightsim.addons.length)}</Fact>
      <Fact label="Pictures">{formatNumber(summary.pictureCount)}</Fact>
    </EntryHeader>

    <EntryPictures
      summary={summary}
      baseFilter={{ flightsimIds: [flightsim.id] }}
      flightsims={flightsims}
      emptyText="No pictures with this flight simulator yet."
    />
  </div>
);

export default Flightsim;
