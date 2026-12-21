'use client';

import type { PictureRow } from '@/db/queries/pictures';
import PictureLink from '@/components/feature/picture/PictureLink';
import { getPictureTitle } from '@simpictures/shared';
import BlockElement from '@/components/common/BlockElement';
import PictureDisplay from '@/components/feature/picture/PictureDisplay';
import { Button } from '@/components/common/Button';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faThumbsUp,
  faThumbsDown,
  faCheck,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { faDiscord } from '@fortawesome/free-brands-svg-icons';
import { useContext, useState } from 'react';
import { usePictureCache } from '@/components/feature/picture/usePictureCache';
import PictureSubmitHighlightModal from '@/components/feature/moderation/PictureSubmitHighlightModal';
import PictureHighlightDecisionModal from './PictureHighlightDecisionModal';
import { AuthContext } from '@/components/layout/AuthWrapper';
import { cn } from '@/lib/utils/cn';
import { sessionUserIsAdmin } from '@/lib/utils/authPredicates';

const HighlightSubmission = ({
  data,
  showPicture = true,
}: {
  data: PictureRow;
  /** Off where the surrounding view already shows the picture. */
  showPicture?: boolean;
}) => {
  const { user } = useContext(AuthContext);
  const { updateHighlightVote, updateHighlightDecision, invalidatePictures } =
    usePictureCache();
  const [voteModalOpen, setVoteModalOpen] = useState(false);
  const [voteDirection, setVoteDirection] = useState<'for' | 'against'>('for');
  const [decisionModalOpen, setDecisionModalOpen] = useState(false);
  const [decision, setDecision] = useState<'highlighted' | 'declined'>(
    'highlighted',
  );

  const votesFor = data.highlightVotesFor;
  const votesAgainst = data.highlightVotesAgainst;
  const totalStaff = data.totalStaff;
  const forPercent = totalStaff === 0 ? 0 : (votesFor / totalStaff) * 100;
  const againstPercent =
    totalStaff === 0 ? 0 : (votesAgainst / totalStaff) * 100;
  const votesAbsent = totalStaff - votesFor - votesAgainst;
  // Turnout, not the votes in favour, see decideHighlight
  const thresholdMet = forPercent + againstPercent > 50;
  const isAuthor = user?.id === data.userId;

  const pictureHref =
    data.status === 'accepted'
      ? `/picture/${data.id}`
      : `/picture/preview/${data.previewUuid}`;

  const openVoteModal = (vote: 'for' | 'against') => {
    setVoteDirection(vote);
    setVoteModalOpen(true);
  };

  const openDecisionModal = (nextDecision: 'highlighted' | 'declined') => {
    setDecision(nextDecision);
    setDecisionModalOpen(true);
  };

  return (
    <>
      <PictureSubmitHighlightModal
        isOpen={voteModalOpen}
        setIsOpen={setVoteModalOpen}
        data={data}
        vote={voteDirection}
        onSuccess={() => updateHighlightVote(data.id, voteDirection)}
      />
      <PictureHighlightDecisionModal
        isOpen={decisionModalOpen}
        setIsOpen={setDecisionModalOpen}
        data={data}
        decision={decision}
        onSuccess={() => {
          updateHighlightDecision(data.id, decision);
          invalidatePictures();
        }}
      />
      <BlockElement
        className={cn('flex flex-col sm:flex-row gap-4 p-4', {
          'border border-sp-green-300! bg-linear-to-br from-sp-green-400/20 via-transparent to-transparent':
            data.highlightStatus === 'highlighted',
          'border border-sp-red-300! bg-linear-to-br from-sp-red-400/20 via-transparent to-transparent':
            data.highlightStatus === 'declined',
        })}
      >
        {showPicture && (
          <PictureLink href={pictureHref} className="shrink-0 w-full sm:w-56">
            <PictureDisplay
              image={data.image}
              alt={getPictureTitle(data)}
              aspectRatio={data.aspectRatio}
              previewHash={data.previewHash}
              storageVersion={data.storageVersion}
              size="small"
              draggable={false}
            />
          </PictureLink>
        )}

        <div className="flex flex-col gap-2 min-w-0 grow">
          {showPicture && (
            <PictureLink
              href={pictureHref}
              // Padding keeps the wavy underline inside the truncated box
              className="font-bold truncate hover:link-underline pb-1 -mb-1"
            >
              {getPictureTitle(data)}
            </PictureLink>
          )}

          <div className="flex h-2 rounded-full overflow-hidden bg-sp-gray-300 dark:bg-sp-gray-600">
            <div
              className="bg-sp-green-400"
              style={{ width: `${forPercent}%` }}
            />
            <div
              className="bg-sp-red-400"
              style={{ width: `${againstPercent}%` }}
            />
          </div>
          <p>
            {votesFor} in favour, {votesAgainst} against, {votesAbsent} absent
          </p>

          <div className="flex flex-wrap items-center gap-2">
            {data.discordHighlightThreadUrl && (
              <Button
                icon={faDiscord}
                variant="discord"
                text={
                  data.highlightStatus != 'highlighted'
                    ? 'View discussion'
                    : 'Discuss'
                }
                href={data.discordHighlightThreadUrl}
                isExternal
              />
            )}
            {data.currentModeratorHighlightVote ? (
              <span
                className={
                  data.currentModeratorHighlightVote === 'for'
                    ? 'text-sp-green-400'
                    : 'text-sp-red-400'
                }
              >
                <FontAwesomeIcon
                  icon={
                    data.currentModeratorHighlightVote === 'for'
                      ? faThumbsUp
                      : faThumbsDown
                  }
                  className="mr-2"
                />
                You voted{' '}
                {data.currentModeratorHighlightVote === 'for'
                  ? 'for'
                  : 'against'}
              </span>
            ) : isAuthor ? (
              <span>You cannot vote on your own picture.</span>
            ) : (
              data.highlightStatus != 'highlighted' &&
              data.highlightStatus != 'declined' && (
                <>
                  <Button
                    icon={faThumbsUp}
                    variant="green"
                    text="Vote for"
                    onClick={() => openVoteModal('for')}
                  />
                  <Button
                    icon={faThumbsDown}
                    variant="red"
                    text="Vote against"
                    onClick={() => openVoteModal('against')}
                  />
                </>
              )
            )}
          </div>

          {data.highlightVoteMessages.length > 0 && (
            <>
              <p>Voters&apos; notes:</p>
              <ul className="flex flex-col gap-1">
                {data.highlightVoteMessages.map((message, index) => (
                  <li key={index}>
                    Voter {index + 1}: {message}
                  </li>
                ))}
              </ul>
            </>
          )}

          {sessionUserIsAdmin(user) &&
            data.currentModeratorHighlightVote &&
            data.highlightStatus != 'highlighted' &&
            data.highlightStatus != 'declined' && (
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    icon={faCheck}
                    variant="green"
                    text="Highlight"
                    disabled={!thresholdMet}
                    onClick={() => openDecisionModal('highlighted')}
                  />
                  <Button
                    icon={faXmark}
                    variant="red"
                    text="Decline"
                    onClick={() => openDecisionModal('declined')}
                  />
                </div>
                {!thresholdMet && (
                  <p>
                    More than 50% of staff must vote, for or against, before
                    this can be highlighted.
                  </p>
                )}
              </div>
            )}
        </div>
      </BlockElement>
    </>
  );
};

export default HighlightSubmission;
