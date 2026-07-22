import { pgFullPicture } from '@/types/data/pgPicture';
import { Button } from '@/components/common/Button';
import Modal from '@/components/common/Modal';
import { Dispatch, SetStateAction } from 'react';
import { ThemedLink } from '@/components/common/ThemedLink';
import { faCheck } from '@fortawesome/free-solid-svg-icons';
import { displayDate } from '@/lib/utils/displayDate';

const PictureScreenerInfoModal = ({
  isOpen,
  setIsOpen,
  data,
}: {
  isOpen: boolean;
  setIsOpen: Dispatch<SetStateAction<boolean>>;
  data: pgFullPicture;
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      label="Screener info"
    >
      <h2>Info for screeners</h2>
      {data.screenings.length > 0 && (
        <div className="flex flex-col gap-2 mt-3">
          <h3 className="mb-2">Screening history</h3>
          {data.screenings.map((screening) => (
            <div
              key={screening.id}
              className="border-b border-sp-gray-200 dark:border-sp-gray-600 pb-2 text-sm"
            >
              <p>
                {screening.action}
                {' — '}
                {displayDate(new Date(screening.createdAt))}
              </p>
              {screening.note && (
                <p className="whitespace-pre-wrap">{screening.note}</p>
              )}
            </div>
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
