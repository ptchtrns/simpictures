'use client';

import { Fragment, useState } from 'react';
import { useRouter } from 'next/navigation';

import {
  CodeValue,
  CommaList,
  EntryMoreMenu,
  Fact,
  GrayLabel,
  labelOf,
  mutedText,
} from '@/components/feature/catalog/EntryBlocks';
import EntryHeader from '@/components/feature/catalog/EntryHeader';
import { EntryPictures } from '@/components/feature/catalog/EntryPictures';
import AirlineFormModal from '@/components/feature/moderation/database/AirlineFormModal';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import getCountryName from '@/lib/utils/getCountryName';
import countryCodeToEmoji from '@/lib/utils/countryCodeToEmoji';
import { AIRLINE_TYPES } from '@/schemas/catalog.schema';
import type { AirlineDetails, PictureSummary } from '@/db/queries/data';
import AirlineHistory from './AirlineHistory';
import AirlineLink from './AirlineLink';
import { airlineCodes, type AirlineCode } from './airlineCodes';

const codeKey = (code: AirlineCode) => `${code.kind}-${code.code}`;

/*
 * Main current code of each kind as a fact, the first one as the query sorts
 * primary codes first. Other current codes are listed under the facts.
 */
const currentCodes = (airline: AirlineDetails) => {
  const current = airlineCodes(airline).filter(
    (code) => code.status === 'current',
  );
  const main = (['IATA', 'ICAO'] as const).flatMap(
    (kind) => current.find((code) => code.kind === kind) ?? [],
  );
  return { main, other: current.filter((code) => !main.includes(code)) };
};

/* Main codes, each followed by its callsign. */
const CodeFacts = ({ codes }: { codes: AirlineCode[] }) =>
  codes.map((code) => (
    <Fragment key={codeKey(code)}>
      <Fact label={`${code.kind} code`}>
        <CodeValue>{code.code}</CodeValue>
        {code.note && <span className={mutedText}> ({code.note})</span>}
      </Fact>
      {code.callsign && (
        <Fact label="Callsign">
          <CodeValue>{code.callsign}</CodeValue>
        </Fact>
      )}
    </Fragment>
  ));

const OtherCodes = ({ codes }: { codes: AirlineCode[] }) => (
  <p className="mt-1">
    <span className={mutedText}>Also in use: </span>
    <CommaList items={codes} itemKey={codeKey}>
      {(code) => (
        <>
          <span className="font-bold">{code.code}</span>{' '}
          <span className={mutedText}>
            (
            {[`${code.kind} code`, code.callsign, code.note]
              .filter(Boolean)
              .join(', ')}
            )
          </span>
        </>
      )}
    </CommaList>
  </p>
);

/* Codes, type, country, years and related airlines under the name. */
const AirlineFacts = ({ airline }: { airline: AirlineDetails }) => {
  const codes = currentCodes(airline);

  return (
    <>
      <CodeFacts codes={codes.main} />
      {airline.type && (
        <Fact label="Type">{labelOf(AIRLINE_TYPES, airline.type)}</Fact>
      )}
      {airline.country && (
        <Fact label="Country">
          <span aria-hidden="true">{countryCodeToEmoji(airline.country)}</span>{' '}
          {getCountryName(airline.country)}
        </Fact>
      )}
      {airline.foundedYear && (
        <Fact label="Founded">{airline.foundedYear}</Fact>
      )}
      {airline.ceasedYear && <Fact label="Ceased">{airline.ceasedYear}</Fact>}
      {airline.parentId && airline.parentName && (
        <Fact label="Part of">
          <AirlineLink id={airline.parentId} name={airline.parentName} />
        </Fact>
      )}
      {airline.subsidiaries.length > 0 && (
        <Fact label="Subsidiaries">
          <CommaList
            items={airline.subsidiaries}
            itemKey={(subsidiary) => subsidiary.id}
          >
            {(subsidiary) => (
              <>
                <AirlineLink id={subsidiary.id} name={subsidiary.name} />
                {subsidiary.ceasedYear && (
                  <span className={mutedText}>
                    {' '}
                    (ceased {subsidiary.ceasedYear})
                  </span>
                )}
              </>
            )}
          </CommaList>
        </Fact>
      )}
      {codes.other.length > 0 && <OtherCodes codes={codes.other} />}
    </>
  );
};

/*
 * Airline page: header with its most liked picture, codes, facts and history,
 * then its pictures.
 */
const Airline = ({
  airline,
  summary,
  flightsims,
}: {
  airline: AirlineDetails;
  summary: PictureSummary;
  flightsims: FlightsimOption[];
}) => {
  const router = useRouter();
  const [editing, setEditing] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <EntryHeader
        title={airline.name}
        labels={airline.ceasedYear && <GrayLabel text="Ceased" />}
        subtitle={airline.legalName !== airline.name && airline.legalName}
        featured={summary.featured}
        menu={
          <EntryMoreMenu
            entryLabel="airline"
            reportTarget="airline"
            entryId={airline.id}
            onEdit={() => setEditing(true)}
          />
        }
        footer={<AirlineHistory airline={airline} />}
      >
        <AirlineFacts airline={airline} />
      </EntryHeader>

      <EntryPictures
        summary={summary}
        baseFilter={{ airlineIds: [airline.id] }}
        flightsims={flightsims}
        emptyText="No pictures with this airline yet."
      />

      <AirlineFormModal
        isOpen={editing}
        onClose={() => setEditing(false)}
        onSaved={() => {
          setEditing(false);
          router.refresh();
        }}
        airlineId={airline.id}
      />
    </div>
  );
};

export default Airline;
