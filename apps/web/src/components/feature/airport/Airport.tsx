'use client';

import CountryName from '@/components/feature/catalog/CountryName';
import {
  CodeValue,
  EntryMoreMenu,
  Fact,
  GrayLabel,
  formatNumber,
  labelOf,
} from '@/components/feature/catalog/EntryBlocks';
import EntryHeader from '@/components/feature/catalog/EntryHeader';
import { EntryPictures } from '@/components/feature/catalog/EntryPictures';
import { EntryAddonTable } from '@/components/feature/data/AddonTables';
import { EntryAirportTable } from '@/components/feature/data/AirportTable';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import { AIRPORT_TYPES } from '@/schemas/catalog.schema';
import type { AirportDetails, PictureSummary } from '@/db/queries/data';
import type { AddonIndexRow } from '@/services/data/data.service';

const AirportFacts = ({ airport }: { airport: AirportDetails }) => {
  const { taken, departures, arrivals } = airport.pictureCounts;

  return (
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
      {airport.municipality && <Fact label="City">{airport.municipality}</Fact>}
      {airport.isoCountry && (
        <Fact label="Country">
          <CountryName code={airport.isoCountry} />
        </Fact>
      )}
      {airport.elevationFt !== null && (
        <Fact label="Elevation">
          {formatNumber(Number(airport.elevationFt))} ft
        </Fact>
      )}
      <Fact label="Pictures taken here">{formatNumber(taken)}</Fact>
      <Fact label="Departures">{formatNumber(departures)}</Fact>
      <Fact label="Arrivals">{formatNumber(arrivals)}</Fact>
    </>
  );
};

/*
 * Airport page: header with its most liked picture and facts, tables of its
 * addons and nearby airports, then its pictures.
 */
const Airport = ({
  airport,
  addons,
  summary,
  flightsims,
}: {
  airport: AirportDetails;
  addons: AddonIndexRow[];
  summary: PictureSummary;
  flightsims: FlightsimOption[];
}) => (
  <div className="flex flex-col gap-4">
    <EntryHeader
      title={airport.name}
      labels={airport.type === 'closed' && <GrayLabel text="Closed" />}
      featured={summary.featured}
      menu={<EntryMoreMenu entryLabel="airport" entryId={airport.id} />}
    >
      <AirportFacts airport={airport} />
    </EntryHeader>

    <EntryAddonTable addons={addons} />
    <EntryAirportTable
      title="Nearby airports"
      airports={airport.nearbyAirports}
      columns={[
        {
          label: 'Distance',
          cell: ({ distanceNm }) => `${Math.round(distanceNm)} nm`,
          numeric: true,
        },
      ]}
    />

    <EntryPictures
      summary={summary}
      baseFilter={{ airportId: airport.id }}
      flightsims={flightsims}
      emptyText="No pictures with this airport yet."
    />
  </div>
);

export default Airport;
