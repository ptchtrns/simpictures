import { PATREON_TIER_ROLES, type UserRole } from '@simpictures/shared';
import type { Config } from '@/lib/config';

type PatreonTierIds = Required<
  Pick<
    Config,
    | 'PATREON_TIER_SPONSOR_ID'
    | 'PATREON_TIER_SUPER_SUPPORTER_ID'
    | 'PATREON_TIER_SUPPORTER_ID'
  >
>;

/*
 * Resolves a set of Patreon tier ids (as reported by the identity endpoint or
 * a webhook payload) to the single highest local tier role they entitle. A
 * member is only ever on one paid tier, but this takes the highest in case
 * Patreon ever reports more than one as currently entitled.
 */
export function resolvePatreonTierRole(
  tierIds: string[],
  config: PatreonTierIds,
): UserRole | null {
  const idToRole = new Map<string, UserRole>([
    [config.PATREON_TIER_SPONSOR_ID, 'patreon_sponsor'],
    [config.PATREON_TIER_SUPER_SUPPORTER_ID, 'patreon_super_supporter'],
    [config.PATREON_TIER_SUPPORTER_ID, 'patreon_supporter'],
  ]);

  const matched = tierIds
    .map((id) => idToRole.get(id))
    .filter((role): role is UserRole => role != null);

  for (const role of [...PATREON_TIER_ROLES].reverse()) {
    if (matched.includes(role)) return role;
  }
  return null;
}
