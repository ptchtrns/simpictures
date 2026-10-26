import { useQueryClient } from '@tanstack/react-query';

type SelectOption = { value: string; label: string; details?: string[] };
type LoadOptionsCallback = (options: SelectOption[]) => void;

// Query key factories
const queryKeys = {
  airports: (q: string) => ['airports', q] as const,
  aircraft: (q: string, flightsimId?: number) =>
    ['aircraft', q, flightsimId] as const,
  airlines: (q: string) => ['airlines', q] as const,
  addons: (q: string, flightsimId?: number) =>
    ['addons', q, flightsimId] as const,
  developers: (q: string) => ['developers', q] as const,
};

// Fetchers
const fetchAirports = async (q: string): Promise<SelectOption[]> => {
  const data = await fetch(
    `/api/v1/data/airports?${new URLSearchParams({ q })}`,
  )
    .then((r) => r.json())
    .then((res) => res.data);
  return data.map(
    (airport: { id: string | number; gpsCode: string; name: string }) => ({
      value: String(airport.id),
      label: `${airport.gpsCode} - ${airport.name}`,
    }),
  );
};

const fetchAircraft = async (
  q: string,
  flightsimId?: number,
): Promise<SelectOption[]> => {
  const params = new URLSearchParams({ q });
  if (flightsimId !== undefined)
    params.set('flightsim_id', String(flightsimId));
  const data = await fetch(`/api/v1/data/aircraft?${params}`)
    .then((r) => r.json())
    .then((res) => res.data);
  return data.map(
    ({ id, name: label }: { id: string | number; name: string }) => ({
      value: String(id),
      label,
    }),
  );
};

const fetchAirlines = async (q: string): Promise<SelectOption[]> => {
  const data = await fetch(
    `/api/v1/data/airlines?${new URLSearchParams({ q })}`,
  )
    .then((r) => r.json())
    .then((res) => res.data);
  return data.map(
    (airline: {
      id: number;
      name: string;
      iataCodes: string[];
      designators: { icao: string }[];
    }) => {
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
    },
  );
};

const fetchAddons = async (
  q: string,
  flightsimId?: number,
): Promise<SelectOption[]> => {
  const params = new URLSearchParams({ q });
  if (flightsimId !== undefined)
    params.set('flightsim_id', String(flightsimId));
  const data = await fetch(`/api/v1/data/addons?${params}`)
    .then((r) => r.json())
    .then((res) => res.data);
  return data.map(
    ({ id, name: label }: { id: string | number; name: string }) => ({
      value: String(id),
      label,
    }),
  );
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

// Hook
export const useAsyncSelectLoaders = (flightsimId?: number) => {
  const queryClient = useQueryClient();

  return {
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
