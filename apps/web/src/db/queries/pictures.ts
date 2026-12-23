import 'server-only';

import { alias, type AnyPgColumn } from 'drizzle-orm/pg-core';
import {
  and,
  asc,
  count,
  desc,
  eq,
  inArray,
  InferInsertModel,
  isNull,
  lt,
  ne,
  notInArray,
  or,
  sql,
  SQL,
} from 'drizzle-orm';
import type {
  HistogramBins,
  PictureCategoryValue,
  PictureSubcategoryValue,
  UserRoleObject,
} from '@simpictures/shared';

import { db } from '../index';
import {
  addonDisplayName,
  currentAirlineDesignators,
  currentAirlineIataCodes,
  hasAirframePage,
  inUseToday,
  showsAddon,
  showsAircraftTypes,
  showsAirframe,
  takenAtAirport,
  takenInCountry,
} from './data';
import {
  addonsPicturesRelations,
  addons,
  addonGroupsAddonsRelations,
  addonAircraftTypes,
  aircraftTypes,
  airlineDesignators,
  airlines,
  airports,
  comments,
  flightsims,
  highlightVotes,
  pictureLikes,
  pictures,
  pictureScreenings,
  reports,
  users,
  userRoles,
  pictureCategoryEnum,
  pictureSubcategoryEnum,
  screenerActionEnum,
} from '../schema';
import {
  CC_BY_ND_LICENSE,
  splitCategorySelection,
  type CategorySelection,
  type PictureStatus,
  type PicturesFilter,
  type SortBy,
} from '@/schemas/pictureList.schema';

type SortableColumns = {
  createdAt: AnyPgColumn;
  acceptedAt: AnyPgColumn;
  likeCount: AnyPgColumn;
};

// Sort keys of the feed, built per table so the keyset cursor can read the
// same key off its own alias. acceptedAt falls back to the upload time, so
// lists mixing accepted and unaccepted pictures still have one order. The
// feed indexes in the schema are built on these same expressions.
export const allowedSorts = {
  createdAt: (table: SortableColumns) => sql`${table.createdAt}`,
  acceptedAt: (table: SortableColumns) =>
    sql`COALESCE(${table.acceptedAt}, ${table.createdAt})`,
  likes: (table: SortableColumns) => sql`${table.likeCount}`,
} as const satisfies Record<SortBy, unknown>;

export type { PictureStatus, PicturesFilter, SortBy };

export type SelectPicturesParams = {
  /** Lookup mode: full data for these picture ids / preview uuids. */
  ids?: number[];
  uuids?: string[];
  /** List mode: a page of the feed. Passing a filter selects this mode. */
  filter?: PicturesFilter;
  cursor?: number | null;
  /** Walks the list backwards from the cursor, for the previous picture. */
  inverted?: boolean;
  /** Page size, at most PICTURE_PAGE_SIZE. */
  limit?: number;
  userId?: number | null;
  isModerator?: boolean;
};

export const PICTURE_PAGE_SIZE = 18;

// Never called — exists only so ScreeningRow below can be inferred from the schema.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function selectScreeningRowShape() {
  const screenerUser = alias(users, 'screener');
  return db
    .select({
      id: pictureScreenings.id,
      createdAt: pictureScreenings.createdAt,
      action: pictureScreenings.action,
      note: pictureScreenings.note,
      customReason: pictureScreenings.customReason,
      final: pictureScreenings.final,
      screenerUsername: screenerUser.username,
      reasons: pictureScreenings.reasons,
    })
    .from(pictureScreenings)
    .leftJoin(screenerUser, eq(pictureScreenings.screenerId, screenerUser.id));
}

type ScreeningRow = Awaited<ReturnType<typeof selectScreeningRowShape>>[number];

// Pictures in any of the selections, whole categories or single subcategories.
function categoryCondition(selections: CategorySelection[]): SQL {
  const wholeCategories: PictureCategoryValue[] = [];
  const subcategories = new Map<
    PictureCategoryValue,
    PictureSubcategoryValue[]
  >();
  for (const selection of selections) {
    const { category, subcategory } = splitCategorySelection(selection);
    if (!subcategory) wholeCategories.push(category);
    else
      subcategories.set(category, [
        ...(subcategories.get(category) ?? []),
        subcategory,
      ]);
  }
  return or(
    wholeCategories.length > 0
      ? inArray(pictures.category, wholeCategories)
      : undefined,
    ...[...subcategories].map(([category, subs]) =>
      and(eq(pictures.category, category), inArray(pictures.subcategory, subs)),
    ),
  )!;
}

/*
 * WHERE conditions of a feed filter. Hidden states (drafts, queue, rejected)
 * are only for the author and staff, anyone else gets the published pictures.
 */
function pictureFilterConditions(
  filter: PicturesFilter,
  canSeeHidden: boolean,
): SQL[] {
  const pageConditions: SQL[] = [];

  if (filter.userId) {
    pageConditions.push(eq(pictures.userId, filter.userId));
  }
  if (filter.addonId) {
    pageConditions.push(
      or(
        eq(pictures.aircraftAddonId, filter.addonId),
        sql`EXISTS (
          SELECT 1 FROM ${addonsPicturesRelations}
          WHERE ${addonsPicturesRelations.pictureId} = ${pictures.id}
            AND ${addonsPicturesRelations.addonId} = ${filter.addonId}
        )`,
      )!,
    );
  }

  if (filter.addonGroupId) {
    pageConditions.push(
      showsAddon(
        db
          .select({ id: addonGroupsAddonsRelations.addonId })
          .from(addonGroupsAddonsRelations)
          .where(
            eq(addonGroupsAddonsRelations.addonGroupId, filter.addonGroupId),
          ),
      )!,
    );
  }

  if (filter.airportId) {
    pageConditions.push(takenAtAirport(filter.airportId));
  }

  if (filter.country) {
    pageConditions.push(takenInCountry(filter.country));
  }

  if (filter.airlineIds?.length) {
    pageConditions.push(inArray(pictures.airlineId, filter.airlineIds));
  }

  if (filter.aircraftRegistration) {
    pageConditions.push(showsAirframe(filter.aircraftRegistration));
  }

  if (filter.aircraftTypeDesignators?.length) {
    pageConditions.push(showsAircraftTypes(filter.aircraftTypeDesignators));
  }

  const airportFilters = [
    [pictures.locationAirportId, filter.locationAirportIcaos],
    [pictures.departureAirportId, filter.departureAirportIcaos],
    [pictures.arrivalAirportId, filter.arrivalAirportIcaos],
  ] as const;
  for (const [column, icaos] of airportFilters) {
    if (!icaos?.length) continue;
    pageConditions.push(
      inArray(
        column,
        db
          .select({ id: airports.id })
          .from(airports)
          .where(
            inArray(
              airports.gpsCode,
              icaos.map((code) => code.toUpperCase()),
            ),
          ),
      ),
    );
  }

  if (filter.flightsimIds?.length) {
    pageConditions.push(inArray(pictures.flightsimId, filter.flightsimIds));
  }

  if (filter.categories?.length) {
    pageConditions.push(categoryCondition(filter.categories));
  }

  if (filter.aspectRatios?.length) {
    pageConditions.push(inArray(pictures.aspectRatio, filter.aspectRatios));
  }

  // Both licenses selected select every picture, so neither narrows.
  const licenses = new Set(filter.licenses);
  if (licenses.size === 1) {
    pageConditions.push(
      licenses.has('cc_by_nd')
        ? eq(pictures.license, CC_BY_ND_LICENSE)
        : sql`${pictures.license} IS DISTINCT FROM ${CC_BY_ND_LICENSE}`,
    );
  }

  if (filter.excludedSubcategories?.length) {
    pageConditions.push(
      or(
        isNull(pictures.subcategory),
        notInArray(pictures.subcategory, filter.excludedSubcategories),
      )!,
    );
  }

  switch (filter.status) {
    case 'drafted':
      if (canSeeHidden) {
        pageConditions.push(inArray(pictures.status, ['processing', 'draft']));
        break;
      }
    case 'queued':
      if (canSeeHidden) {
        pageConditions.push(inArray(pictures.status, ['processing', 'queued']));
        break;
      }
    // falls through when not authorized
    case 'submitted_highlight':
      if (canSeeHidden) {
        pageConditions.push(
          inArray(pictures.highlightStatus, [
            'submitted',
            'declined',
            'highlighted',
          ]),
        );
        break;
      }
    // falls through when not authorized
    case 'rejected':
      if (canSeeHidden) {
        pageConditions.push(eq(pictures.status, 'rejected'));
        break;
      }
    // falls through when not authorized
    case 'all':
      if (!canSeeHidden) pageConditions.push(eq(pictures.status, 'accepted'));
      break;
    case 'highlighted':
      pageConditions.push(
        eq(pictures.status, 'accepted'),
        eq(pictures.highlightStatus, 'highlighted'),
      );
      break;
    default:
    case 'published':
      pageConditions.push(eq(pictures.status, 'accepted'));
      break;
  }

  return pageConditions;
}

