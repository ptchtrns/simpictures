import 'server-only';

import { cache } from 'react';
import { ok, err } from '@/lib/utils/result';
import {
  searchAirports as querySearchAirports,
  searchAirlines as querySearchAirlines,
  selectAirlineById,
  selectAirlineDetails,
  searchAircraft as querySearchAircraft,
  searchAddons as querySearchAddons,
  searchFlightsims as querySearchFlightsims,
  selectAddonDetails,
  selectAddonGroupDetails,
  selectAddonIdByLegacyAircraftId,
  selectDeveloperDetails,
} from '@/db/queries/data';

export async function searchAirports(q: string) {
  const airports = await querySearchAirports(q);
  return ok(airports);
}

export async function searchAirlines(q: string) {
  const airlines = await querySearchAirlines(q);
  return ok(airlines);
}

export async function getAirline(id: number) {
  const airline = await selectAirlineById(id);
  if (!airline) return err({ reason: 'AirlineNotFound' as const });
  return ok(airline);
}

// Cached per request, the airline page loads it for metadata and content.
export const getAirlineDetails = cache(async (id: number) => {
  const airline = await selectAirlineDetails(id);
  if (!airline) return err({ reason: 'AirlineNotFound' as const });
  return ok(airline);
});

export async function searchAircraft(q: string, flightsimId: number) {
  const aircraft = await querySearchAircraft(q, flightsimId);
  return ok(aircraft);
}

export async function searchAddons(q: string, flightsimId: number) {
  const addons = await querySearchAddons(q, flightsimId);
  return ok(addons);
}

// Cached per request, the entry pages load them for metadata and content.
export const getAddonDetails = cache(async (id: number) => {
  const addon = await selectAddonDetails(id);
  if (!addon) return err({ reason: 'AddonNotFound' as const });
  return ok(addon);
});

export const getDeveloperDetails = cache(async (id: number) => {
  const developer = await selectDeveloperDetails(id);
  if (!developer) return err({ reason: 'DeveloperNotFound' as const });
  return ok(developer);
});

export const getAddonGroupDetails = cache(async (id: number) => {
  const group = await selectAddonGroupDetails(id);
  if (!group) return err({ reason: 'AddonGroupNotFound' as const });
  return ok(group);
});

export async function getAddonIdByLegacyAircraftId(aircraftId: number) {
  const addonId = await selectAddonIdByLegacyAircraftId(aircraftId);
  if (!addonId) return err({ reason: 'AddonNotFound' as const });
  return ok(addonId);
}

export async function searchFlightsims(q: string) {
  const flightsims = await querySearchFlightsims(q);
  return ok(flightsims);
}
