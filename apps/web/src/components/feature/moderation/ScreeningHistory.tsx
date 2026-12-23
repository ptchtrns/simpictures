import type { PictureRow } from '@/db/queries/pictures';
import BlockElement from '@/components/common/BlockElement';
import { displayTimestamp } from '@/lib/utils/displayTimestamp';
import { getRejectionReasonLabel } from '@simpictures/shared';
import { decisionTint } from './decisionTint';

type Screening = PictureRow['screenings'][number];

// Accepts green, rejects red, other actions yellow.
const actionTint = (action: Screening['action']) =>
  action === 'accept'
    ? decisionTint.positive
    : action === 'reject'
      ? decisionTint.negative
      : decisionTint.neutral;

/* Screenings of a picture in the given order, tinted by action. */
const ScreeningHistory = ({ screenings }: { screenings: Screening[] }) =>
  screenings.map((screening) => (
    <BlockElement
      key={screening.id}
      bgVariant="alternative"
      className={`p-3 ${actionTint(screening.action)}`}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-medium">
          {screening.action}
          {screening.screenerUsername && ` by ${screening.screenerUsername}`}
        </span>
        <span className="text-sm text-sp-gray-500 dark:text-sp-gray-400 shrink-0">
          {displayTimestamp(new Date(screening.createdAt))}
        </span>
      </div>
      {screening.reasons && screening.reasons.length > 0 && (
        <p className="mt-1">
          Reasons: {screening.reasons.map(getRejectionReasonLabel).join(', ')}
        </p>
      )}
      {screening.customReason && (
        <p className="mt-1 whitespace-pre-wrap">
          Custom reason: {screening.customReason}
        </p>
      )}
      {screening.note && (
        <p className="mt-1 whitespace-pre-wrap">{screening.note}</p>
      )}
    </BlockElement>
  ));

export default ScreeningHistory;
