import { formatDay } from '@/components/feature/catalog/EntryBlocks';
import {
  AIRLINE_NAME_KINDS,
  AIRLINE_RELATION_KINDS,
} from '@/schemas/catalog.schema';
import type { AirlineDetails, AirlineRowStatus } from '@/db/queries/data';
import { airlineCodes, type AirlineCode } from './airlineCodes';

type RelationKind = (typeof AIRLINE_RELATION_KINDS)[number]['value'];
type NameKind = (typeof AIRLINE_NAME_KINDS)[number]['value'];
type AirlineName = AirlineDetails['names'][number];
type AirlineRelation = AirlineDetails['relations'][number];

export type AirlineEvent = {
  // YYYY or YYYY-MM-DD, sorts as a string. Null when unknown.
  date: string | null;
  // Orders the event within its year when it differs from date
  sortKey?: string;
  title: string;
  // Linked after the title
  airline?: { id: number; name: string };
  details: string[];
  // Events of the airline itself stand out from changes to its codes
  major: boolean;
  upcoming: boolean;
};

type DatedRow = {
  validFrom: string | null;
  validTo: string | null;
  status: AirlineRowStatus;
};

// Whether the first or the last day of a row is still to come.
const startsLater = (row: DatedRow) => row.status === 'upcoming';
const endsLater = (row: DatedRow) => row.status !== 'former';

const present = (values: (string | null | undefined | false)[]) =>
  values.filter((value): value is string => !!value);

// Ranges are half-open, so a row ending on the day another starts hands over
// to it. Without a same match, only a one to one handover is unambiguous.
const predecessorOf = <T extends DatedRow>(
  row: T,
  rows: T[],
  same: (other: T) => boolean = () => false,
) => {
  if (!row.validFrom) return null;
  const ending = rows.filter((other) => other.validTo === row.validFrom);
  const match = ending.find(same);
  if (match) return match;

  const starting = rows.filter((other) => other.validFrom === row.validFrom);
  return ending.length === 1 && starting.length === 1 ? ending[0] : null;
};

const RENAMED: Record<NameKind, string> = {
  brand: 'Renamed to',
  legal: 'Legal name changed to',
};

const NAME_LABELS: Record<NameKind, string> = {
  brand: 'Name',
  legal: 'Legal name',
};

const UNDATED_NAMES: Record<NameKind, string> = {
  brand: 'Also known as',
  legal: 'Also registered as',
};

// Whether the name in use today took over from a former one. It has no dates
// of its own, so nothing else may reach past the end of the former name.
const handsOverToCurrentName = (
  row: AirlineName,
  rows: AirlineName[],
  currentName: string | null,
  ceasedYear: number | null,
) => {
  const { validTo } = row;
  if (!validTo || !currentName || row.status !== 'former') return false;
  if (row.name === currentName) return false;
  if (ceasedYear && Number(validTo.slice(0, 4)) >= ceasedYear) return false;
  return rows.every(
    (other) => other === row || (!!other.validTo && other.validTo < validTo),
  );
};

const nameEvents = (
  airline: AirlineDetails,
  kind: NameKind,
): AirlineEvent[] => {
  const rows = airline.names.filter((name) => name.kind === kind);
  const dated = rows.filter((name) => name.validFrom || name.validTo);
  const undated = rows.filter((name) => !name.validFrom && !name.validTo);
  const currentName = kind === 'brand' ? airline.name : airline.legalName;

  const events: AirlineEvent[] = [];
  const predecessors = new Set<AirlineName>();

  for (const row of dated) {
    if (!row.validFrom) continue;
    const previous = predecessorOf(row, dated);
    if (previous) predecessors.add(previous);
    events.push({
      date: row.validFrom,
      title: previous
        ? `${RENAMED[kind]} ${row.name}`
        : `${NAME_LABELS[kind]} ${row.name} introduced`,
      details: previous ? [`Previously ${previous.name}`] : [],
      major: kind === 'brand',
      upcoming: startsLater(row),
    });
  }

  for (const row of dated) {
    if (!row.validTo || predecessors.has(row)) continue;
    const renamed = handsOverToCurrentName(
      row,
      dated,
      currentName,
      airline.ceasedYear,
    );
    events.push({
      date: row.validTo,
      title: renamed
        ? `${RENAMED[kind]} ${currentName}`
        : `${NAME_LABELS[kind]} ${row.name} discontinued`,
      details: renamed ? [`Previously ${row.name}`] : [],
      major: kind === 'brand',
      upcoming: endsLater(row),
    });
  }

  if (undated.length > 0)
    events.push({
      date: null,
      title: `${UNDATED_NAMES[kind]} ${undated.map(({ name }) => name).join(', ')}`,
      details: [],
      major: false,
      upcoming: false,
    });

  return events;
};

const codeLabel = ({ kind, code }: AirlineCode) => `${kind} code ${code}`;

const callsignLabel = ({ callsign }: AirlineCode) =>
  callsign && `Callsign ${callsign}`;

