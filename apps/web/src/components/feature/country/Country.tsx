'use client';

import {
  CodeValue,
  Fact,
  formatNumber,
} from '@/components/feature/catalog/EntryBlocks';
import EntryHeader from '@/components/feature/catalog/EntryHeader';
import { EntryPictures } from '@/components/feature/catalog/EntryPictures';
import { EntryAddonTable } from '@/components/feature/data/AddonTables';
import { EntryAirlineTable } from '@/components/feature/data/AirlineTables';
import { EntryAirportTable } from '@/components/feature/data/AirportTable';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import countryCodeToEmoji from '@/lib/utils/countryCodeToEmoji';
import type { CountryDetails, PictureSummary } from '@/db/queries/data';
import type { EntryPicturesData } from '@/services/pictures/entryPictures.service';
import type { AddonIndexRow } from '@/services/data/data.service';

// Rows of each table until it is expanded.
const MAX_ROWS = 5;

/*
 * Country page: header with its most liked picture, tables of its airlines,
 * airports and their addons, then the pictures taken in it.
 */
const Country = ({
  country,
  addons,
  summary,
  pictures,
  flightsims,
}: {
  country: CountryDetails;
  addons: AddonIndexRow[];
  summary: PictureSummary;
  pictures: EntryPicturesData;
  flightsims: FlightsimOption[];
}) => (
  <div className="flex flex-col gap-4">
    <EntryHeader
      title={country.name}
      labels={
        <span aria-hidden="true" className="text-3xl">
          {countryCodeToEmoji(country.code)}
        </span>
      }
      featured={summary.featured}
    >
      <Fact label="Country code">
        <CodeValue>{country.code}</CodeValue>
      </Fact>
      <Fact label="Airlines">{formatNumber(country.airlines.length)}</Fact>
      <Fact label="Addons">{formatNumber(addons.length)}</Fact>
      <Fact label="Pictures">{formatNumber(summary.pictureCount)}</Fact>
    </EntryHeader>

    <EntryAirlineTable airlines={country.airlines} maxRows={MAX_ROWS} />
    <EntryAirportTable
      title="Airports"
      airports={country.airports}
      maxRows={MAX_ROWS}
      columns={[
        {
          label: 'Addons',
          cell: ({ addonCount }) => formatNumber(addonCount),
          numeric: true,
        },
        {
          label: 'Pictures',
          cell: ({ pictureCount }) => formatNumber(pictureCount),
          numeric: true,
        },
      ]}
    />
    <EntryAddonTable addons={addons} maxRows={MAX_ROWS} />

    <EntryPictures
      summary={summary}
      pictures={pictures}
      flightsims={flightsims}
      emptyText="No pictures taken in this country yet."
    />
  </div>
);

export default Country;
