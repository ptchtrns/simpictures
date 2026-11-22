import type { AirlineDetails, AirlineRowStatus } from '@/db/queries/data';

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
