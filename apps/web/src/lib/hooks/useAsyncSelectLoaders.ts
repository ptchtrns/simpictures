import { useQueryClient } from '@tanstack/react-query';
import countryFlag from '@/lib/utils/countryFlag';

type SelectOption = { value: string; label: string; details?: string[] };
type LoadOptionsCallback = (options: SelectOption[]) => void;

// Query key factories
const queryKeys = {
  airports: (q: string) => ['airports', q] as const,
  aircraft: (q: string, flightsimId?: number) =>
    ['aircraft', q, flightsimId] as const,
  airlines: (q: string) => ['airlines', q] as const,
  publishedAirports: (q: string) => ['publishedAirports', q] as const,
  publishedAirlines: (q: string) => ['publishedAirlines', q] as const,
  publishedAircraftTypes: (q: string) => ['publishedAircraftTypes', q] as const,
  addons: (q: string, flightsimId?: number) =>
    ['addons', q, flightsimId] as const,
  developers: (q: string) => ['developers', q] as const,
  catalogAddons: (q: string) => ['catalogAddons', q] as const,
  addonGroups: (q: string) => ['addonGroups', q] as const,
  aircraftTypes: (q: string) => ['aircraftTypes', q] as const,
};

type AddonOption = { id: number; name: string };

const toAddonOption = ({ id, name }: AddonOption) => ({
  value: String(id),
  label: name,
});

type AirportResult = {
  id: string | number;
  gpsCode: string;
  name: string;
  municipality: string | null;
  countryCode: string | null;
  country: string | null;
};

const toAirportOption = (airport: AirportResult, value: string) => {
  // City and country with its flag, e.g. "🇫🇮 Vantaa, Finland"
  const place = [airport.municipality, airport.country]
    .filter(Boolean)
    .join(', ');
  const flag = airport.countryCode ? countryFlag(airport.countryCode) : '';
  const details = [flag, place].filter(Boolean).join(' ');
  return {
    value,
    label: `${airport.gpsCode} - ${airport.name}`,
    details: details ? [details] : [],
  };
};

type AirlineResult = {
  id: number;
  name: string;
  iataCodes: string[];
  designators: { icao: string }[];
};

const toAirlineOption = (airline: AirlineResult) => {
  // IATA codes first, then ICAO, e.g. "BA / BAW / SHT"
  const codes = [
    ...airline.iataCodes,
    ...airline.designators.map(({ icao }) => icao),
  ];
  return {
    value: String(airline.id),
    label: airline.name,
    details: codes.length > 0 ? [codes.join(' / ')] : [],
  };
};

// Fetchers
const fetchAirports = async (q: string): Promise<SelectOption[]> => {
  const data: AirportResult[] = await fetch(
    `/api/v1/data/airports?${new URLSearchParams({ q })}`,
  )
    .then((r) => r.json())
    .then((res) => res.data);
  return data.map((airport) => toAirportOption(airport, String(airport.id)));
};

// Airports on published pictures, valued by ICAO code for picture filters
const fetchPublishedAirports = async (q: string): Promise<SelectOption[]> => {
  const data: AirportResult[] = await fetch(
    `/api/v1/pictures/filters/airports?${new URLSearchParams({ q })}`,
  )
    .then((r) => r.json())
    .then((res) => res.data);
  return data.map((airport) => toAirportOption(airport, airport.gpsCode));
};

// Airlines on published pictures, for picture filters
const fetchPublishedAirlines = async (q: string): Promise<SelectOption[]> => {
  const data: AirlineResult[] = await fetch(
    `/api/v1/pictures/filters/airlines?${new URLSearchParams({ q })}`,
  )
    .then((r) => r.json())
    .then((res) => res.data);
  return data.map(toAirlineOption);
};

const fetchAircraft = async (
  q: string,
  flightsimId?: number,
): Promise<SelectOption[]> => {
  const params = new URLSearchParams({ q });
  if (flightsimId !== undefined)
    params.set('flightsim_id', String(flightsimId));
  const data: AddonOption[] = await fetch(`/api/v1/data/aircraft?${params}`)
    .then((r) => r.json())
    .then((res) => res.data);
  return data.map(toAddonOption);
};

const fetchAirlines = async (q: string): Promise<SelectOption[]> => {
  const data: AirlineResult[] = await fetch(
    `/api/v1/data/airlines?${new URLSearchParams({ q })}`,
  )
    .then((r) => r.json())
    .then((res) => res.data);
  return data.map(toAirlineOption);
};

const fetchAddons = async (
  q: string,
  flightsimId?: number,
): Promise<SelectOption[]> => {
  const params = new URLSearchParams({ q });
  if (flightsimId !== undefined)
    params.set('flightsim_id', String(flightsimId));
  const data: AddonOption[] = await fetch(`/api/v1/data/addons?${params}`)
    .then((r) => r.json())
    .then((res) => res.data);
  return data.map(toAddonOption);
};

// Database managers only, used by the moderation panel's database forms
const fetchDevelopers = async (q: string): Promise<SelectOption[]> => {
  const data = await fetch(
    `/api/v1/moderation/database/developers?${new URLSearchParams({ q })}`,
  )
    .then((r) => r.json())
    .then((res) => res.data);
  return data.map(
    ({ id, name: label }: { id: string | number; name: string }) => ({
      value: String(id),
      label,
    }),
  );
};

// Any addon regardless of sim and type, for the database forms
const fetchCatalogAddons = async (q: string): Promise<SelectOption[]> => {
  const data: AddonOption[] = await fetch(
    `/api/v1/moderation/database/addons?${new URLSearchParams({ q, limit: '15' })}`,
  )
    .then((r) => r.json())
    .then((res) => res.data);
  return data.map(toAddonOption);
};

