import type { PictureRow } from '@/db/queries/pictures';
import { Button } from '@/components/common/Button';
import Modal from '@/components/common/Modal';
import WarningBlock from '@/components/common/WarningBlock';
import { ThemedLink } from '@/components/common/ThemedLink';
import { Dispatch, SetStateAction } from 'react';
import { faCheck } from '@fortawesome/free-solid-svg-icons';
import { faDiscord } from '@fortawesome/free-brands-svg-icons';
import HighlightSubmission from './HighlightSubmission';
import ScreeningHistory from './ScreeningHistory';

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
      {/* A queued picture with a responsible screener is claimed by them,
          after a decision the column keeps whoever made it instead. */}
      {data.status === 'queued' && data.moderatorUsername && (
        <WarningBlock variation="info" className="mt-3">
          <p>
            Currently being screened by{' '}
            <ThemedLink href={`/member/${data.moderatorUsername}`}>
              {data.moderatorUsername}
            </ThemedLink>
            .
          </p>
        </WarningBlock>
      )}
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
          <ScreeningHistory screenings={data.screenings} />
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
