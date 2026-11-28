import Link from 'next/link';
import { mutedText } from '@/components/feature/catalog/EntryBlocks';
import { pictureHref } from '@/components/feature/picture/pictureQueries';
import { displayTimestamp } from '@/lib/utils/displayTimestamp';
import {
  formatDuration,
  screenerActivityHref,
  type ActivityPeriod,
} from '@/lib/utils/screenerActivity';
import type { ClaimedPictureRow } from '@/db/queries/screenerActivity';
import ScreeningPictureRow from '../ScreeningPictureRow';

// Pulled pictures no decision has been taken on yet, longest held first
const ClaimedPictures = ({
  claimed,
  period,
  now,
}: {
  claimed: ClaimedPictureRow[];
  period: ActivityPeriod;
  now: number;
}) => {
  if (claimed.length === 0)
    return <p>No picture is being screened right now.</p>;

  return (
    <ul className="flex flex-col gap-2">
      {claimed.map((picture) => (
        <li key={picture.pictureId} className="list-none flex flex-col gap-1">
          <ScreeningPictureRow
            href={pictureHref({
              id: picture.pictureId,
              status: picture.status,
              previewUuid: picture.previewUuid,
            })}
            pictureId={picture.pictureId}
            image={picture.image}
            storageVersion={picture.storageVersion}
            previewHash={picture.previewHash}
            title={`Picture ID ${picture.pictureId}`}
          >
            <span>
              {picture.claimedAt
                ? `Held for ${formatDuration((now - Date.parse(picture.claimedAt)) / 1000)}, since ${displayTimestamp(new Date(picture.claimedAt))}`
                : 'Pulled before pull times were recorded'}
            </span>
          </ScreeningPictureRow>
          <span className={`ml-28 ${mutedText}`}>
            Pulled by{' '}
            {picture.screenerUsername ? (
              <Link
                href={screenerActivityHref(picture.screenerUsername, period)}
                className="link-underline"
              >
                {picture.screenerUsername}
              </Link>
            ) : (
              'a deleted account'
            )}
          </span>
        </li>
      ))}
    </ul>
  );
};

export default ClaimedPictures;