/**
 * Full picture data, either for a page of the feed (pass `filter`) or for
 * specific pictures (pass `ids` / `uuids`).
 *
 * In list mode the page of ids is resolved in a subquery, so the aggregates
 * and correlated subqueries below only ever run over one page of rows instead
 * of over the whole table.
 */
function selectPictureRows({
  ids = [],
  uuids = [],
  filter,
  cursor = null,
  inverted = false,
  limit = PICTURE_PAGE_SIZE,
  userId = null,
  isModerator = false,
}: SelectPicturesParams) {
  const usr = alias(users, 'usr');
  const locationAirport = alias(airports, 'location');
  const departureAirport = alias(airports, 'departure');
  const arrivalAirport = alias(airports, 'arrival');
  const moderatorUser = alias(users, 'moderator');
  const screenerUser = alias(users, 'screener');
  const aircraftAddon = alias(addons, 'aircraft_addon');

  const commentCountsSq = db
    .select({
      pictureId: comments.pictureId,
      commentCount: sql<number>`COUNT(*)::int`.as('comment_count'),
    })
    .from(comments)
    .groupBy(comments.pictureId)
    .as('comment_counts');

  // Pre-aggregated to one row per picture (like commentCountsSq above) before
  // joining. Joining the raw per-addon/per-screening rows
  // directly to `pictures` and aggregating after the join would fan out:
  // with N addons and M screenings on a picture, the join produces N*M rows,
  // duplicating each addon M times and each screening N times.
  const addonsSq = db
    .select({
      pictureId: addonsPicturesRelations.pictureId,
      addons: sql<{ id: number | null; name: string }[]>`COALESCE(
        jsonb_agg(
          jsonb_build_object('id', ${addons.id}, 'name', COALESCE(${addonDisplayName(addons.id, addons.name)}, ${addonsPicturesRelations.addonString}))
        ) FILTER (WHERE COALESCE(${addons.name}, ${addonsPicturesRelations.addonString}) IS NOT NULL),
        '[]'::jsonb
      )`.as('addons'),
    })
    .from(addonsPicturesRelations)
    .leftJoin(addons, eq(addonsPicturesRelations.addonId, addons.id))
    .groupBy(addonsPicturesRelations.pictureId)
    .as('addons_sq');

  /*
   * Staff see every screening, but other screeners stay anonymous until the
   * picture is decided. Enforced here rather than in the UI, so the names never
   * reach the payload.
   */
  const screeningPicture = alias(pictures, 'screening_picture');
  const ownScreening =
    userId != null ? eq(pictureScreenings.screenerId, userId) : sql`FALSE`;
  const screenerUsername = sql`CASE WHEN ${ownScreening} OR ${inArray(screeningPicture.status, ['accepted', 'rejected'])} THEN ${screenerUser.username} END`;

  const screeningsSq = db
    .select({
      pictureId: pictureScreenings.pictureId,
      screenings: sql<ScreeningRow[]>`COALESCE(
        jsonb_agg(
          jsonb_build_object(
            'id', ${pictureScreenings.id},
            'createdAt', ${pictureScreenings.createdAt},
            'action', ${pictureScreenings.action},
            'note', ${pictureScreenings.note},
            'customReason', ${pictureScreenings.customReason},
            'final', ${pictureScreenings.final},
            'screenerUsername', ${screenerUsername},
            'reasons', to_jsonb(${pictureScreenings.reasons})
          ) ORDER BY ${pictureScreenings.createdAt} DESC
        ) FILTER (WHERE ${pictureScreenings.id} IS NOT NULL),
        '[]'::jsonb
      )`.as('screenings'),
    })
    .from(pictureScreenings)
    .innerJoin(
      screeningPicture,
      eq(pictureScreenings.pictureId, screeningPicture.id),
    )
    .leftJoin(screenerUser, eq(pictureScreenings.screenerId, screenerUser.id))
    .groupBy(pictureScreenings.pictureId)
    .as('screenings_sq');

  const ownPicture = userId != null ? eq(pictures.userId, userId) : undefined;

  // Only the author and staff are told: a queued picture is reachable by
  // anyone holding its preview link, and its place in the queue is not
  // theirs to see.
  const queuePositionVisible = isModerator
    ? sql`TRUE`
    : userId != null
      ? eq(pictures.userId, userId)
      : sql`FALSE`;

  const queuePosition = sql<number | null>`CASE
    WHEN ${queuePositionVisible} THEN ${queuePositionSql()}
    ELSE NULL
  END`;

  const visibilityClause = !isModerator
    ? or(
        ownPicture,
        eq(pictures.status, 'accepted'),
        eq(pictures.status, 'queued'),
      )
    : undefined;

  /*
   * Preview uuids are unguessable and handed out deliberately — they are the
   * author's share link for work that is not published yet — so they act as a
   * capability and reach the earlier states the id lookup above refuses. A
   * rejected picture is still staff and author only.
   */
  const previewVisibilityClause = !isModerator
    ? or(ownPicture, sql`${pictures.status} IS DISTINCT FROM 'rejected'`)
    : undefined;

  const canSeeHidden = !!userId && (filter?.userId === userId || isModerator);
  const pageConditions = filter
    ? pictureFilterConditions(filter, canSeeHidden)
    : [];

  const sortBy = filter?.sortBy ?? 'acceptedAt';
  const sortKey = allowedSorts[sortBy](pictures);
  // The direction rows are read in, walking backwards reads against the order.
  const descending = ((filter?.order ?? 'desc') === 'desc') !== inverted;

  if (filter && cursor !== null) {
    // Keyset on the full sort order, the cursor being the last row's id.
    const cursorRow = alias(pictures, 'cursor_row');
    const cursorKey = db
      .select({ sort: allowedSorts[sortBy](cursorRow), id: cursorRow.id })
      .from(cursorRow)
      .where(eq(cursorRow.id, cursor));
    pageConditions.push(
      sql`(${sortKey}, ${pictures.id}) ${sql.raw(descending ? '<' : '>')} (${cursorKey})`,
    );
  }

  const pageOrder = descending
    ? [desc(sortKey), desc(pictures.id)]
    : [asc(sortKey), asc(pictures.id)];

  // One row over the page size, so we know whether another page follows.
  const page = filter
    ? db
        .select({ id: pictures.id })
        .from(pictures)
        .where(and(...pageConditions, visibilityClause))
        .orderBy(...pageOrder)
        .limit(limit + 1)
    : null;

  return (
    db
      .select({
        id: pictures.id,
        createdAt: pictures.createdAt,
        acceptedAt: pictures.acceptedAt,
        image: pictures.image,
        userId: usr.id,
        userUsername: usr.username,
        userPfp: usr.pfp,
        userPfpPreviewHash: usr.pfpPreviewHash,
        userPfpStorageVersion: sql<1 | 2>`${usr.pfpStorageVersion}`,
        userRoles: sql<UserRoleObject[]>`COALESCE((
          SELECT JSONB_AGG(
            JSONB_BUILD_OBJECT(
              'name', ${userRoles.role},
              'hidden', ${userRoles.badgeHidden}
            )
          )
          FROM ${userRoles}
          WHERE ${userRoles.userId} = ${usr.id}
        ), '[]'::jsonb)`,
        aspectRatio: pictures.aspectRatio,
        flightsimId: flightsims.id,
        flightsimName: flightsims.name,
        flightsimShortName: flightsims.shortName,
        category: pictures.category,
        subcategory: pictures.subcategory,
        previewHash: pictures.previewHash,
        callsign: pictures.callsign,
        locationString: pictures.locationString,
        locationAirportId: locationAirport.id,
        locationAirportIcao: locationAirport.gpsCode,
        locationAirportName: locationAirport.name,
        airlineId: airlines.id,
        airlineName: sql<string>`COALESCE(${airlines.name}, ${pictures.airlineString})`,
        // Callsign of the designator the flight callsign starts with (SHT1A
        // shows SHUTTLE, not SPEEDBIRD), falling back to the primary one
        airlineCallsign: sql<string | null>`(
          SELECT ${airlineDesignators.callsign}
          FROM ${airlineDesignators}
          WHERE ${airlineDesignators.airlineId} = ${airlines.id}
          ORDER BY
            UPPER(COALESCE(${pictures.callsign}, '')) LIKE ${airlineDesignators.icao} || '%' DESC,
            ${inUseToday(airlineDesignators.validFrom, airlineDesignators.validTo)} DESC,
            ${airlineDesignators.isPrimary} DESC,
            ${airlineDesignators.id}
          LIMIT 1
        )`,
        airlineDesignators: currentAirlineDesignators(airlines.id),
        airlineLegalName: airlines.legalName,
        airlineIataCodes: currentAirlineIataCodes(airlines.id),
        // Aircraft addon, IDs are addon IDs
        aircraftId: aircraftAddon.id,
        aircraftName: sql<string>`COALESCE(${addonDisplayName(aircraftAddon.id, aircraftAddon.name)}, ${pictures.aircraftString})`,
        // First type designator of the addon, e.g. A20N
        aircraftCode: sql<string | null>`(
          SELECT ${aircraftTypes.designator}
          FROM ${addonAircraftTypes}
          JOIN ${aircraftTypes} ON ${aircraftTypes.id} = ${addonAircraftTypes.aircraftTypeId}
          WHERE ${addonAircraftTypes.addonId} = ${aircraftAddon.id}
          ORDER BY ${aircraftTypes.designator}
          LIMIT 1
        )`,
        aircraftRegistration: pictures.aircraftRegistration,
        // Null without a registration
        hasAirframePage: hasAirframePage(pictures.aircraftRegistration),
        flightTime: pictures.flightTime,
        flightDistance: pictures.flightDistance,
        flightNumber: pictures.flightNumber,
        departureAirportId: departureAirport.id,
        departureAirportIcao: departureAirport.gpsCode,
        departureAirportName: departureAirport.name,
        departureAirportMunicipality: departureAirport.municipality,
        arrivalAirportId: arrivalAirport.id,
        arrivalAirportIcao: arrivalAirport.gpsCode,
        arrivalAirportName: arrivalAirport.name,
        arrivalAirportMunicipality: arrivalAirport.municipality,
        description: pictures.description,
        accentColor: pictures.accentColor,
        previewUuid: pictures.previewUuid,
        storageVersion: sql<1 | 2>`${pictures.storageVersion}`,
        commentCount: sql<number>`COALESCE(${commentCountsSq.commentCount}, 0)`,
        likeCount: pictures.likeCount,
        addons: sql<
          { id: number | null; name: string }[]
        >`COALESCE(${addonsSq.addons}, '[]'::jsonb)`,
        status: pictures.status,
        screeningMessage: pictures.screeningMessage,
        screeningResponsible: isModerator
          ? pictures.screeningResponsible
          : sql<null>`NULL`,
        watermark: pictures.watermark,
        isLiked: sql<boolean>`EXISTS (
        SELECT 1 FROM ${pictureLikes}
        WHERE ${pictureLikes.pictureId} = ${pictures.id}
        AND ${pictureLikes.userId} = ${userId ?? null}
      )`,
        highlightStatus: pictures.highlightStatus,
        highlightVotesFor: isModerator
          ? sql<number>`(
            SELECT COUNT(*) FROM ${highlightVotes}
            WHERE ${highlightVotes.pictureId} = ${pictures.id}
            AND ${highlightVotes.vote} = 'for'
          )`
          : sql<number>`0`,
        highlightVotesAgainst: isModerator
          ? sql<number>`(
            SELECT COUNT(*) FROM ${highlightVotes}
            WHERE ${highlightVotes.pictureId} = ${pictures.id}
            AND ${highlightVotes.vote} = 'against'
          )`
          : sql<number>`0`,
        // Denominator of the highlight vote threshold — see selectStaffCount,
        // which this mirrors. Carried on the picture so the vote UI reads the
        // same numbers wherever it is rendered.
        totalStaff: isModerator
          ? sql<number>`(
            SELECT COUNT(*)::int FROM ${users}
            WHERE NOT EXISTS (
              SELECT 1 FROM ${userRoles}
              WHERE ${userRoles.userId} = ${users.id}
              AND ${userRoles.role} = 'banned'
            )
            AND EXISTS (
              SELECT 1 FROM ${userRoles}
              WHERE ${userRoles.userId} = ${users.id}
              AND ${userRoles.role} IN ('screener', 'admin')
            )
          )`
          : sql<number>`0`,
        highlightVoteMessages: isModerator
          ? sql<string[]>`(
            SELECT COALESCE(jsonb_agg(${highlightVotes.message} ORDER BY ${highlightVotes.createdAt}), '[]'::jsonb)
            FROM ${highlightVotes}
            WHERE ${highlightVotes.pictureId} = ${pictures.id}
            AND ${highlightVotes.message} IS NOT NULL
          )`
          : sql<string[]>`'[]'::jsonb`,
        currentModeratorHighlightVote: isModerator
          ? sql<'for' | 'against' | null>`(
            SELECT ${highlightVotes.vote} FROM ${highlightVotes}
            WHERE ${highlightVotes.pictureId} = ${pictures.id}
            AND ${highlightVotes.userId} = ${userId ?? null}
            LIMIT 1
          )`
          : sql<null>`NULL`,
        moderatorUsername: isModerator
          ? moderatorUser.username
          : sql<null>`NULL`,
        moderatorPfp: isModerator ? moderatorUser.pfp : sql<null>`NULL`,
        moderatorPfpPreviewHash: isModerator
          ? moderatorUser.pfpPreviewHash
          : sql<null>`NULL`,
        moderatorPfpStorageVersion: isModerator
          ? sql<1 | 2 | null>`${moderatorUser.pfpStorageVersion}`
          : sql<null>`NULL`,
        discordQueueThreadUrl: pictures.discordQueueThreadUrl,
        discordHighlightThreadUrl: pictures.discordHighlightThreadUrl,
        screenings: isModerator
          ? sql<
              ScreeningRow[]
            >`COALESCE(${screeningsSq.screenings}, '[]'::jsonb)`
          : sql<ScreeningRow[]>`'[]'::jsonb`,
        isEscalated: isModerator
          ? sql<boolean>`${escalatedCondition()}`
          : sql<boolean>`FALSE`,
        // Unlike `screenings`, exposed to every viewer — the author needs to
        // know whether their queued submission still qualifies for a
        // no-history dequeue, without seeing who screened it or why.
        hasActiveScreening: sql<boolean>`EXISTS (
          SELECT 1 FROM ${pictureScreenings}
          WHERE ${pictureScreenings.pictureId} = ${pictures.id}
          AND ${pictureScreenings.action} != 'skip'
          AND ${pictureScreenings.action} != 'edit'
        )`,
        license: pictures.license,
        queuePosition,
        // Author only, a picture gets one appeal, see selectHasRejectionAppeal
        hasRejectionAppeal: ownPicture
          ? sql<boolean>`EXISTS (
            SELECT 1 FROM ${reports}
            WHERE ${reports.pictureId} = ${pictures.id}
            AND ${reports.kind} = 'rejection_appeal'
          )`
          : sql<boolean>`FALSE`,
      })
      .from(pictures)
      .leftJoin(usr, eq(pictures.userId, usr.id))
      .leftJoin(flightsims, eq(pictures.flightsimId, flightsims.id))
      .leftJoin(
        locationAirport,
        eq(pictures.locationAirportId, locationAirport.id),
      )
      .leftJoin(airlines, eq(pictures.airlineId, airlines.id))
      .leftJoin(aircraftAddon, eq(pictures.aircraftAddonId, aircraftAddon.id))
      .leftJoin(
        departureAirport,
        eq(pictures.departureAirportId, departureAirport.id),
      )
      .leftJoin(
        arrivalAirport,
        eq(pictures.arrivalAirportId, arrivalAirport.id),
      )
      .leftJoin(commentCountsSq, eq(pictures.id, commentCountsSq.pictureId))
      .leftJoin(addonsSq, eq(pictures.id, addonsSq.pictureId))
      .leftJoin(screeningsSq, eq(pictures.id, screeningsSq.pictureId))
      .leftJoin(
        moderatorUser,
        eq(pictures.screeningResponsible, moderatorUser.id),
      )
      .where(
        page
          ? inArray(pictures.id, page)
          : or(
              ids.length > 0
                ? and(inArray(pictures.id, ids), visibilityClause)
                : sql`false`,
              uuids.length > 0
                ? and(
                    inArray(pictures.previewUuid, uuids),
                    previewVisibilityClause,
                  )
                : sql`false`,
            ),
      )
      .groupBy(
        pictures.id,
        usr.id,
        flightsims.id,
        flightsims.name,
        flightsims.shortName,
        locationAirport.id,
        locationAirport.gpsCode,
        locationAirport.name,
        airlines.id,
        airlines.name,
        aircraftAddon.id,
        aircraftAddon.name,
        departureAirport.id,
        departureAirport.gpsCode,
        departureAirport.name,
        arrivalAirport.id,
        arrivalAirport.gpsCode,
        arrivalAirport.name,
        commentCountsSq.commentCount,
        addonsSq.addons,
        screeningsSq.screenings,
        moderatorUser.id,
      )
      // List mode keeps the feed order; lookup mode returns the pictures in the
      // order they were asked for.
      .orderBy(
        ...(page
          ? pageOrder
          : [
              sql`COALESCE(
      array_position(${
        ids.length > 0
          ? sql`ARRAY[${sql.join(
              ids.map((v) => sql`${v}`),
              sql.raw(', '),
            )}]::bigint[]`
          : sql`ARRAY[]::bigint[]`
      }, ${pictures.id}),
      array_position(${
        uuids.length > 0
          ? sql`ARRAY[${sql.join(
              uuids.map((v) => sql`${v}`),
              sql.raw(', '),
            )}]::uuid[]`
          : sql`ARRAY[]::uuid[]`
      }, ${pictures.previewUuid})
    )`,
            ]),
      )
  );
}

