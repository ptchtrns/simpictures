import 'server-only';

import { alias } from 'drizzle-orm/pg-core';
import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  inArray,
  isNotNull,
  lt,
  sql,
  SQL,
} from 'drizzle-orm';

import { db } from '../index';
import { pictures, pictureScreenings, userRoles, users } from '../schema';
import { customFieldsCondition, escalatedCondition } from './pictures';
import { QUICK_REVIEW_SECONDS } from '@/lib/utils/screenerActivity';

/*
 * Statistics on the screening history. Days and hours are in UTC, like
 * displayTimestamp, so every viewer reads the same buckets.
 */

const SCREENING_ROLES = ['screener', 'senior_screener'] as const;

const isVote = inArray(pictureScreenings.action, ['accept', 'reject']);

const reviewSeconds = sql`extract(epoch FROM ${pictureScreenings.createdAt} - ${pictureScreenings.claimedAt})`;

// Pulled and decided on, skips are counted on their own
const timedReview = sql`${pictureScreenings.claimedAt} IS NOT NULL AND ${pictureScreenings.action} != 'skip'`;

const median = (value: SQL, filter: SQL) =>
  sql<
    number | null
  >`percentile_cont(0.5) WITHIN GROUP (ORDER BY ${value}) FILTER (WHERE ${filter})`.mapWith(
    (v) => (v === null ? null : Number(v)),
  );

const countWhere = (filter: SQL) =>
  sql<number>`count(*) FILTER (WHERE ${filter})`.mapWith(Number);

const utcDay = (column: SQL | typeof pictureScreenings.createdAt) =>
  sql<string>`to_char(${column} AT TIME ZONE 'UTC', 'YYYY-MM-DD')`;

export async function selectQueueHealth() {
  const escalated = escalatedCondition();
  const customFields = customFieldsCondition();
  const [queue] = await db
    .select({
      regular: countWhere(sql`NOT ${escalated} AND NOT ${customFields}`),
      escalated: countWhere(escalated),
      customFields: countWhere(customFields),
      claimed: countWhere(sql`${pictures.screeningResponsible} IS NOT NULL`),
      oldestQueuedAt: sql<
        string | null
      >`min(COALESCE(${pictures.queuedAt}, ${pictures.createdAt}))`,
    })
    .from(pictures)
    .where(eq(pictures.status, 'queued'));

  // From entering the queue to the first final decision. Later final rows
  // revoke or overturn a decision, they would measure the appeal instead.
  // The FROM clause names the alias itself, see queuePositionSql
  const EARLIER_ALIAS = 'earlier';
  const earlier = alias(pictureScreenings, EARLIER_ALIAS);
  const waitSeconds = sql`extract(epoch FROM ${pictureScreenings.createdAt} - ${pictures.queuedAt})`;
  const [decisionTimes] = await db
    .select({
      week: median(
        waitSeconds,
        sql`${pictureScreenings.createdAt} >= now() - interval '7 days'`,
      ),
      month: median(waitSeconds, sql`TRUE`),
    })
    .from(pictureScreenings)
    .innerJoin(pictures, eq(pictureScreenings.pictureId, pictures.id))
    .where(
      and(
        eq(pictureScreenings.final, true),
        isVote,
        sql`${pictureScreenings.createdAt} >= now() - interval '30 days'`,
        sql`${pictures.queuedAt} <= ${pictureScreenings.createdAt}`,
        sql`NOT EXISTS (
          SELECT 1 FROM ${pictureScreenings} ${sql.raw(EARLIER_ALIAS)}
          WHERE ${earlier.pictureId} = ${pictureScreenings.pictureId}
          AND ${earlier.final}
          AND ${earlier.id} < ${pictureScreenings.id}
        )`,
      ),
    );

  return {
    ...queue,
    medianDecisionSeconds: {
      week: decisionTimes?.week ?? null,
      month: decisionTimes?.month ?? null,
    },
  };
}

export async function selectClaimedPictures() {
  return await db
    .select({
      pictureId: pictures.id,
      previewUuid: pictures.previewUuid,
      image: pictures.image,
      storageVersion: sql<1 | 2>`${pictures.storageVersion}`,
      previewHash: pictures.previewHash,
      status: pictures.status,
      claimedAt: pictures.claimedAt,
      queuedAt: pictures.queuedAt,
      screenerId: pictures.screeningResponsible,
      screenerUsername: users.username,
    })
    .from(pictures)
    .leftJoin(users, eq(pictures.screeningResponsible, users.id))
    .where(
      and(
        eq(pictures.status, 'queued'),
        isNotNull(pictures.screeningResponsible),
      ),
    )
    .orderBy(sql`${pictures.claimedAt} ASC NULLS FIRST`, asc(pictures.id));
}

