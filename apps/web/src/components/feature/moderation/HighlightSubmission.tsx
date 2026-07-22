'use client';

import { pgFullPicture } from '@/types/data/pgPicture';
import { ApiResponse } from '@/types/response';
import Link from 'next/link';
import { getPictureTitle } from '@simpictures/shared';
import BlockElement from '@/components/common/BlockElement';
import PictureDisplay from '@/components/feature/picture/PictureDisplay';
import { Button } from '@/components/common/Button';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faThumbsUp, faThumbsDown } from '@fortawesome/free-solid-svg-icons';
import { faDiscord } from '@fortawesome/free-brands-svg-icons';
import { useState } from 'react';
import { usePictureList } from '@/components/feature/picture/PictureListProvider';

const HighlightSubmission = ({
  data,
  totalModerators,
}: {
  data: pgFullPicture;
  totalModerators: number;
}) => {
  const { updateHighlightVote } = usePictureList();
  const [inProgress, setInProgress] = useState(false);

  const votesFor = data.highlightVotesFor;
  const votesAgainst = data.highlightVotesAgainst;
  const forPercent =
    totalModerators === 0 ? 0 : (votesFor / totalModerators) * 100;
  const againstPercent =
    totalModerators === 0 ? 0 : (votesAgainst / totalModerators) * 100;
  const votesAbsent = totalModerators - votesFor - votesAgainst;

  const pictureHref = data.isPublished
    ? `/picture/${data.id}`
    : `/picture/preview/${data.previewUuid}`;

  const handleVote = async (vote: 'for' | 'against') => {
    setInProgress(true);
    try {
      const res = await fetch(`/api/v1/pictures/${data.id}/highlight-vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vote }),
      });
      if (res.ok) {
        updateHighlightVote(data.id, vote);
      } else {
        const body = (await res.json()) as ApiResponse;
        console.error(body.message ?? 'Failed to cast vote.');
      }
    } catch (error) {
      console.error('Unexpected error:', error);
    }
    setInProgress(false);
  };

  return (
    <BlockElement className="flex flex-col sm:flex-row gap-4 p-4">
      <Link
        href={pictureHref}
        scroll={false}
        className="shrink-0 w-full sm:w-56"
      >
        <PictureDisplay
          image={data.image}
          alt={getPictureTitle(data)}
          aspectRatio={data.aspectRatio}
          previewHash={data.previewHash}
          storageVersion={data.storageVersion}
          size="small"
          draggable={false}
        />
      </Link>

      <div className="flex flex-col gap-2 min-w-0 grow">
        <Link
          href={pictureHref}
          scroll={false}
          className="font-bold truncate hover:underline"
        >
          {getPictureTitle(data)}
        </Link>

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
        <p className="text-sm text-sp-gray-500">
          {votesFor} in favour · {votesAgainst} against · {votesAbsent} absent
        </p>

        <div className="flex flex-wrap items-center gap-2">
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
              {data.currentModeratorHighlightVote === 'for' ? 'for' : 'against'}
            </span>
          ) : (
            <>
              <Button
                icon={faThumbsUp}
                variant="green"
                text="Vote for"
                disabled={inProgress}
                onClick={() => handleVote('for')}
              />
              <Button
                icon={faThumbsDown}
                variant="red"
                text="Vote against"
                disabled={inProgress}
                onClick={() => handleVote('against')}
              />
            </>
          )}
        </div>

        {data.highlightVoteMessages.length > 0 && (
          <ul className="flex flex-col gap-1 text-sm text-sp-gray-500">
            {data.highlightVoteMessages.map((message, index) => (
              <li key={index}>{message}</li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {data.discordQueueThreadUrl && (
            <Button
              icon={faDiscord}
              variant="discord"
              text="Discuss on Discord"
              href={data.discordQueueThreadUrl}
              isExternal
            />
          )}
        </div>
      </div>
    </BlockElement>
  );
};

export default HighlightSubmission;
