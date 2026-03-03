export type VatsimEventType =
  | "Event"
  | "Controller Examination"
  | "VASOPS Event";

export type VatsimOrganiser = {
  region: string | null;
  division: string | null;
  subdivision: string | null;
  organised_by_vatsim: boolean;
};

export type VatsimAirport = {
  icao: string;
};

export type VatsimRoute = {
  departure: string;
  arrival: string;
  route: string;
};

export type VatsimEvent = {
  id: number;
  type: VatsimEventType;
  name: string;
  link: string;
  organisers: VatsimOrganiser[];
  airports: VatsimAirport[];
  routes: VatsimRoute[];
  start_time: string; // ISO 8601 date-time string
  end_time: string; // ISO 8601 date-time string
  short_description: string;
  description: string;
  banner: string;
};

export type VatsimSchema = {
  data: VatsimEvent[];
};
