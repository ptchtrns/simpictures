'use client';

import Link from 'next/link';

import {
  EntryLink,
  EntryMoreMenu,
  Fact,
  formatNumber,
} from '@/components/feature/catalog/EntryBlocks';
import EntryHeader from '@/components/feature/catalog/EntryHeader';
import { EntryPictures } from '@/components/feature/catalog/EntryPictures';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import { flightsimAnchor } from '@/lib/utils/flightsimAnchor';
import type { FlightsimDetails, PictureSummary } from '@/db/queries/data';
import type { EntryPicturesData } from '@/services/pictures/entryPictures.service';

/*
 * Flight simulator page: header with its most liked picture and a link to its
 * addons, then its pictures.
 */
const Flightsim = ({
  flightsim,
  summary,
  pictures,
  flightsims,
}: {
  flightsim: FlightsimDetails;
  summary: PictureSummary;
  pictures: EntryPicturesData;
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
    >
      <Fact label="Addons">
        {flightsim.addonCount > 0 ? (
          <Link
            href={`/data/addons#${flightsimAnchor(flightsim.shortName)}`}
            className="link-underline"
          >
            {formatNumber(flightsim.addonCount)}
          </Link>
        ) : (
          formatNumber(flightsim.addonCount)
        )}
      </Fact>
      <Fact label="Pictures">{formatNumber(summary.pictureCount)}</Fact>
    </EntryHeader>

    <EntryPictures
      summary={summary}
      pictures={pictures}
      flightsims={flightsims}
      emptyText="No pictures with this flight simulator yet."
    />
  </div>
);

export default Flightsim;