export type PictureRow = Awaited<ReturnType<typeof selectPictureRows>>[number];

export async function selectPictures(params: SelectPicturesParams): Promise<{
  rows: PictureRow[];
  hasMore: boolean;
  nextCursor?: number;
}> {
  const rows = await selectPictureRows(params);

  const limit = params.limit ?? PICTURE_PAGE_SIZE;
  const hasMore = !!params.filter && rows.length > limit;
  if (hasMore) rows.pop();

  return {
    rows,
    hasMore,
    nextCursor: params.filter ? rows[rows.length - 1]?.id : undefined,
  };
}

/*
 * Cursor a page of a published list starts after, for the page links of
 * crawlers and visitors without JavaScript. Null past the last page.
 */
export async function selectPageCursor(filter: PicturesFilter, page: number) {
  const sortKey = allowedSorts[filter.sortBy ?? 'acceptedAt'](pictures);
  const order = filter.order === 'asc' ? asc : desc;
  const [row] = await db
    .select({ id: pictures.id })
    .from(pictures)
    .where(and(...pictureFilterConditions(filter, false)))
    .orderBy(order(sortKey), order(pictures.id))
    .limit(1)
    .offset((page - 1) * PICTURE_PAGE_SIZE - 1);
  return row?.id ?? null;
}