const fetchAddonGroups = async (q: string): Promise<SelectOption[]> => {
  const data = await fetch(
    `/api/v1/moderation/database/addon-groups?${new URLSearchParams({ q })}`,
  )
    .then((r) => r.json())
    .then((res) => res.data);
  return data.map(({ id, name: label }: { id: number; name: string }) => ({
    value: String(id),
    label,
  }));
};

type AircraftTypeResult = { id: number; designator: string; models: string[] };

// Designator as the label, manufacturer and model names under it
const toAircraftTypeOption = (type: AircraftTypeResult, value: string) => ({
  value,
  label: type.designator,
  details: type.models.slice(0, 3),
});

const fetchAircraftTypes = async (q: string): Promise<SelectOption[]> => {
  const data: AircraftTypeResult[] = await fetch(
    `/api/v1/moderation/database/aircraft-types?${new URLSearchParams({ q })}`,
  )
    .then((r) => r.json())
    .then((res) => res.data);
  return data.map((type) => toAircraftTypeOption(type, String(type.id)));
};

// Types of aircraft on published pictures, valued by designator for filters
const fetchPublishedAircraftTypes = async (
  q: string,
): Promise<SelectOption[]> => {
  const data: AircraftTypeResult[] = await fetch(
    `/api/v1/pictures/filters/aircraft-types?${new URLSearchParams({ q })}`,
  )
    .then((r) => r.json())
    .then((res) => res.data);
  return data.map((type) => toAircraftTypeOption(type, type.designator));
};

// Hook
export const useAsyncSelectLoaders = (flightsimId?: number) => {
  const queryClient = useQueryClient();

  // Searches with fetcher once something is typed, cached for 5 minutes.
  const loader =
    (
      queryKey: (q: string) => readonly unknown[],
      fetcher: (q: string) => Promise<SelectOption[]>,
    ) =>
    async (inputValue: string, callback: LoadOptionsCallback) => {
      try {
        if (inputValue == '') {
          callback([]);
          return;
        }
        const options = await queryClient.fetchQuery({
          queryKey: queryKey(inputValue),
          queryFn: () => fetcher(inputValue),
          staleTime: 1000 * 60 * 5,
        });
        callback(options);
      } catch {
        callback([]);
      }
    };

  return {
    loadPublishedAirportOptions: loader(
      queryKeys.publishedAirports,
      fetchPublishedAirports,
    ),
    loadPublishedAirlineOptions: loader(
      queryKeys.publishedAirlines,
      fetchPublishedAirlines,
    ),
    loadPublishedAircraftTypeOptions: loader(
      queryKeys.publishedAircraftTypes,
      fetchPublishedAircraftTypes,
    ),
    loadCatalogAddonOptions: loader(
      queryKeys.catalogAddons,
      fetchCatalogAddons,
    ),
    loadAddonGroupOptions: loader(queryKeys.addonGroups, fetchAddonGroups),
    loadAircraftTypeOptions: loader(
      queryKeys.aircraftTypes,
      fetchAircraftTypes,
    ),
    loadAirportOptions: async (
      inputValue: string,
      callback: LoadOptionsCallback,
    ) => {
      try {
        if (inputValue == '') {
          callback([]);
          return;
        }
        const options = await queryClient.fetchQuery({
          queryKey: queryKeys.airports(inputValue),
          queryFn: () => fetchAirports(inputValue),
          staleTime: 1000 * 60 * 5,
        });
        callback(options);
      } catch {
        callback([]);
      }
    },

    loadAircraftOptions: async (
      inputValue: string,
      callback: LoadOptionsCallback,
    ) => {
      try {
        if (inputValue == '') {
          callback([]);
          return;
        }
        const options = await queryClient.fetchQuery({
          queryKey: queryKeys.aircraft(inputValue, flightsimId),
          queryFn: () => fetchAircraft(inputValue, flightsimId),
          staleTime: 1000 * 60 * 5,
        });
        callback(options);
      } catch {
        callback([]);
      }
    },

    loadAirlineOptions: async (
      inputValue: string,
      callback: LoadOptionsCallback,
    ) => {
      try {
        if (inputValue == '') {
          callback([]);
          return;
        }
        const options = await queryClient.fetchQuery({
          queryKey: queryKeys.airlines(inputValue),
          queryFn: () => fetchAirlines(inputValue),
          staleTime: 1000 * 60 * 5,
        });
        callback(options);
      } catch {
        callback([]);
      }
    },

    loadAddonsOptions: async (
      inputValue: string,
      callback: LoadOptionsCallback,
    ) => {
      try {
        if (inputValue == '') {
          callback([]);
          return;
        }
        const options = await queryClient.fetchQuery({
          queryKey: queryKeys.addons(inputValue, flightsimId),
          queryFn: () => fetchAddons(inputValue, flightsimId),
          staleTime: 1000 * 60 * 5,
        });
        callback(options);
      } catch {
        callback([]);
      }
    },

    loadDeveloperOptions: async (
      inputValue: string,
      callback: LoadOptionsCallback,
    ) => {
      try {
        if (inputValue == '') {
          callback([]);
          return;
        }
        const options = await queryClient.fetchQuery({
          queryKey: queryKeys.developers(inputValue),
          queryFn: () => fetchDevelopers(inputValue),
          staleTime: 1000 * 60 * 5,
        });
        callback(options);
      } catch {
        callback([]);
      }
    },
  };
};
