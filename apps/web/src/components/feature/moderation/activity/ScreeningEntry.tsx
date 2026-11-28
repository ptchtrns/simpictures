import type { ReactNode } from 'react';
import { mutedText } from '@/components/feature/catalog/EntryBlocks';
import { pictureHref } from '@/components/feature/picture/pictureQueries';
import type { ScreenerScreeningRow } from '@/db/queries/screenerActivity';
import ScreeningPictureRow from '../ScreeningPictureRow';

type PictureFields = Pick<
  ScreenerScreeningRow,
  | 'pictureId'
  | 'previewUuid'
  | 'image'
  | 'storageVersion'
  | 'previewHash'
  | 'status'
>;

/* An action on a picture, the picture may since have been deleted. */
const ScreeningEntry = ({
  picture,
  title,
  children,
}: {
  picture: PictureFields;
  title: ReactNode;
  children?: ReactNode;
}) => {
  const { pictureId, previewUuid, image, status } = picture;
  if (pictureId === null || previewUuid === null || image === null)
    return (
      <div className="flex flex-col min-w-0 pl-28">
        <span>{title}</span>
        <span className={mutedText}>The picture has been deleted</span>
        {children}
      </div>
    );

  return (
    <ScreeningPictureRow
      href={pictureHref({ id: pictureId, status, previewUuid })}
      pictureId={pictureId}
      image={image}
      storageVersion={picture.storageVersion}
      previewHash={picture.previewHash}
      title={title}
    >
      {children}
    </ScreeningPictureRow>
  );
};

export default ScreeningEntry;