/*
 * Where a picture sits in the screening queue, 1-based, or null when it is
 * not queued. Counts the queued pictures ahead of it in the same order the
 * pull claims them (see queueOrder), itself included, so the picture a
 * screener would be handed next reports 1.
 *
 * The alias only gives the inner columns their `ahead.` qualifier — the FROM
 * clause has to name it itself, since drizzle would otherwise render an
 * aliased table as the bare alias.
 */
function queuePositionSql() {
  const AHEAD_ALIAS = 'ahead';
  const ahead = alias(pictures, AHEAD_ALIAS);
  return sql<number | null>`CASE
    WHEN ${pictures.status} = 'queued' THEN (
      SELECT COUNT(*)::int FROM ${pictures} ${sql.raw(AHEAD_ALIAS)}
      WHERE ${ahead.status} = 'queued'
      AND (
        COALESCE(${ahead.queuedAt}, ${ahead.createdAt})
          < COALESCE(${pictures.queuedAt}, ${pictures.createdAt})
        OR (
          COALESCE(${ahead.queuedAt}, ${ahead.createdAt})
            = COALESCE(${pictures.queuedAt}, ${pictures.createdAt})
          AND ${ahead.id} <= ${pictures.id}
        )
      )
    )
    ELSE NULL
  END`;
}

