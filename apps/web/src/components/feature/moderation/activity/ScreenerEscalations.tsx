import { mutedText } from '@/components/feature/catalog/EntryBlocks';
import { displayTimestamp } from '@/lib/utils/displayTimestamp';
import {
  SCREENER_ACTION_LABELS,
  type ScreenerAction,
} from '@/lib/utils/screenerActivity';
import type { ScreenerEscalationRow } from '@/db/queries/screenerActivity';
import ScreeningEntry from './ScreeningEntry';

const DECISION_LABELS: Record<string, string> = {
  accept: 'Accepted',
  reject: 'Rejected',
};

const title = (row: ScreenerEscalationRow) =>
  row.action === 'escalate'
    ? 'Escalated'
    : row.final
      ? `Resolved with ${SCREENER_ACTION_LABELS[row.action as ScreenerAction].toLowerCase()}`
      : `Voted ${SCREENER_ACTION_LABELS[row.action as ScreenerAction].toLowerCase()}`;

function outcome(row: ScreenerEscalationRow) {
  if (row.final) return null;
  if (!row.standingAction)
    return row.status === 'queued'
      ? 'Waiting for a senior screener'
      : 'Left the queue undecided';
  const decision = DECISION_LABELS[row.standingAction] ?? row.standingAction;
  return row.action !== 'escalate' && row.standingAction !== row.action
    ? `${decision}, against this vote`
    : decision;
}

// Escalations the screener took part in, latest first
const ScreenerEscalations = ({ rows }: { rows: ScreenerEscalationRow[] }) => {
  if (rows.length === 0) return <p>No escalated picture in their history.</p>;

  return (
    <ul className="flex flex-col gap-2">
      {rows.map((row) => (
        <li key={row.id} className="list-none">
          <ScreeningEntry picture={row} title={title(row)}>
            {outcome(row) && <span>{outcome(row)}</span>}
            <span className={mutedText}>
              {displayTimestamp(new Date(row.createdAt))}
            </span>
          </ScreeningEntry>
        </li>
      ))}
    </ul>
  );
};

export default ScreenerEscalations;