export type ClaimedPictureRow = Awaited<
  ReturnType<typeof selectClaimedPictures>
>[number];

export async function selectDailyActions(since: Date) {
  const day = utcDay(pictureScreenings.createdAt);
  return await db
    .select({ day, action: pictureScreenings.action, count: count() })
    .from(pictureScreenings)
    .where(gte(pictureScreenings.createdAt, since.toISOString()))
    .groupBy(day, pictureScreenings.action)
    .orderBy(day);
}

// Weeks start on Monday
export async function selectWeeklyActiveScreeners(since: Date) {
  const week = utcDay(
    sql`date_trunc('week', ${pictureScreenings.createdAt} AT TIME ZONE 'UTC')`,
  );
  return await db
    .select({
      week,
      screeners:
        sql<number>`count(DISTINCT ${pictureScreenings.screenerId})`.mapWith(
          Number,
        ),
    })
    .from(pictureScreenings)
    .where(gte(pictureScreenings.createdAt, since.toISOString()))
    .groupBy(week)
    .orderBy(week);
}

// Monday is 1, like ISO weekdays
export async function selectHourlyActions(since: Date) {
  const weekday = sql<number>`extract(isodow FROM ${pictureScreenings.createdAt} AT TIME ZONE 'UTC')::int`;
  const hour = sql<number>`extract(hour FROM ${pictureScreenings.createdAt} AT TIME ZONE 'UTC')::int`;
  return await db
    .select({ weekday, hour, count: count() })
    .from(pictureScreenings)
    .where(gte(pictureScreenings.createdAt, since.toISOString()))
    .groupBy(weekday, hour);
}

/*
 * Each accept or reject vote with the vote it was paired with, if it took
 * part in a second opinion: the first two votes on a picture, the first of
 * them not final. A picture explicitly escalated before the second vote has
 * no pair, as that vote resolves the escalation.
 */
const pairedVotes = db.$with('paired_votes').as(
  db
    .select({
      id: sql<number>`ranked.id`.as('id'),
      pairedAction: sql<string | null>`CASE
        WHEN ranked.vote_number = 1 AND NOT ranked.final
          THEN ranked.next_action
        WHEN ranked.vote_number = 2 AND NOT ranked.previous_final
          THEN ranked.previous_action::text
      END`.as('paired_action'),
    })
    .from(
      sql`(
        SELECT
          ${pictureScreenings.id} AS id,
          ${pictureScreenings.pictureId} AS picture_id,
          ${pictureScreenings.final} AS final,
          row_number() OVER picture_votes AS vote_number,
          lead(${pictureScreenings.action}::text) OVER picture_votes AS next_action,
          lead(${pictureScreenings.id}) OVER picture_votes AS next_id,
          lag(${pictureScreenings.action}) OVER picture_votes AS previous_action,
          lag(${pictureScreenings.final}) OVER picture_votes AS previous_final
        FROM ${pictureScreenings}
        WHERE ${pictureScreenings.action} IN ('accept', 'reject')
        AND ${pictureScreenings.pictureId} IS NOT NULL
        WINDOW picture_votes AS (
          PARTITION BY ${pictureScreenings.pictureId}
          ORDER BY ${pictureScreenings.id}
        )
      ) AS ranked`,
    )
    .where(
      sql`ranked.vote_number <= 2 AND NOT EXISTS (
        SELECT 1 FROM ${pictureScreenings}
        WHERE ${pictureScreenings.pictureId} = ranked.picture_id
        AND ${pictureScreenings.action} = 'escalate'
        AND ${pictureScreenings.id} < CASE ranked.vote_number
          WHEN 1 THEN ranked.next_id
          ELSE ranked.id
        END
      )`,
    ),
);

// The decision standing on each picture, the latest final vote
const standingDecisions = db.$with('standing_decisions').as(
  db
    .selectDistinctOn([pictureScreenings.pictureId], {
      pictureId: sql<number>`${pictureScreenings.pictureId}`.as(
        'standing_picture_id',
      ),
      id: sql<number>`${pictureScreenings.id}`.as('standing_id'),
      action: sql<string>`${pictureScreenings.action}::text`.as(
        'standing_action',
      ),
    })
    .from(pictureScreenings)
    .where(and(eq(pictureScreenings.final, true), isVote))
    .orderBy(pictureScreenings.pictureId, desc(pictureScreenings.id)),
);