// Oldest submission first. `created_at` only covers pre-`queued_at` rows.
function queueOrder() {
  return sql`COALESCE(${pictures.queuedAt}, ${pictures.createdAt}) ASC`;
}

// Aircraft, airline or addon the uploader typed instead of picking. Resolving
// these means adding to the catalog, so they go to database managers.
export function customFieldsCondition() {
  return sql`(
    ${pictures.aircraftString} IS NOT NULL
    OR ${pictures.airlineString} IS NOT NULL
    OR EXISTS (
      SELECT 1 FROM ${addonsPicturesRelations}
      WHERE ${addonsPicturesRelations.pictureId} = ${pictures.id}
      AND ${addonsPicturesRelations.addonString} IS NOT NULL
    )
  )`;
}

export async function selectHasUnresolvedCustomFields(
  pictureId: number,
): Promise<boolean> {
  const result = await db
    .select({ id: pictures.id })
    .from(pictures)
    .where(and(eq(pictures.id, pictureId), customFieldsCondition()))
    .limit(1);
  return result.length > 0;
}

export async function selectClaimedPictureForScreener(userId: number) {
  const result = await db
    .select({
      id: pictures.id,
      previewUuid: pictures.previewUuid,
    })
    .from(pictures)
    .where(
      and(
        eq(pictures.status, 'queued'),
        eq(pictures.screeningResponsible, userId),
      ),
    )
    .limit(1);
  return result[0] ?? null;
}

export async function selectAndClaimOldestQueuedPicture(userId: number) {
  const isDevelopment = process.env.APP_ENV === 'development';

  const oldestUnclaimed = db
    .select({ id: pictures.id })
    .from(pictures)
    .where(
      and(
        eq(pictures.status, 'queued'),
        isNull(pictures.screeningResponsible),
        isDevelopment ? undefined : ne(pictures.userId, userId),
        // Database managers only, see selectAndClaimOldestCustomFieldPicture.
        sql`NOT (${customFieldsCondition()})`,
        // Escalated submissions are for senior screeners, see
        // selectAndClaimOldestEscalatedPicture.
        sql`NOT (${escalatedCondition()})`,
        // 'skip' and 'edit' are not opinions on the picture, so neither
        // should cost it a screener.
        sql`NOT EXISTS (
          SELECT 1 FROM ${pictureScreenings}
          WHERE ${pictureScreenings.pictureId} = ${pictures.id}
          AND ${pictureScreenings.screenerId} = ${userId}
          AND ${notInArray(pictureScreenings.action, ['skip', 'edit'])}
        )`,
      ),
    )
    .orderBy(
      // Pictures this screener already skipped are only served again once
      // nothing fresh is left in the queue.
      sql`EXISTS (
        SELECT 1 FROM ${pictureScreenings}
        WHERE ${pictureScreenings.pictureId} = ${pictures.id}
        AND ${pictureScreenings.screenerId} = ${userId}
        AND ${eq(pictureScreenings.action, 'skip')}
      )`,
      queueOrder(),
      asc(pictures.id),
    )
    .limit(1)
    .for('update', { skipLocked: true });

  const result = await db
    .update(pictures)
    .set({ screeningResponsible: userId, claimedAt: sql`now()` })
    .where(inArray(pictures.id, oldestUnclaimed))
    .returning({ id: pictures.id, previewUuid: pictures.previewUuid });

  return result[0] ?? null;
}

export async function selectClaimedCustomFieldPictureForScreener(
  userId: number,
) {
  const result = await db
    .select({
      id: pictures.id,
      previewUuid: pictures.previewUuid,
    })
    .from(pictures)
    .where(
      and(
        eq(pictures.status, 'queued'),
        eq(pictures.screeningResponsible, userId),
        customFieldsCondition(),
      ),
    )
    .limit(1);
  return result[0] ?? null;
}

export async function selectAndClaimOldestCustomFieldPicture(userId: number) {
  const oldestUnclaimed = db
    .select({ id: pictures.id })
    .from(pictures)
    .where(
      and(
        eq(pictures.status, 'queued'),
        isNull(pictures.screeningResponsible),
        customFieldsCondition(),
      ),
    )
    .orderBy(queueOrder(), asc(pictures.id))
    .limit(1)
    .for('update', { skipLocked: true });

  const result = await db
    .update(pictures)
    .set({ screeningResponsible: userId, claimedAt: sql`now()` })
    .where(inArray(pictures.id, oldestUnclaimed))
    .returning({ id: pictures.id, previewUuid: pictures.previewUuid });

  return result[0] ?? null;
}

export async function selectCustomFieldQueueCount(): Promise<number> {
  const result = await db
    .select({ count: count() })
    .from(pictures)
    .where(and(eq(pictures.status, 'queued'), customFieldsCondition()));

  return result[0]?.count ?? 0;
}

/*
 * There is no 'escalated' picture status — an escalated picture is still
 * 'queued'. Escalation is instead read back off the screening history: either
 * a screener explicitly escalated it (action = 'escalate'), or two screeners
 * disagreed (both an 'accept' and a 'reject' row exist). A queued picture can
 * only carry non-final accept/reject rows — a final one would have moved it
 * out of 'queued' — so the mere presence of both actions means disagreement.
 */
export function escalatedCondition() {
  return sql`(
    EXISTS (
      SELECT 1 FROM ${pictureScreenings}
      WHERE ${pictureScreenings.pictureId} = ${pictures.id}
      AND ${pictureScreenings.action} = 'escalate'
    )
    OR (
      EXISTS (
        SELECT 1 FROM ${pictureScreenings}
        WHERE ${pictureScreenings.pictureId} = ${pictures.id}
        AND ${pictureScreenings.action} = 'accept'
      )
      AND EXISTS (
        SELECT 1 FROM ${pictureScreenings}
        WHERE ${pictureScreenings.pictureId} = ${pictures.id}
        AND ${pictureScreenings.action} = 'reject'
      )
    )
  )`;
}

export async function selectIsEscalated(pictureId: number): Promise<boolean> {
  const result = await db
    .select({ id: pictures.id })
    .from(pictures)
    .where(and(eq(pictures.id, pictureId), escalatedCondition()))
    .limit(1);
  return result.length > 0;
}

export async function selectClaimedEscalatedPictureForScreener(userId: number) {
  const result = await db
    .select({
      id: pictures.id,
      previewUuid: pictures.previewUuid,
    })
    .from(pictures)
    .where(
      and(
        eq(pictures.status, 'queued'),
        escalatedCondition(),
        eq(pictures.screeningResponsible, userId),
      ),
    )
    .limit(1);
  return result[0] ?? null;
}

