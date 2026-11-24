'use client';

import { InnerAddonsSection } from '@/components/feature/catalog/AddonsSection';
import CountryName from '@/components/feature/catalog/CountryName';
import {
  CodeValue,
  EntryMoreMenu,
  ExpandableSections,
  Fact,
  GrayLabel,
  InnerLineSection,
  LineItem,
  LineRow,
  formatNumber,
  labelOf,
} from '@/components/feature/catalog/EntryBlocks';
import EntryHeader from '@/components/feature/catalog/EntryHeader';
import { EntryPictures } from '@/components/feature/catalog/EntryPictures';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import { AIRPORT_TYPES } from '@/schemas/catalog.schema';
import type { AirportDetails, PictureSummary } from '@/db/queries/data';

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

/* Addons and nearby airports, collapsed until opened. */
const AirportSections = ({ airport }: { airport: AirportDetails }) => {
  const { addons, nearbyAirports } = airport;
  if (addons.length === 0 && nearbyAirports.length === 0) return null;

  return (
    <ExpandableSections label="addons and nearby airports">
      <InnerAddonsSection addons={addons} />
      {nearbyAirports.length > 0 && (
        <InnerLineSection title="Nearby airports">
          {nearbyAirports.map(({ id, name, distanceNm }) => (
            <LineRow key={id} caption={`${Math.round(distanceNm)} nm`}>
              <LineItem>{name}</LineItem>
            </LineRow>
          ))}
        </InnerLineSection>
      )}
    </ExpandableSections>
  );
};

/*
 * Airport page: header with its most liked picture, facts, addons and nearby
 * airports, then its pictures.
 */
const Airport = ({
  airport,
  summary,
  flightsims,
}: {
  airport: AirportDetails;
  summary: PictureSummary;
  flightsims: FlightsimOption[];
}) => (
  <div className="flex flex-col gap-4">
    <EntryHeader
      title={airport.name}
      labels={airport.type === 'closed' && <GrayLabel text="Closed" />}
      featured={summary.featured}
      menu={<EntryMoreMenu entryLabel="airport" entryId={airport.id} />}
      footer={<AirportSections airport={airport} />}
    >
      <AirportFacts airport={airport} />
    </EntryHeader>

    <EntryPictures
      summary={summary}
      baseFilter={{ airportId: airport.id }}
      flightsims={flightsims}
      emptyText="No pictures with this airport yet."
    />
  </div>
);

export default Airport;