const overruled = sql`${standingDecisions.id} != ${pictureScreenings.id}`;

const screenerStatsFields = {
  accepts: countWhere(sql`${pictureScreenings.action} = 'accept'`),
  rejects: countWhere(sql`${pictureScreenings.action} = 'reject'`),
  escalates: countWhere(sql`${pictureScreenings.action} = 'escalate'`),
  skips: countWhere(sql`${pictureScreenings.action} = 'skip'`),
  edits: countWhere(sql`${pictureScreenings.action} = 'edit'`),
  pairedVotes: sql<number>`count(${pairedVotes.pairedAction})`.mapWith(Number),
  agreements: countWhere(
    sql`${pairedVotes.pairedAction} = ${pictureScreenings.action}::text`,
  ),
  // Votes another vote took the standing decision on
  decidedVotes: countWhere(overruled),
  overturnedVotes: countWhere(
    sql`${overruled} AND ${standingDecisions.action} != ${pictureScreenings.action}::text`,
  ),
  reasonsIgnored: countWhere(sql`${pictureScreenings.reasonsIgnored}`),
  timedReviews: countWhere(timedReview),
  quickReviews: countWhere(
    sql`${timedReview} AND ${reviewSeconds} < ${QUICK_REVIEW_SECONDS}`,
  ),
  medianReviewSeconds: median(reviewSeconds, timedReview),
  lastActiveAt: sql<string>`max(${pictureScreenings.createdAt})`,
};

const screenerStatsQuery = (since: Date, screenerId?: number) =>
  db
    .with(pairedVotes, standingDecisions)
    .select({
      screenerId: pictureScreenings.screenerId,
      ...screenerStatsFields,
    })
    .from(pictureScreenings)
    .leftJoin(pairedVotes, eq(pairedVotes.id, pictureScreenings.id))
    .leftJoin(
      standingDecisions,
      and(eq(standingDecisions.pictureId, pictureScreenings.pictureId), isVote),
    )
    .where(
      and(
        gte(pictureScreenings.createdAt, since.toISOString()),
        screenerId !== undefined
          ? eq(pictureScreenings.screenerId, screenerId)
          : undefined,
      ),
    );

export async function selectScreenerStats(since: Date, screenerId?: number) {
  return await screenerStatsQuery(since, screenerId).groupBy(
    pictureScreenings.screenerId,
  );
}

export type ScreenerStatsRow = Awaited<
  ReturnType<typeof selectScreenerStats>
>[number];

// Every screener together, for averages next to a single screener's
export async function selectTeamStats(since: Date) {
  const [row] = await db
    .with(pairedVotes, standingDecisions)
    .select({
      ...screenerStatsFields,
      screeners:
        sql<number>`count(DISTINCT ${pictureScreenings.screenerId})`.mapWith(
          Number,
        ),
    })
    .from(pictureScreenings)
    .leftJoin(pairedVotes, eq(pairedVotes.id, pictureScreenings.id))
    .leftJoin(
      standingDecisions,
      and(eq(standingDecisions.pictureId, pictureScreenings.pictureId), isVote),
    )
    .where(gte(pictureScreenings.createdAt, since.toISOString()));
  return row;
}

/*
 * Holders of a screening role and whoever screened in the period, with their
 * latest action ever, so screeners without any action in it are listed too.
 */
export async function selectScreeners(ids: number[]) {
  return await db
    .select({
      id: users.id,
      username: users.username,
      roles: sql<
        string[]
      >`array_agg(DISTINCT ${userRoles.role}::text) FILTER (WHERE ${userRoles.role} IS NOT NULL)`,
      lastActiveAt: sql<string | null>`(
        SELECT max(${pictureScreenings.createdAt}) FROM ${pictureScreenings}
        WHERE ${pictureScreenings.screenerId} = ${users.id}
      )`,
    })
    .from(users)
    .leftJoin(
      userRoles,
      and(
        eq(userRoles.userId, users.id),
        inArray(userRoles.role, [...SCREENING_ROLES]),
      ),
    )
    .where(
      ids.length > 0
        ? sql`${userRoles.id} IS NOT NULL OR ${inArray(users.id, ids)}`
        : isNotNull(userRoles.id),
    )
    .groupBy(users.id, users.username);
}

export type ScreenerRow = Awaited<ReturnType<typeof selectScreeners>>[number];

