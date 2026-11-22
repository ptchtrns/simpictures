'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import BlockElement from '@/components/common/BlockElement';
import { LabelDiv } from '@/components/common/Label';
import {
  EntryMoreMenu,
  Fact,
  Row,
  Section,
  formatDay,
  grayLabel,
  labelOf,
  mutedText,
} from '@/components/feature/catalog/EntryBlocks';
import AirlineFormModal from '@/components/feature/moderation/database/AirlineFormModal';
import CatalogPictures, {
  CatalogPicturesSkeleton,
} from '@/components/feature/picture/CatalogPictures';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import { pictureFilterFields } from '@/components/feature/picture/pictureListOptions';
import getCountryName from '@/lib/utils/getCountryName';
import countryCodeToEmoji from '@/lib/utils/countryCodeToEmoji';
import {
  AIRLINE_RELATION_KINDS,
  AIRLINE_TYPES,
} from '@/schemas/catalog.schema';
import type { AirlineDetails, AirlineRowStatus } from '@/db/queries/data';

type RelationKind = (typeof AIRLINE_RELATION_KINDS)[number]['value'];

// IATA codes and ICAO designators shown side by side.
type AirlineCode = {
  code: string;
  kind: 'IATA' | 'ICAO';
  callsign: string | null;
  note: string | null;
  validFrom: string | null;
  validTo: string | null;
  status: AirlineRowStatus;
};

// Relations pointing to this airline, read from its side.
const INCOMING_RELATION_LABELS: Record<RelationKind, string> = {
  succeeded_by: 'Successor of',
  merged_into: 'Absorbed',
  renamed_to: 'Renamed from',
  brand_to: 'Took over the brand of',
  assets_to: 'Took over the assets of',
  operates_for: 'Flown by',
};

// Ranges are half-open, validTo is the first day no longer in use.
const formatRange = (validFrom: string | null, validTo: string | null) => {
  if (validFrom && validTo)
    return `From ${formatDay(validFrom)} until ${formatDay(validTo)}`;
  if (validFrom) return `Since ${formatDay(validFrom)}`;
  if (validTo) return `Until ${formatDay(validTo)}`;
  return null;
};

// Successions take effect on a single day, operators fly for a period.
const relationDates = (relation: {
  kind: RelationKind;
  validFrom: string | null;
  validTo: string | null;
}) =>
  relation.kind === 'operates_for'
    ? formatRange(relation.validFrom, relation.validTo)
    : relation.validFrom && `On ${formatDay(relation.validFrom)}`;

// IATA first, then ICAO, each primary first as sorted by the query.
const airlineCodes = (airline: AirlineDetails): AirlineCode[] => [
  ...airline.iataCodes.map((code) => ({
    code: code.iata,
    kind: 'IATA' as const,
    callsign: null,
    note: null,
    validFrom: code.validFrom,
    validTo: code.validTo,
    status: code.status,
  })),
  ...airline.designators.map((designator) => ({
    code: designator.icao,
    kind: 'ICAO' as const,
    callsign: designator.callsign,
    note: designator.note,
    validFrom: designator.validFrom,
    validTo: designator.validTo,
    status: designator.status,
  })),
];

// Upcoming codes first, then the most recently retired.
const byRecency = (a: AirlineCode, b: AirlineCode) => {
  if (a.status !== b.status) return a.status === 'upcoming' ? -1 : 1;
  const end = (code: AirlineCode) => code.validTo ?? code.validFrom ?? '';
  return end(b).localeCompare(end(a));
};

const StatusLabel = ({ status }: { status: AirlineRowStatus }) =>
  status === 'current' ? null : (
    <LabelDiv
      text={status === 'former' ? 'Former' : 'Upcoming'}
      className={`${grayLabel} mb-0`}
    />
  );

/* Current code with its callsign, shown big under the airline name. */
const CodeTile = ({ code }: { code: AirlineCode }) => (
  <BlockElement
    bgVariant="alternative"
    className="px-4 py-3 flex flex-col gap-0.5 min-w-28 max-w-full"
  >
    <span className="text-2xl font-bold leading-snug">{code.code}</span>
    <span className={mutedText}>{code.kind} code</span>
    {code.callsign && (
      <span className="font-semibold break-words">{code.callsign}</span>
    )}
    {code.note && (
      <span className={`${mutedText} break-words`}>{code.note}</span>
    )}
  </BlockElement>
);

const AirlineLink = ({ id, name }: { id: number; name: string }) => (
  <Link href={`/airline/${id}`} className="underline underline-offset-2">
    {name}
  </Link>
);

