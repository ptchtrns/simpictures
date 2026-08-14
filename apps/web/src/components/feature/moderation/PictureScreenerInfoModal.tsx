import type { PictureRow } from '@/db/queries/pictures';
import { Button } from '@/components/common/Button';
import BlockElement from '@/components/common/BlockElement';
import Modal from '@/components/common/Modal';
import { Dispatch, SetStateAction } from 'react';
import { faCheck } from '@fortawesome/free-solid-svg-icons';
import { displayDate } from '@/lib/utils/displayDate';
import { getRejectionReasonLabel } from '@simpictures/shared';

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
      {(data.highlightVotesFor > 0 ||
        data.highlightVotesAgainst > 0 ||
        data.highlightVoteMessages.length > 0) && (
        <div className="flex flex-col gap-2 mt-3">
          <h3 className="mb-2">Highlight vote</h3>
          <BlockElement bgVariant="alternative" className="p-3">
            <p className="text-sm text-sp-gray-500 dark:text-sp-gray-400">
              {data.highlightVotesFor} in favour · {data.highlightVotesAgainst}{' '}
              against
            </p>
            {data.highlightVoteMessages.length > 0 && (
              <ul className="flex flex-col gap-1 mt-2">
                {data.highlightVoteMessages.map((message, index) => (
                  <li key={index} className="whitespace-pre-wrap">
                    Screener {index + 1}: {message}
                  </li>
                ))}
              </ul>
            )}
          </BlockElement>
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