export async function selectAndClaimOldestEscalatedPicture(userId: number) {
  const isDevelopment = process.env.APP_ENV === 'development';

  const oldestUnclaimed = db
    .select({ id: pictures.id })
    .from(pictures)
    .where(
      and(
        eq(pictures.status, 'queued'),
        escalatedCondition(),
        isNull(pictures.screeningResponsible),
        isDevelopment ? undefined : ne(pictures.userId, userId),
        // 'skip' and 'edit' are not opinions on the picture, so neither
        // should block the escalated decision.
        sql`NOT EXISTS (
          SELECT 1 FROM ${pictureScreenings}
          WHERE ${pictureScreenings.pictureId} = ${pictures.id}
          AND ${pictureScreenings.screenerId} = ${userId}
          AND ${notInArray(pictureScreenings.action, ['skip', 'edit'])}
        )`,
      ),
    )
    .orderBy(
      // Pictures this screener already skipped are only served again once
      // nothing fresh is left in the queue.
      sql`EXISTS (
        SELECT 1 FROM ${pictureScreenings}
        WHERE ${pictureScreenings.pictureId} = ${pictures.id}
        AND ${pictureScreenings.screenerId} = ${userId}
        AND ${eq(pictureScreenings.action, 'skip')}
      )`,
      queueOrder(),
      asc(pictures.id),
    )
    .limit(1)
    .for('update', { skipLocked: true });

  const result = await db
    .update(pictures)
    .set({ screeningResponsible: userId, claimedAt: sql`now()` })
    .where(inArray(pictures.id, oldestUnclaimed))
    .returning({ id: pictures.id, previewUuid: pictures.previewUuid });

  return result[0] ?? null;
}

export async function selectSubmissionQueueCounts() {
  const [statusCounts, escalatedResult, photosCountsResult] = await Promise.all(
    [
      db
        .select({
          status: pictures.status,
          count: count(),
        })
        .from(pictures)
        .where(
          or(eq(pictures.status, 'queued'), eq(pictures.status, 'processing')),
        )
        .groupBy(pictures.status),
      db
        .select({ count: count() })
        .from(pictures)
        .where(and(eq(pictures.status, 'queued'), escalatedCondition())),
      // Accepted/rejected totals come from the users table's denormalized
      // per-user counters rather than scanning pictures by status.
      db
        .select({
          accepted:
            sql<number>`coalesce(sum(${users.acceptedPhotosCount}), 0)`.mapWith(
              Number,
            ),
          rejected:
            sql<number>`coalesce(sum(${users.rejectedPhotosCount}), 0)`.mapWith(
              Number,
            ),
        })
        .from(users),
    ],
  );

  const queued = statusCounts.find((r) => r.status === 'queued');
  const processing = statusCounts.find((r) => r.status === 'processing');
  const escalated = escalatedResult[0]?.count ?? 0;

  return {
    // Escalated pictures are also 'queued' but are broken out separately.
    queued: (queued?.count ?? 0) - escalated,
    processing: processing?.count ?? 0,
    accepted: photosCountsResult[0]?.accepted ?? 0,
    rejected: photosCountsResult[0]?.rejected ?? 0,
    escalated,
  };
}

export async function selectAwaitingSecondOpinionCount(): Promise<number> {
  const result = await db
    .select({ count: count() })
    .from(pictures)
    .where(
      and(
        eq(pictures.status, 'queued'),
        sql`EXISTS (
          SELECT 1 FROM ${pictureScreenings}
          WHERE ${pictureScreenings.pictureId} = ${pictures.id}
          AND ${pictureScreenings.action} IN ('accept', 'reject')
        )`,
        sql`NOT (${escalatedCondition()})`,
      ),
    );

  return result[0]?.count ?? 0;
}

// The screener's latest opinions and where each picture stands now. Only
// their own rows, so nothing of another screener's vote is read. Keyset paged
// on the identity id, which orders like created_at without ties.
export async function selectScreenerVotes(
  screenerId: number,
  { limit, cursor }: { limit: number; cursor?: number },
) {
  return await db
    .select({
      id: pictureScreenings.id,
      createdAt: pictureScreenings.createdAt,
      action: pictureScreenings.action,
      final: pictureScreenings.final,
      pictureId: pictures.id,
      previewUuid: pictures.previewUuid,
      image: pictures.image,
      storageVersion: sql<1 | 2>`${pictures.storageVersion}`,
      previewHash: pictures.previewHash,
      status: pictures.status,
      isEscalated: sql<boolean>`${escalatedCondition()}`,
      queuePosition: queuePositionSql(),
    })
    .from(pictureScreenings)
    .innerJoin(pictures, eq(pictureScreenings.pictureId, pictures.id))
    .where(
      and(
        eq(pictureScreenings.screenerId, screenerId),
        inArray(pictureScreenings.action, ['accept', 'reject', 'escalate']),
        cursor !== undefined ? lt(pictureScreenings.id, cursor) : undefined,
      ),
    )
    .orderBy(desc(pictureScreenings.id))
    .limit(limit);
}

export type ScreenerVoteRow = Awaited<
  ReturnType<typeof selectScreenerVotes>
>[number];

export async function selectAvailableForScreenerCount(
  userId: number,
): Promise<number> {
  const isDevelopment = process.env.APP_ENV === 'development';

  const result = await db
    .select({ count: count() })
    .from(pictures)
    .where(
      and(
        eq(pictures.status, 'queued'),
        isNull(pictures.screeningResponsible),
        isDevelopment ? undefined : ne(pictures.userId, userId),
        // Must match selectAndClaimOldestQueuedPicture, or the count
        // promises work the pull refuses.
        sql`NOT (${customFieldsCondition()})`,
        sql`NOT (${escalatedCondition()})`,
        sql`NOT EXISTS (
          SELECT 1 FROM ${pictureScreenings}
          WHERE ${pictureScreenings.pictureId} = ${pictures.id}
          AND ${pictureScreenings.screenerId} = ${userId}
        )`,
      ),
    );

  return result[0]?.count ?? 0;
}

export async function selectPictureById(id: number) {
  const result = await db
    .select({
      id: pictures.id,
      image: pictures.image,
      userId: pictures.userId,
      previewUuid: pictures.previewUuid,
      status: pictures.status,
      storageVersion: pictures.storageVersion,
      watermark: pictures.watermark,
      discordHighlightThreadUrl: pictures.discordHighlightThreadUrl,
      createdAt: pictures.createdAt,
      aircraftString: pictures.aircraftString,
      airlineString: pictures.airlineString,
    })
    .from(pictures)
    .where(eq(pictures.id, id))
    .limit(1);
  return result[0] ?? null;
}

// Leaves the earlier reject screenings' grounds out of a final rejection.
export async function updateRejectScreeningsIgnored(
  pictureId: number,
): Promise<void> {
  await db
    .update(pictureScreenings)
    .set({ reasonsIgnored: true })
    .where(
      and(
        eq(pictureScreenings.pictureId, pictureId),
        eq(pictureScreenings.action, 'reject'),
      ),
    );
}

export async function selectPictureHistogram(id: number) {
  const result = await db
    .select({
      userId: pictures.userId,
      histogram: pictures.histogram,
    })
    .from(pictures)
    .where(eq(pictures.id, id))
    .limit(1);
  return result[0] ?? null;
}

export async function selectPictureForIngest(imageKey: string) {
  const result = await db
    .select({
      id: pictures.id,
      previewUuid: pictures.previewUuid,
      userId: pictures.userId,
    })
    .from(pictures)
    .where(eq(pictures.image, imageKey))
    .limit(1);
  return result[0] ?? null;
}

