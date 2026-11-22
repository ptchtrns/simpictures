'use client';

import { useCallback } from 'react';
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

export type AirlineName = { id: number; name: string };

const namesKey = (ids: readonly number[]) =>
  ['publishedAirlineNames', [...ids].sort((a, b) => a - b)] as const;

const fetchNames = async (ids: readonly number[]): Promise<AirlineName[]> => {
  const params = new URLSearchParams(ids.map((id) => ['id', String(id)]));
  const response = await fetch(`/api/v1/pictures/filters/airlines?${params}`);
  return (await response.json()).data ?? [];
};

/**
 * Names of the airlines in a picture filter, which keeps only their IDs.
 * `known` are names the server already looked up for the page URL, and
 * `remember` stores names known from a pick, so labels show without
 * waiting for a request.
 */
export function usePublishedAirlineNames(
  ids: readonly number[] = [],
  known: readonly AirlineName[] = [],
) {
  const queryClient = useQueryClient();
  const knownNames = new Map(
    known.map((airline) => [airline.id, airline.name]),
  );
  const isKnown = ids.every((id) => knownNames.has(id));
  const { data = [] } = useQuery({
    queryKey: namesKey(ids),
    queryFn: () => fetchNames(ids),
    enabled: ids.length > 0,
    staleTime: Infinity,
    initialData: isKnown
      ? ids.map((id) => ({ id, name: knownNames.get(id)! }))
      : undefined,
    placeholderData: keepPreviousData,
  });

  const names = new Map([
    ...knownNames,
    ...data.map((airline) => [airline.id, airline.name] as const),
  ]);

  const remember = useCallback(
    (airlines: AirlineName[]) =>
      queryClient.setQueryData(
        namesKey(airlines.map((airline) => airline.id)),
        airlines,
      ),
    [queryClient],
  );

  const nameOf = (id: number) => names.get(id) ?? `Airline ID ${id}`;

  return { nameOf, remember };
}