// What changed between two rows, null when they read the same.
const codeChange = (
  previous: AirlineCode,
  next: AirlineCode,
): Pick<AirlineEvent, 'title' | 'details'> | null => {
  const callsignChanged = previous.callsign !== next.callsign;

  if (previous.code !== next.code)
    return {
      title: `${next.kind} code changed to ${next.code}`,
      details: present([
        `Previously ${previous.code}`,
        callsignChanged && previous.callsign && next.callsign
          ? `Callsign changed from ${previous.callsign} to ${next.callsign}`
          : callsignLabel(next),
        next.note,
      ]),
    };

  if (callsignChanged)
    return {
      title: !next.callsign
        ? `Callsign ${previous.callsign} discontinued`
        : previous.callsign
          ? `Callsign changed to ${next.callsign}`
          : `Callsign ${next.callsign} introduced`,
      details: present([
        previous.callsign && next.callsign
          ? `Previously ${previous.callsign}, ${codeLabel(next)} unchanged`
          : codeLabel(next),
        next.note,
      ]),
    };

  if (previous.note !== next.note)
    return {
      title: `Use of ${codeLabel(next)} changed`,
      details: present([next.note, previous.note && `Before ${previous.note}`]),
    };

  return null;
};

const codeEvents = (
  airline: AirlineDetails,
  kind: AirlineCode['kind'],
): AirlineEvent[] => {
  const codes = airlineCodes(airline).filter((code) => code.kind === kind);
  const events: AirlineEvent[] = [];
  const predecessors = new Set<AirlineCode>();

  for (const code of codes) {
    if (!code.validFrom) continue;
    const previous = predecessorOf(
      code,
      codes,
      (other) => other.code === code.code,
    );
    if (previous) predecessors.add(previous);
    const change = previous
      ? codeChange(previous, code)
      : {
          title: `${codeLabel(code)} introduced`,
          details: present([callsignLabel(code), code.note]),
        };
    if (change)
      events.push({
        date: code.validFrom,
        ...change,
        major: false,
        upcoming: startsLater(code),
      });
  }

  for (const code of codes) {
    if (!code.validTo || predecessors.has(code)) continue;
    events.push({
      date: code.validTo,
      title: `${codeLabel(code)} discontinued`,
      details: present([callsignLabel(code), code.note]),
      major: false,
      upcoming: endsLater(code),
    });
  }

  return events;
};

const RELATION_TITLES: Record<
  Exclude<RelationKind, 'operates_for'>,
  { outgoing: string; incoming: string }
> = {
  succeeded_by: { outgoing: 'Succeeded by', incoming: 'Successor of' },
  merged_into: { outgoing: 'Merged into', incoming: 'Absorbed' },
  renamed_to: { outgoing: 'Renamed to', incoming: 'Renamed from' },
  brand_to: {
    outgoing: 'Brand moved to',
    incoming: 'Took over the brand of',
  },
  assets_to: {
    outgoing: 'Assets moved to',
    incoming: 'Took over the assets of',
  },
};

const OPERATOR_TITLES = {
  outgoing: {
    starts: 'Operates for',
    started: 'Operated for',
    ended: 'No longer operates for',
  },
  incoming: {
    starts: 'Flown by',
    started: 'Flown by',
    ended: 'No longer flown by',
  },
};

type Direction = 'outgoing' | 'incoming';

const relationEvent = (
  relation: AirlineRelation,
  direction: Direction,
): AirlineEvent => {
  const airline = { id: relation.airlineId, name: relation.airlineName };

  if (relation.kind === 'operates_for') {
    const titles = OPERATOR_TITLES[direction];
    const { validFrom, validTo, status } = relation;
    return {
      date: validFrom ?? validTo,
      title: !validFrom
        ? titles.ended
        : status === 'former'
          ? titles.started
          : titles.starts,
      airline,
      details: validFrom && validTo ? [`Until ${formatDay(validTo)}`] : [],
      major: false,
      upcoming: startsLater(relation),
    };
  }

  // Successions take effect on a single day
  return {
    date: relation.validFrom ?? relation.validTo,
    title: RELATION_TITLES[relation.kind][direction],
    airline,
    details: [],
    major: true,
    upcoming: startsLater(relation),
  };
};

const isCurrentOperator = ({ kind, status }: AirlineRelation) =>
  kind === 'operates_for' && status === 'current';

// Operators flying today, shown with the facts in the header.
export const currentOperators = (relations: AirlineRelation[]) =>
  relations.filter(isCurrentOperator);

/*
 * Founding, successions, names and codes as one list of changes, oldest first
 * and undated last. Codes without dates are left out, the header shows them.
 */
export const airlineEvents = (airline: AirlineDetails): AirlineEvent[] => {
  const events: AirlineEvent[] = [];

  if (airline.foundedYear)
    events.push({
      date: String(airline.foundedYear),
      title: 'Founded',
      details: [],
      major: true,
      upcoming: false,
    });
  if (airline.ceasedYear)
    events.push({
      date: String(airline.ceasedYear),
      // After the dated events of the same year
      sortKey: `${airline.ceasedYear}-99`,
      title: 'Ceased operations',
      details: [],
      major: true,
      upcoming: false,
    });

  const addRelations = (relations: AirlineRelation[], direction: Direction) =>
    relations
      .filter((relation) => !isCurrentOperator(relation))
      .forEach((relation) => events.push(relationEvent(relation, direction)));
  addRelations(airline.relations, 'outgoing');
  addRelations(airline.incomingRelations, 'incoming');

  events.push(
    ...nameEvents(airline, 'brand'),
    ...nameEvents(airline, 'legal'),
    ...codeEvents(airline, 'IATA'),
    ...codeEvents(airline, 'ICAO'),
  );

  // A year alone sorts before the days in it, and the sort is stable, so
  // same-day events keep the order above.
  const sortKey = (event: AirlineEvent) => event.sortKey ?? event.date;
  return events.sort((a, b) => {
    const [keyA, keyB] = [sortKey(a), sortKey(b)];
    if (!keyA || !keyB) return Number(!keyA) - Number(!keyB);
    return keyA.localeCompare(keyB);
  });
};