export async function selectPictureWithAuthor(id: number) {
  const result = await db
    .select({
      image: pictures.image,
      userId: pictures.userId,
      authorUsername: users.username,
      discordQueueMessageId: pictures.discordQueueMessageId,
    })
    .from(pictures)
    .innerJoin(users, eq(users.id, pictures.userId))
    .where(eq(pictures.id, id))
    .limit(1);
  return result[0] ?? null;
}

export type InsertPictureValues = Pick<
  InferInsertModel<typeof pictures>,
  | 'userId'
  | 'image'
  | 'storageVersion'
  | 'status'
  | 'aspectRatio'
  | 'license'
  | 'description'
>;

export async function insertPicture(values: InsertPictureValues) {
  const result = await db
    .insert(pictures)
    .values(values)
    .returning({ id: pictures.id, previewUuid: pictures.previewUuid });
  return result[0];
}

export async function insertAddonPictureString(
  pictureId: number,
  addonString: string,
): Promise<void> {
  await db.insert(addonsPicturesRelations).values({ pictureId, addonString });
}

export async function insertAddonPictureId(
  pictureId: number,
  addonId: number,
): Promise<void> {
  await db.insert(addonsPicturesRelations).values({ pictureId, addonId });
}

export async function deleteAddonPictureRelations(
  pictureId: number,
): Promise<void> {
  await db
    .delete(addonsPicturesRelations)
    .where(eq(addonsPicturesRelations.pictureId, pictureId));
}

export async function updatePictureOnProcessingFailed(
  imageKey: string,
  message: string,
): Promise<void> {
  await db
    .update(pictures)
    .set({ status: 'rejected', screeningMessage: message })
    .where(eq(pictures.image, imageKey));
}

export async function updatePictureOnIngest(
  imageKey: string,
  inappropriateDetected: boolean,
  accentColor: string,
  previewHash: string,
  histogram: HistogramBins,
  rejectionMessage: string | null,
): Promise<void> {
  await db
    .update(pictures)
    .set({
      status: rejectionMessage ? 'rejected' : 'draft',
      ...(rejectionMessage && { screeningMessage: rejectionMessage }),
      inappropriateDetected,
      accentColor,
      previewHash,
      histogram,
    })
    .where(eq(pictures.image, imageKey));
}

// Metadata is saved separately, see updatePictureScreeningMetadata.
export async function updatePictureAccepted(
  id: number,
  screeningResponsible: number,
): Promise<void> {
  await db
    .update(pictures)
    .set({
      status: 'accepted',
      screeningMessage: null,
      screeningResponsible,
      claimedAt: null,
      acceptedAt: sql`now()`,
      lastModified: sql`now()`,
    })
    .where(eq(pictures.id, id));
}

export async function updatePictureRejected(
  id: number,
  reason: string,
  moderatorId: number,
): Promise<void> {
  await db
    .update(pictures)
    .set({
      status: 'rejected',
      screeningMessage: reason,
      screeningResponsible: moderatorId,
      claimedAt: null,
    })
    .where(eq(pictures.id, id));
}

export async function updatePictureSkipped(id: number): Promise<void> {
  await db
    .update(pictures)
    .set({ screeningResponsible: null, claimedAt: null })
    .where(eq(pictures.id, id));
}

export type ScreeningMetadataValues = {
  description: string;
  callsign: string | null;
  flightNumber: string | null;
  category: (typeof pictureCategoryEnum.enumValues)[number];
  subcategory: (typeof pictureSubcategoryEnum.enumValues)[number];
  locationString: string | null;
  locationAirportId: number | null;
  flightTime: number | null;
  airlineId: number | null;
  airlineString?: null;
  departureAirportId: number | null;
  arrivalAirportId: number | null;
  aircraftAddonId: number | null;
  aircraftString?: null;
  aircraftRegistration: string | null;
  flightDistance: number;
};

export async function updatePictureScreeningMetadata(
  id: number,
  values: ScreeningMetadataValues,
): Promise<void> {
  await db
    .update(pictures)
    .set({
      ...values,
      lastModified: sql`now()`,
    })
    .where(eq(pictures.id, id));
}

export type UpdatePictureMetadataValues = Partial<
  Pick<
    InferInsertModel<typeof pictures>,
    | 'flightsimId'
    | 'category'
    | 'subcategory'
    | 'callsign'
    | 'locationString'
    | 'locationAirportId'
    | 'airlineId'
    | 'airlineString'
    | 'aircraftAddonId'
    | 'aircraftString'
    | 'aircraftRegistration'
    | 'flightTime'
    | 'flightDistance'
    | 'flightNumber'
    | 'departureAirportId'
    | 'arrivalAirportId'
    | 'description'
    | 'license'
    | 'status'
    | 'queuedAt'
  >
>;

export async function updatePictureMetadata(
  id: number,
  values: UpdatePictureMetadataValues,
): Promise<void> {
  await db
    .update(pictures)
    .set({ ...values, lastModified: sql`now()` })
    .where(eq(pictures.id, id));
}

export async function updatePictureWatermark(
  id: number,
  watermark: Record<string, unknown>,
): Promise<void> {
  await db
    .update(pictures)
    .set({ watermark, status: 'processing' })
    .where(eq(pictures.id, id));
}

export async function updatePictureOnWatermarkIngest(
  imageKey: string,
): Promise<void> {
  await db
    .update(pictures)
    .set({ status: 'draft', lastModified: sql`now()` })
    .where(eq(pictures.image, imageKey));
}

export async function updatePictureHighlightStatus(
  pictureId: number,
  highlightStatus: 'highlighted' | 'declined',
): Promise<void> {
  await db
    .update(pictures)
    .set({ highlightStatus })
    .where(eq(pictures.id, pictureId));
}

export async function selectPictureIsHighlighted(
  pictureId: number,
): Promise<boolean> {
  const result = await db
    .select({ id: pictures.id })
    .from(pictures)
    .where(
      and(
        eq(pictures.id, pictureId),
        eq(pictures.highlightStatus, 'highlighted'),
      ),
    )
    .limit(1);
  return result.length > 0;
}

export async function deletePictureById(id: number): Promise<void> {
  await db.delete(pictures).where(eq(pictures.id, id));
}

export async function selectPictureForQueueRemoval(id: number) {
  const result = await db
    .select({
      status: pictures.status,
      userId: pictures.userId,
      authorUsername: users.username,
      discordQueueMessageId: pictures.discordQueueMessageId,
      hasActiveScreening: sql<boolean>`EXISTS (
        SELECT 1 FROM ${pictureScreenings}
        WHERE ${pictureScreenings.pictureId} = ${pictures.id}
        AND ${pictureScreenings.action} != 'skip'
        AND ${pictureScreenings.action} != 'edit'
      )`,
    })
    .from(pictures)
    .innerJoin(users, eq(users.id, pictures.userId))
    .where(eq(pictures.id, id))
    .limit(1);
  return result[0] ?? null;
}

export async function deletePictureScreeningsByPictureId(
  pictureId: number,
): Promise<void> {
  await db
    .delete(pictureScreenings)
    .where(eq(pictureScreenings.pictureId, pictureId));
}