/* Airline page with its codes, former names, related airlines and pictures. */
const Airline = ({
  airline,
  flightsims,
}: {
  airline: AirlineDetails;
  flightsims: FlightsimOption[];
}) => {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const codes = airlineCodes(airline);
  const currentCodes = codes.filter((code) => code.status === 'current');
  const pastCodes = codes
    .filter((code) => code.status !== 'current')
    .sort(byRecency);
  const hasRelations =
    airline.relations.length > 0 ||
    airline.incomingRelations.length > 0 ||
    airline.subsidiaries.length > 0;

  return (
    <div className="flex flex-col gap-4">
      <BlockElement className="p-6">
        <div className="flex items-start gap-4">
          <div className="grow min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="text-3xl font-bold break-words">{airline.name}</h1>
              {airline.ceasedYear && (
                <LabelDiv text="Ceased" className={`${grayLabel} mb-0`} />
              )}
            </div>
            {airline.legalName && airline.legalName !== airline.name && (
              <span className={`block mt-1 ${mutedText}`}>
                {airline.legalName}
              </span>
            )}
          </div>
          <EntryMoreMenu
            entryLabel="airline"
            reportTarget="airline"
            entryId={airline.id}
            onEdit={() => setEditing(true)}
          />
        </div>

        {currentCodes.length > 0 && (
          <div className="flex flex-wrap gap-2 md:gap-4 mt-6">
            {currentCodes.map((code) => (
              <CodeTile key={`${code.kind}-${code.code}`} code={code} />
            ))}
          </div>
        )}

        <div className="mt-6">
          {airline.type && (
            <Fact label="Type">{labelOf(AIRLINE_TYPES, airline.type)}</Fact>
          )}
          {airline.country && (
            <Fact label="Country">
              <span aria-hidden="true">
                {countryCodeToEmoji(airline.country)}
              </span>{' '}
              {getCountryName(airline.country)}
            </Fact>
          )}
          {airline.foundedYear && (
            <Fact label="Founded">{airline.foundedYear}</Fact>
          )}
          {airline.ceasedYear && (
            <Fact label="Ceased">{airline.ceasedYear}</Fact>
          )}
          {airline.parentId && airline.parentName && (
            <Fact label="Part of">
              <AirlineLink id={airline.parentId} name={airline.parentName} />
            </Fact>
          )}
          <Fact label="Pictures">{airline.pictureCount}</Fact>
        </div>
      </BlockElement>

      {(pastCodes.length > 0 || airline.names.length > 0 || hasRelations) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {hasRelations && (
            <Section title="Related airlines">
              {airline.relations.map((relation, index) => (
                <Row
                  key={`out-${index}`}
                  caption={labelOf(AIRLINE_RELATION_KINDS, relation.kind)}
                  title={
                    <AirlineLink
                      id={relation.airlineId}
                      name={relation.airlineName}
                    />
                  }
                  labels={
                    relation.kind === 'operates_for' && (
                      <StatusLabel status={relation.status} />
                    )
                  }
                  details={[relationDates(relation)]}
                />
              ))}
              {airline.incomingRelations.map((relation, index) => (
                <Row
                  key={`in-${index}`}
                  caption={INCOMING_RELATION_LABELS[relation.kind]}
                  title={
                    <AirlineLink
                      id={relation.airlineId}
                      name={relation.airlineName}
                    />
                  }
                  labels={
                    relation.kind === 'operates_for' && (
                      <StatusLabel status={relation.status} />
                    )
                  }
                  details={[relationDates(relation)]}
                />
              ))}
              {airline.subsidiaries.map((subsidiary) => (
                <Row
                  key={`sub-${subsidiary.id}`}
                  caption="Owns"
                  title={
                    <AirlineLink id={subsidiary.id} name={subsidiary.name} />
                  }
                  labels={
                    subsidiary.ceasedYear && (
                      <LabelDiv text="Ceased" className={`${grayLabel} mb-0`} />
                    )
                  }
                  details={[]}
                />
              ))}
            </Section>
          )}

          {pastCodes.length > 0 && (
            <Section title="Code history">
              {pastCodes.map((code, index) => (
                <Row
                  key={index}
                  caption={`${code.kind} code`}
                  title={[code.code, code.callsign].filter(Boolean).join(' ')}
                  labels={<StatusLabel status={code.status} />}
                  details={[
                    code.note,
                    formatRange(code.validFrom, code.validTo),
                  ]}
                />
              ))}
            </Section>
          )}

          {airline.names.length > 0 && (
            <Section title="Other names">
              {airline.names.map((name, index) => (
                <Row
                  key={index}
                  caption={name.kind === 'legal' ? 'Legal name' : undefined}
                  title={name.name}
                  labels={<StatusLabel status={name.status} />}
                  details={[formatRange(name.validFrom, name.validTo)]}
                />
              ))}
            </Section>
          )}
        </div>
      )}

      {airline.pictureCount > 0 ? (
        <Suspense fallback={<CatalogPicturesSkeleton />}>
          <CatalogPictures
            baseFilter={{ airlineIds: [airline.id] }}
            fields={pictureFilterFields.filter(
              (field) => field !== 'airlineIds',
            )}
            flightsims={flightsims}
          />
        </Suspense>
      ) : (
        <>
          <h2 className="text-lg font-bold mt-2">Pictures</h2>
          <p className="text-sp-gray-500 dark:text-sp-gray-400">
            No pictures with this airline yet.
          </p>
        </>
      )}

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
