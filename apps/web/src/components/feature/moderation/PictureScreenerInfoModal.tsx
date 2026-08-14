import type { PictureRow } from '@/db/queries/pictures';
import { Button } from '@/components/common/Button';
import BlockElement from '@/components/common/BlockElement';
import Modal from '@/components/common/Modal';
import { Dispatch, SetStateAction } from 'react';
import { faCheck } from '@fortawesome/free-solid-svg-icons';
import { faDiscord } from '@fortawesome/free-brands-svg-icons';
import { displayDate } from '@/lib/utils/displayDate';
import { getRejectionReasonLabel } from '@simpictures/shared';
import HighlightSubmission from './HighlightSubmission';

const PictureScreenerInfoModal = ({
  isOpen,
  setIsOpen,
  data,
}: {
  isOpen: boolean;
  setIsOpen: Dispatch<SetStateAction<boolean>>;
  data: PictureRow;
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      label="Screener info"
    >
      <h2>Info for screeners</h2>
      {/* The queue thread is where this picture was discussed, and it is not
          reachable from the preview page otherwise. Staff-only, like the rest
          of this modal — the thread lives in a staff channel. */}
      {data.discordQueueThreadUrl && (
        <Button
          icon={faDiscord}
          variant="discord"
          text="View discussion"
          href={data.discordQueueThreadUrl}
          isExternal
          className="mt-3"
        />
      )}
      {data.highlightStatus && (
        <div className="flex flex-col gap-2 mt-3">
          <h3 className="mb-2">Highlight vote</h3>
          {/* Same votes, notes and actions as the highlights list — the modal
              shows the picture already, so its thumbnail is left out. */}
          <HighlightSubmission data={data} showPicture={false} />
        </div>
      )}
      {data.screenings.length > 0 && (
        <div className="flex flex-col gap-2 mt-3">
          <h3 className="mb-2">Screening history</h3>
          {data.screenings.map((screening) => (
            <BlockElement
              key={screening.id}
              bgVariant="alternative"
              className="p-3"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-medium">
                  {screening.action}
                  {screening.screenerUsername &&
                    ` by ${screening.screenerUsername}`}
                </span>
                <span className="text-sm text-sp-gray-500 dark:text-sp-gray-400 shrink-0">
                  {displayDate(new Date(screening.createdAt), true)}
                </span>
              </div>
              {screening.reasons && screening.reasons.length > 0 && (
                <p className="mt-1 text-sm">
                  Reasons:{' '}
                  {screening.reasons.map(getRejectionReasonLabel).join(', ')}
                </p>
              )}
              {screening.customReason && (
                <p className="mt-1 text-sm whitespace-pre-wrap">
                  Custom reason: {screening.customReason}
                </p>
              )}
              {screening.note && (
                <p className="mt-1 whitespace-pre-wrap">{screening.note}</p>
              )}
            </BlockElement>
          ))}
        </div>
      )}
      <Button
        text="Ok"
        icon={faCheck}
        onClick={() => setIsOpen(false)}
        variant="blue"
        className="mt-4"
      />
    </Modal>
  );
};

export default PictureScreenerInfoModal;