export async function updatePictureRemovedFromQueue(id: number): Promise<void> {
  await db
    .update(pictures)
    .set({
      status: 'draft',
      queuedAt: null,
      discordQueueMessageId: null,
      discordQueueThreadUrl: null,
      screeningResponsible: null,
      claimedAt: null,
      lastModified: sql`now()`,
    })
    .where(eq(pictures.id, id));
}

/*
 * Sitemap sources. Only accepted pictures render a page, every other status
 * 404s, so anything else here would be submitted to crawlers as a soft 404.
 */
export async function selectAcceptedPictureCount(): Promise<number> {
  const result = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(pictures)
    .where(eq(pictures.status, 'accepted'));
  return Number(result[0]?.count ?? 0);
}

export async function selectAcceptedPicturesInRange(
  offset: number,
  limit: number,
) {
  return await db
    .select({
      id: pictures.id,
      image: pictures.image,
      storageVersion: sql<1 | 2>`${pictures.storageVersion}`,
      lastModified: pictures.lastModified,
    })
    .from(pictures)
    .where(eq(pictures.status, 'accepted'))
    .orderBy(asc(pictures.id))
    .limit(limit)
    .offset(offset);
}

export async function selectPictureLikedUsers(pictureId: number) {
  return await db
    .select({
      id: users.id,
      username: users.username,
      pfp: users.pfp,
      pfpPreviewHash: users.pfpPreviewHash,
      pfpStorageVersion: users.pfpStorageVersion,
    })
    .from(pictureLikes)
    .innerJoin(users, eq(users.id, pictureLikes.userId))
    .where(eq(pictureLikes.pictureId, pictureId))
    .orderBy(desc(pictureLikes.createdAt));
}

export async function selectPictureLikeExists(
  pictureId: number,
  userId: number,
): Promise<boolean> {
  const result = await db
    .select({ id: pictureLikes.id })
    .from(pictureLikes)
    .where(
      and(
        eq(pictureLikes.pictureId, pictureId),
        eq(pictureLikes.userId, userId),
      ),
    )
    .limit(1);
  return result.length > 0;
}

export async function insertPictureLike(
  pictureId: number,
  userId: number,
): Promise<void> {
  // A repeated like, e.g. a double click, is already counted.
  await db
    .insert(pictureLikes)
    .values({ pictureId, userId })
    .onConflictDoNothing();
}

export async function insertPictureScreening(
  pictureId: number,
  screenerId: number | null,
  action: (typeof screenerActionEnum.enumValues)[number],
  reasons: string[] | null,
  note: string,
  final: boolean,
  customReason: string | null = null,
): Promise<void> {
  await db.insert(pictureScreenings).values({
    pictureId,
    screenerId,
    action,
    reasons,
    note,
    final,
    customReason,
    // Read before the claim is released, so it times the review
    claimedAt: sql`(
      SELECT ${pictures.claimedAt} FROM ${pictures}
      WHERE ${pictures.id} = ${pictureId}
      AND ${pictures.screeningResponsible} = ${screenerId}
    )`,
  });
}

/*
 * The prior screeners' free text is read here and nowhere else: it is merged
 * into the author-facing reasons at the moment the rejection becomes final, so
 * it never reaches a screener who is still forming an opinion.
 */
export async function selectPriorVotes(pictureId: number) {
  return await db
    .select({
      id: pictureScreenings.id,
      screenerId: pictureScreenings.screenerId,
      action: pictureScreenings.action,
      reasons: pictureScreenings.reasons,
      customReason: pictureScreenings.customReason,
      reasonsIgnored: pictureScreenings.reasonsIgnored,
    })
    .from(pictureScreenings)
    .where(
      and(
        eq(pictureScreenings.pictureId, pictureId),
        inArray(pictureScreenings.action, ['accept', 'reject', 'escalate']),
      ),
    )
    .orderBy(asc(pictureScreenings.createdAt));
}

export type PriorVote = Awaited<ReturnType<typeof selectPriorVotes>>[number];

export async function deletePictureLike(
  pictureId: number,
  userId: number,
): Promise<void> {
  await db
    .delete(pictureLikes)
    .where(
      and(
        eq(pictureLikes.pictureId, pictureId),
        eq(pictureLikes.userId, userId),
      ),
    );
}

export async function selectPictureLikeCount(
  pictureId: number,
): Promise<number> {
  const result = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(pictureLikes)
    .where(eq(pictureLikes.pictureId, pictureId));
  return Number(result[0]?.count ?? 0);
}

export async function selectPictureForDiscordBot(id: number) {
  const moderatorUser = alias(users, 'moderator');
  const locationAirport = alias(airports, 'location');

  const result = await db
    .select({
      id: pictures.id,
      image: pictures.image,
      description: pictures.description,
      accentColor: pictures.accentColor,
      createdAt: pictures.createdAt,
      queuedAt: pictures.queuedAt,
      previewUuid: pictures.previewUuid,
      status: pictures.status,
      aircraftString: pictures.aircraftString,
      airlineString: pictures.airlineString,
      discordQueueMessageId: pictures.discordQueueMessageId,
      discordHighlightMessageId: pictures.discordHighlightMessageId,
      storageVersion: pictures.storageVersion,
      category: pictures.category,
      subcategory: pictures.subcategory,
      locationString: pictures.locationString,
      locationAirportIcao: locationAirport.gpsCode,
      aircraftName: sql<string>`COALESCE(${addonDisplayName(addons.id, addons.name)}, ${pictures.aircraftString})`,
      flightsimName: flightsims.name,
      username: users.username,
      pfp: users.pfp,
      pfpStorageVersion: users.pfpStorageVersion,
      moderatorUsername: moderatorUser.username,
      screeningMessage: pictures.screeningMessage,
    })
    .from(pictures)
    .innerJoin(users, eq(users.id, pictures.userId))
    .leftJoin(
      locationAirport,
      eq(locationAirport.id, pictures.locationAirportId),
    )
    .leftJoin(addons, eq(addons.id, pictures.aircraftAddonId))
    .leftJoin(flightsims, eq(flightsims.id, pictures.flightsimId))
    .leftJoin(
      moderatorUser,
      eq(moderatorUser.id, pictures.screeningResponsible),
    )
    .where(eq(pictures.id, id))
    .limit(1);

  return result[0] ?? null;
}

export async function updatePictureDiscordQueueMessageId(
  id: number,
  discordQueueMessageId: string | null,
): Promise<void> {
  await db
    .update(pictures)
    .set({ discordQueueMessageId })
    .where(eq(pictures.id, id));
}

export async function updatePictureDiscordQueueThreadUrl(
  id: number,
  discordQueueThreadUrl: string | null,
): Promise<void> {
  await db
    .update(pictures)
    .set({ discordQueueThreadUrl })
    .where(eq(pictures.id, id));
}

export async function updatePictureDiscordHighlightThreadUrl(
  id: number,
  discordHighlightThreadUrl: string | null,
): Promise<void> {
  await db
    .update(pictures)
    .set({ discordHighlightThreadUrl })
    .where(eq(pictures.id, id));
}

export async function updatePictureDiscordHighlightMessageId(
  id: number,
  discordHighlightMessageId: string | null,
): Promise<void> {
  await db
    .update(pictures)
    .set({ discordHighlightMessageId })
    .where(eq(pictures.id, id));
}
