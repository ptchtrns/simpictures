'use client';

import AirportMetar from '@/components/feature/airport/AirportMetar';
import CountryLink from '@/components/feature/catalog/CountryLink';
import {
  CodeValue,
  CommaList,
  EntryLink,
  EntryMoreMenu,
  Fact,
  GrayLabel,
  formatNumber,
  labelOf,
  mutedText,
} from '@/components/feature/catalog/EntryBlocks';
import EntryHeader from '@/components/feature/catalog/EntryHeader';
import { EntryPictures } from '@/components/feature/catalog/EntryPictures';
import { EntryAddonTable } from '@/components/feature/data/AddonTables';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import { AIRPORT_TYPES } from '@/schemas/catalog.schema';
import type { SummaryShortcut } from '@/components/feature/picture/CatalogPictures';
import type { AirportDetails, PictureSummary } from '@/db/queries/data';
import type { EntryPicturesData } from '@/services/pictures/entryPictures.service';
import type { AddonIndexRow } from '@/services/data/data.service';
import type { Metar } from '@/services/data/metar.service';

/* Codes, type, elevation and nearby airports, the place is under the name. */
const AirportFacts = ({ airport }: { airport: AirportDetails }) => (
  <>
    {airport.gpsCode ? (
      <Fact label={airport.gpsCode.length === 4 ? 'ICAO code' : 'Code'}>
        <CodeValue>{airport.gpsCode}</CodeValue>
      </Fact>
    ) : (
      <Fact label="Identifier">
        <CodeValue>{airport.ident}</CodeValue>
      </Fact>
    )}
    {airport.iataCode && (
      <Fact label="IATA code">
        <CodeValue>{airport.iataCode}</CodeValue>
      </Fact>
    )}
    {airport.type && airport.type !== 'closed' && (
      <Fact label="Type">{labelOf(AIRPORT_TYPES, airport.type)}</Fact>
    )}
    {airport.elevationFt !== null && (
      <Fact label="Elevation">
        {formatNumber(Number(airport.elevationFt))} ft
      </Fact>
    )}
    {airport.nearbyAirports.length > 0 && (
      <Fact label="Nearby airports">
        <CommaList items={airport.nearbyAirports} itemKey={({ id }) => id}>
          {({ code, name, distanceNm }) => (
            <span className="whitespace-nowrap">
              <EntryLink href={`/airport/${code}`} title={name}>
                {code}
              </EntryLink>{' '}
              <span className={mutedText}>{Math.round(distanceNm)} nm</span>
            </span>
          )}
        </CommaList>
      </Fact>
    )}
  </>
);

// Filters to the pictures taken at the airport, when they are only some.
// The filter finds airports by their GPS code.
const takenShortcut = (
  { gpsCode, takenPictureCount }: AirportDetails,
  { pictureCount }: PictureSummary,
): SummaryShortcut | undefined =>
  gpsCode && takenPictureCount > 0 && takenPictureCount < pictureCount
    ? {
        label: `${formatNumber(takenPictureCount)} taken here`,
        filter: { locationAirportIcaos: [gpsCode] },
      }
    : undefined;

/*
 * Airport page: header with its most liked picture, place, facts and METAR,
 * a table of its addons, then its pictures.
 */
const Airport = ({
  airport,
  addons,
  metar,
  summary,
  pictures,
  flightsims,
}: {
  airport: AirportDetails;
  addons: AddonIndexRow[];
  // Left out when the airport has none or it can't be fetched
  metar: Metar | null;
  summary: PictureSummary;
  pictures: EntryPicturesData;
  flightsims: FlightsimOption[];
}) => (
  <div className="flex flex-col gap-4">
    <EntryHeader
      title={airport.name}
      labels={airport.type === 'closed' && <GrayLabel text="Closed" />}
      subtitle={
        (airport.municipality || airport.isoCountry) && (
          <>
            {airport.municipality}
            {airport.municipality && airport.isoCountry && ', '}
            {airport.isoCountry && <CountryLink code={airport.isoCountry} />}
          </>
        )
      }
      featured={summary.featured}
      menu={<EntryMoreMenu entryLabel="airport" entryId={airport.id} />}
      footer={metar && <AirportMetar metar={metar} />}
    >
      <AirportFacts airport={airport} />
    </EntryHeader>

    <EntryAddonTable addons={addons} />

    <EntryPictures
      summary={summary}
      pictures={pictures}
      shortcut={takenShortcut(airport, summary)}
      flightsims={flightsims}
      emptyText="No pictures with this airport yet."
    />
  </div>
);

export default Airport;
