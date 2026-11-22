'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';

import BlockElement from '@/components/common/BlockElement';
import {
  GrayLabel,
  formatDay,
  labelOf,
  mutedText,
} from '@/components/feature/catalog/EntryBlocks';
import {
  AIRLINE_NAME_KINDS,
  AIRLINE_RELATION_KINDS,
} from '@/schemas/catalog.schema';
import type { AirlineDetails, AirlineRowStatus } from '@/db/queries/data';

type RelationKind = (typeof AIRLINE_RELATION_KINDS)[number]['value'];

// IATA codes and ICAO designators shown side by side.
export type AirlineCode = {
  code: string;
  kind: 'IATA' | 'ICAO';
  callsign: string | null;
  note: string | null;
  validFrom: string | null;
  validTo: string | null;
  status: AirlineRowStatus;
};

// IATA first, then ICAO, each primary first as sorted by the query.
export const airlineCodes = (airline: AirlineDetails): AirlineCode[] => [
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

// Links of the airline page underline on hover only, as most of them are
// titles that already stand out.
export const airlinePageLink = 'underline-offset-2 hover:underline';

export const AirlineLink = ({ id, name }: { id: number; name: string }) => (
  <Link href={`/airline/${id}`} className={airlinePageLink}>
    {name}
  </Link>
);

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

type Dated = { validFrom: string | null; validTo: string | null };

// Successions take effect on a single day, operators fly for a period.
const relationDates = (relation: Dated & { kind: RelationKind }) =>
  relation.kind === 'operates_for'
    ? formatRange(relation.validFrom, relation.validTo)
    : relation.validFrom && `On ${formatDay(relation.validFrom)}`;

type HistoryEvent = {
  key: string;
  // YYYY or YYYY-MM-DD, sorts as a string. Null for undated rows.
  date: string | null;
  // Rows known only by their end are placed there, marked as such
  endsOnly?: boolean;
  // Orders the event within its year when it differs from date
  sortKey?: string;
  label?: string;
  title: ReactNode;
  details: (string | null | undefined)[];
};

// A range is placed at its start, or at its end when only that is known.
const placed = ({ validFrom, validTo }: Dated) => ({
  date: validFrom ?? validTo,
  endsOnly: !validFrom && !!validTo,
});

/*
 * Founding, relations, names and dated codes in one chronological list.
 * Current codes without dates are left out, the header shows them.
 */
const historyEvents = (airline: AirlineDetails): HistoryEvent[] => {
  const events: HistoryEvent[] = [];

  if (airline.foundedYear)
    events.push({
      key: 'founded',
      date: String(airline.foundedYear),
      title: 'Founded',
      details: [],
    });
  if (airline.ceasedYear)
    events.push({
      key: 'ceased',
      date: String(airline.ceasedYear),
      // After the dated events of the same year
      sortKey: `${airline.ceasedYear}-99`,
      title: 'Ceased operations',
      details: [],
    });

  airline.relations.forEach((relation, index) =>
    events.push({
      key: `out-${index}`,
      ...placed(relation),
      label: labelOf(AIRLINE_RELATION_KINDS, relation.kind),
      title: (
        <AirlineLink id={relation.airlineId} name={relation.airlineName} />
      ),
      details: [relationDates(relation)],
    }),
  );
  airline.incomingRelations.forEach((relation, index) =>
    events.push({
      key: `in-${index}`,
      ...placed(relation),
      label: INCOMING_RELATION_LABELS[relation.kind],
      title: (
        <AirlineLink id={relation.airlineId} name={relation.airlineName} />
      ),
      details: [relationDates(relation)],
    }),
  );

  airline.names.forEach((name, index) =>
    events.push({
      key: `name-${index}`,
      ...placed(name),
      label: labelOf(AIRLINE_NAME_KINDS, name.kind),
      title: name.name,
      details: [formatRange(name.validFrom, name.validTo)],
    }),
  );

  airlineCodes(airline)
    .filter(
      (code) => code.status !== 'current' || code.validFrom || code.validTo,
    )
    .forEach((code) =>
      events.push({
        key: `${code.kind}-${code.code}-${code.validFrom}`,
        ...placed(code),
        label: `${code.kind} code`,
        title: [code.code, code.callsign].filter(Boolean).join(' '),
        details: [code.note, formatRange(code.validFrom, code.validTo)],
      }),
    );

  // Oldest first, undated last. A year alone sorts before the days in it,
  // and the sort is stable, so same-day events keep the order above.
  const sortKey = (event: HistoryEvent) => event.sortKey ?? event.date;
  return events.sort((a, b) => {
    const [keyA, keyB] = [sortKey(a), sortKey(b)];
    if (!keyA || !keyB) return Number(!keyA) - Number(!keyB);
    return keyA.localeCompare(keyB);
  });
};

const EventCard = ({ event }: { event: HistoryEvent }) => (
  <BlockElement
    bgVariant="alternative"
    className="p-4 flex flex-col gap-1 min-w-0"
  >
    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
      <span className="text-2xl font-bold leading-snug">
        {event.date ? (
          <>
            {event.endsOnly && (
              <span className={`${mutedText} font-normal text-base`}>
                Until{' '}
              </span>
            )}
            {event.date.slice(0, 4)}
          </>
        ) : (
          <span className={`${mutedText} font-normal text-base`}>No date</span>
        )}
      </span>
      {event.label && <GrayLabel text={event.label} />}
    </div>
    <span className="font-bold break-words">{event.title}</span>
    {event.details
      .filter((detail) => detail)
      .map((detail) => (
        <span key={detail} className={mutedText}>
          {detail}
        </span>
      ))}
  </BlockElement>
);

/* History of the airline as cards, oldest first. */
const AirlineHistory = ({ airline }: { airline: AirlineDetails }) => {
  const events = historyEvents(airline);
  if (events.length === 0) return null;

  return (
    <BlockElement className="p-6">
      <h2 className="text-lg font-bold mb-4">History</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 md:gap-4">
        {events.map((event) => (
          <EventCard key={event.key} event={event} />
        ))}
      </div>
    </BlockElement>
  );
};

export default AirlineHistory;
