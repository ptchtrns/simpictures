import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faAngleRight } from '@fortawesome/free-solid-svg-icons';
import BlockElement from '@/components/common/BlockElement';
import { PictureEntryData } from './usePictureDetails';
import PictureDisplay from './PictureDisplay';
import { getPictureTitle } from '@simpictures/shared';
import { displayDate } from '@/lib/utils/displayDate';

const statusLabels: Partial<Record<string, string>> = {
  draft: 'Draft',
  processing: 'Processing',
  queued: 'Queued',
  escalated: 'Escalated',
  rejected: 'Rejected',
  accepted: 'Accepted',
};

const PictureCardRow = ({ data }: { data: PictureEntryData }) => {
  const pictureWithUsername = { ...data, username: data.userUsername };
  const title = getPictureTitle(pictureWithUsername);

  return (
    <Link href={`/upload/${data.previewUuid}`} className="block group">
      <BlockElement
        className="p-2 flex flex-row items-center gap-4"
        bgVariant="alternative"
      >
        <PictureDisplay
          size="small"
          image={data.image}
          alt={getPictureTitle(pictureWithUsername, { seo: true })}
          aspectRatio="16/9"
          isProcessing={data.screeningStatus === 'processing'}
          previewHash={data.image}
          storageVersion={data.storageVersion}
          className="flex-1"
        />
        <div className="flex-2 min-w-0">
          <h2 className="text-sm truncate">{title}</h2>
          {data.screeningStatus && (
            <span className="text-sp-gray-500 dark:text-sp-gray-400 text-sm">
              {statusLabels[data.screeningStatus] ?? data.screeningStatus},{' '}
              {displayDate(new Date(data.createdAt))}
            </span>
          )}
        </div>
        <FontAwesomeIcon
          aria-hidden="true"
          icon={faAngleRight}
          className="text-sp-gray-400 dark:text-sp-gray-500 group-hover:translate-x-0.5 transition-transform"
        />
      </BlockElement>
    </Link>
  );
};

export default PictureCardRow;