export async function selectScreenerByUsername(username: string) {
  const [row] = await db
    .select({ id: users.id, username: users.username })
    .from(users)
    .where(eq(users.username, username))
    .limit(1);
  return row ?? null;
}

/*
 * How many rejections cite each reason. A rejection may cite several, so the
 * counts add up to more than `rejections`. Custom reasons cite the 'custom'
 * marker id.
 */
export async function selectRejectionReasonCounts({
  since,
  until,
  screenerId,
}: {
  since: Date;
  until?: Date;
  screenerId?: number;
}) {
  const filters = and(
    eq(pictureScreenings.action, 'reject'),
    gte(pictureScreenings.createdAt, since.toISOString()),
    until ? lt(pictureScreenings.createdAt, until.toISOString()) : undefined,
    screenerId !== undefined
      ? eq(pictureScreenings.screenerId, screenerId)
      : undefined,
  );

  const citations = db.$with('citations').as(
    db
      .select({
        reason: sql<string>`unnest(${pictureScreenings.reasons})`.as('reason'),
      })
      .from(pictureScreenings)
      .where(filters),
  );

  const [reasons, [totals]] = await Promise.all([
    db
      .with(citations)
      .select({ reason: citations.reason, count: count() })
      .from(citations)
      .groupBy(citations.reason),
    db.select({ rejections: count() }).from(pictureScreenings).where(filters),
  ]);

  return { reasons, rejections: totals?.rejections ?? 0 };
}

export type RejectionReasonCounts = Awaited<
  ReturnType<typeof selectRejectionReasonCounts>
>;

// The screener's actions newest first, keyset paged like selectScreenerVotes
export async function selectScreenerScreenings(
  screenerId: number,
  { limit, cursor }: { limit: number; cursor?: number },
) {
  return await db
    .select({
      id: pictureScreenings.id,
      createdAt: pictureScreenings.createdAt,
      claimedAt: pictureScreenings.claimedAt,
      action: pictureScreenings.action,
      final: pictureScreenings.final,
      reasons: pictureScreenings.reasons,
      customReason: pictureScreenings.customReason,
      note: pictureScreenings.note,
      reasonsIgnored: pictureScreenings.reasonsIgnored,
      pictureId: pictures.id,
      previewUuid: pictures.previewUuid,
      image: pictures.image,
      storageVersion: sql<1 | 2>`${pictures.storageVersion}`,
      previewHash: pictures.previewHash,
      status: pictures.status,
    })
    .from(pictureScreenings)
    .leftJoin(pictures, eq(pictureScreenings.pictureId, pictures.id))
    .where(
      and(
        eq(pictureScreenings.screenerId, screenerId),
        cursor !== undefined ? lt(pictureScreenings.id, cursor) : undefined,
      ),
    )
    .orderBy(desc(pictureScreenings.id))
    .limit(limit);
}

export type ScreenerScreeningRow = Awaited<
  ReturnType<typeof selectScreenerScreenings>
>[number];

/*
 * Explicitly escalated, or two votes disagreed before a decision. Unlike
 * escalatedCondition this also reads decided pictures, whose final votes may
 * disagree with earlier ones without an escalation, e.g. a revoked acceptance.
 */
function wentToEscalation() {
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
        AND NOT ${pictureScreenings.final}
      )
      AND EXISTS (
        SELECT 1 FROM ${pictureScreenings}
        WHERE ${pictureScreenings.pictureId} = ${pictures.id}
        AND ${pictureScreenings.action} = 'reject'
        AND NOT ${pictureScreenings.final}
      )
    )
  )`;
}

// Escalated pictures the screener voted on, with the decision standing on them

export async function selectScreenerEscalations(
  screenerId: number,
  limit: number,
) {
  return await db
    .with(standingDecisions)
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
      standingAction: standingDecisions.action,
    })
    .from(pictureScreenings)
    .innerJoin(pictures, eq(pictureScreenings.pictureId, pictures.id))
    .leftJoin(
      standingDecisions,
      eq(standingDecisions.pictureId, pictureScreenings.pictureId),
    )
    .where(
      and(
        eq(pictureScreenings.screenerId, screenerId),
        inArray(pictureScreenings.action, ['accept', 'reject', 'escalate']),
        wentToEscalation(),
      ),
    )
    .orderBy(desc(pictureScreenings.id))
    .limit(limit);
}

export type ScreenerEscalationRow = Awaited<
  ReturnType<typeof selectScreenerEscalations>
>[number];
