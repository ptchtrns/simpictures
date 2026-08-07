import 'server-only';

import { ok, err } from '@/lib/utils/result';
import {
  searchAirports as querySearchAirports,
  selectAirportById,
  searchAirlines as querySearchAirlines,
  selectAirlineById,
  searchAircraft as querySearchAircraft,
  selectAircraftById,
  searchAddons as querySearchAddons,
  selectAddonById,
  searchFlightsims as querySearchFlightsims,
  selectFlightsimById,
} from '@/db/queries/data';

export async function searchAirports(q: string) {
  const airports = await querySearchAirports(q);
  return ok(airports);
}

export async function getAirport(id: number) {
  const airport = await selectAirportById(id);
  if (!airport) return err({ reason: 'AirportNotFound' as const });
  return ok(airport);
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

export async function searchAircraft(q: string, flightsimId: number) {
  const aircraft = await querySearchAircraft(q, flightsimId);
  return ok(aircraft);
}

export async function getAircraft(id: number) {
  const aircraft = await selectAircraftById(id);
  if (!aircraft) return err({ reason: 'AircraftNotFound' as const });
  return ok(aircraft);
}

export async function searchAddons(q: string, flightsimId: number) {
  const addons = await querySearchAddons(q, flightsimId);
  return ok(addons);
}

export async function getAddon(id: number) {
  const addon = await selectAddonById(id);
  if (!addon) return err({ reason: 'AddonNotFound' as const });
  return ok(addon);
}

export async function searchFlightsims(q: string) {
  const flightsims = await querySearchFlightsims(q);
  return ok(flightsims);
}

export async function getFlightsim(id: number) {
  const flightsim = await selectFlightsimById(id);
  if (!flightsim) return err({ reason: 'FlightsimNotFound' as const });
  return ok(flightsim);
}
