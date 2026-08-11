/**
 * There is no 'escalated' picture status — an escalated picture is still
 * 'queued'. This mirrors the server-side check in db/queries/pictures.ts:
 * escalated means a screener explicitly escalated it, or two screeners
 * disagreed (both an 'accept' and a 'reject' row exist in its history).
 */
export function isPictureEscalated(screenings: { action: string }[]): boolean {
  const actions = new Set(screenings.map((screening) => screening.action));
  return (
    actions.has('escalate') || (actions.has('accept') && actions.has('reject'))
  );
}
