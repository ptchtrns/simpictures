import { getPictureTitle } from '@simpictures/shared';
import { displayTimestamp } from '@/lib/utils/displayTimestamp';
import { pictureHref, type PictureEntryData } from '../picture/pictureQueries';
import ScreeningPictureRow from './ScreeningPictureRow';

const queueStage = (data: PictureEntryData) => {
  if (data.status === 'processing') return 'Processing';
  if (data.isEscalated) return 'Escalated';
  if (data.hasActiveScreening) return 'Awaiting second opinion';
  return 'First screening';
};

// The author stays out, escalated pictures are screened without it
const QueuedPictureRow = ({ data }: { data: PictureEntryData }) => {
  const stage = queueStage(data);

  return (
    <ScreeningPictureRow
      href={pictureHref(data)}
      pictureId={data.id}
      image={data.image}
      storageVersion={data.storageVersion}
      previewHash={data.previewHash}
      title={getPictureTitle(data)}
    >
      <span>
        {data.queuePosition != null
          ? `${stage}, number ${data.queuePosition} in the queue`
          : stage}
      </span>
      <span className="text-sp-gray-500 dark:text-sp-gray-400">
        {displayTimestamp(new Date(data.createdAt))}
      </span>
    </ScreeningPictureRow>
  );
};

export default QueuedPictureRow;
