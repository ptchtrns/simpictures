import 'server-only';

import { cache } from 'react';
import { cacheLife } from 'next/cache';
import {
  selectMemberEntries,
  selectMemberFirsts,
  selectMemberLikes,
  selectMemberLongestFlight,
  selectMemberMonths,
  selectMemberStanding,
  selectMemberSubcategories,
  selectRecapFlights,
  selectRecapFlightsims,
  selectRecapMembers,
  selectRecapPictures,
  selectRecapTopEntries,
  selectRecapTotals,
  selectRecapVisits,
  type MemberEntryRow,
  type RecapEntryKind,
} from '@/db/queries/recap';
import { photographerStyle } from '@/lib/utils/recapStyle';

const TOP_BARS = 6;
const TOP_PICTURES = 3;
const TOP_MEMBERS = 5;
const TOP_PLACES = 3;

// Fewer pictures than this are not enough to dominate anything
const MIN_LED_PICTURES = 3;

export async function getCommunityRecap(year: number) {
  'use cache';
  cacheLife('hours');

  const [totals, flights, visits, entries, flightsims, pictures, members] =
    await Promise.all([
      selectRecapTotals(year),
      selectRecapFlights(year),
      selectRecapVisits(year, TOP_PLACES),
      selectRecapTopEntries(year, TOP_BARS),
      selectRecapFlightsims(year),
      selectRecapPictures(year, TOP_PICTURES),
      selectRecapMembers(year, TOP_MEMBERS),
    ]);

  return {
    // Numbers of a year still going keep changing
    isOver: Date.now() >= Date.UTC(year + 1, 0, 1),
    totals,
    flights,
    visits,
    aircraftTypes: entries.filter(({ kind }) => kind === 'aircraft_type'),
    airlines: entries.filter(({ kind }) => kind === 'airline'),
    flightsims,
    pictures,
    members,
  };
}

/*
 * Entries the member has more pictures of than anyone else, the largest share
 * first. A country with one pictured airport repeats it, so it is left out.
 */
const dominatedEntries = (entries: MemberEntryRow[]) => {
  const led = entries.filter(
    ({ kind, isLeader, pictureCount }) =>
      kind !== 'registration' && isLeader && pictureCount >= MIN_LED_PICTURES,
  );
  const repeatsAirport = (country: MemberEntryRow) =>
    led.some(
      ({ kind, pictureCount, totalCount }) =>
        kind === 'airport' &&
        pictureCount === country.pictureCount &&
        totalCount === country.totalCount,
    );
  const share = (entry: MemberEntryRow) =>
    entry.pictureCount / entry.totalCount;
  return led
    .filter((entry) => entry.kind !== 'country' || !repeatsAirport(entry))
    .slice(0, TOP_BARS)
    .sort((a, b) => share(b) - share(a));
};

/* Null when the member published nothing in the year. */
export const getMemberRecap = cache(async (year: number, userId: number) => {
  const standing = await selectMemberStanding(year, userId);
  if (!standing) return null;

  const [
    flights,
    visits,
    likes,
    entries,
    firsts,
    longestFlight,
    months,
    subcategories,
    pictures,
  ] = await Promise.all([
    selectRecapFlights(year, userId),
    selectRecapVisits(year, TOP_PLACES, userId),
    selectMemberLikes(year, userId),
    selectMemberEntries(year, userId),
    selectMemberFirsts(year, userId),
    selectMemberLongestFlight(year, userId),
    selectMemberMonths(year, userId),
    selectMemberSubcategories(year, userId),
    selectRecapPictures(year, TOP_PICTURES, userId),
  ]);

  // Rows come most pictured first
  const favorite = (kind: RecapEntryKind) =>
    entries.find((entry) => entry.kind === kind) ?? null;

  return {
    standing,
    flights,
    visits,
    likes,
    dominated: dominatedEntries(entries),
    firsts,
    longestFlight,
    busiestMonth:
      months.toSorted((a, b) => b.pictureCount - a.pictureCount)[0] ?? null,
    style: photographerStyle(subcategories),
    favoriteAircraft: favorite('aircraft_type'),
    favoriteAirline: favorite('airline'),
    pictures,
  };
});

export type CommunityRecap = Awaited<ReturnType<typeof getCommunityRecap>>;
export type MemberRecap = NonNullable<
  Awaited<ReturnType<typeof getMemberRecap>>
>;
