'use client';

import {
  faHeart,
  faEllipsis,
  faReply,
  faPen,
  faTrashCan,
  faCopy,
  faFlag,
} from '@fortawesome/free-solid-svg-icons';
import { faHeart as regularFaHeart } from '@fortawesome/free-regular-svg-icons';
import Image from 'next/image';
import Link from 'next/link';
import {
  RoundedButton,
  RoundedButtonLink,
} from '@/components/common/RoundedButton';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuButtonOption,
} from '@/components/common/Dropdown';
import { useContext, useState } from 'react';
import type { CommentRow } from '@/db/queries/comments';
import { displayDate } from '@/lib/utils/displayDate';
import ReadMore from '@/components/common/ReadMore';
import SanitizeContent from '@/components/common/SanitizeContent';
import { AuthContext } from '../../layout/AuthWrapper';
import { CommentContext } from './CommentProvider';
import { useCommentLikes } from './useCommentLikes';
import { useCommentCache } from './useCommentCache';
import { generatePfpWithPreview } from '@/lib/utils/generatePfpWithPreview';
import CommentLikesModal from './CommentLikesModal';
import UserBadges from '@/components/feature/badges/UserBadges';
import ReportModal from '@/components/feature/report/ReportModal';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';

const CommentDisplay = ({ comment }: { comment: CommentRow }) => {
  const { user } = useContext(AuthContext);

  const [likesModal, setLikesModal] = useState<boolean>(false);
  const [reportModal, setReportModal] = useState<boolean>(false);
  const canReport =
    sessionUserIsActive(user) &&
    !comment.isDeleted &&
    user.id !== comment.userId;

  const commentFormContext = useContext(CommentContext);

  const { likedUsers, isLoading, error, toggleLike } = useCommentLikes(
    comment,
    likesModal,
  );
  const { deleteComment } = useCommentCache();
  // Comment state comes from the cache through `comment`, see useCommentCache.
  const { isLiked } = comment;
  const likeCount = Number(comment.likeCount ?? 0);
  return (
    <article className="sm:px-2 py-2">
      <div className="flex flex-row">
        <div className="flex flex-row grow">
          <Link
            href={`/member/${comment.userUsername}`}
            className="flex flex-row items-start group"
          >
            <div className="relative w-8 h-8 mt-0.5 border border-sp-gray-200 dark:border-sp-gray-600 rounded-full mr-2">
              <Image
                {...generatePfpWithPreview(
                  comment.userPfp,
                  comment.userPfpPreviewHash,
                  comment.userPfpStorageVersion,
                  'small',
                )}
                fill
                alt={`${comment.userUsername}'s profile picture`}
                quality={100}
                className="rounded-full"
              />
            </div>
            <div className="flex flex-col">
              <span
                className={`font-bold flex items-center gap-1.5 text-sm ${comment.userBanned && 'text-sp-gray-500 dark:text-sp-gray-400'}`}
              >
                {comment.userUsername}
                {!comment.userBanned && (
                  <UserBadges roles={comment.userRoles} />
                )}
              </span>
              <span className="text-sp-gray-500 dark:text-sp-gray-400 text-xs block">
                {displayDate(new Date(comment.createdAt))}{' '}
                {comment.updatedAt && '(edited)'}
              </span>
            </div>
          </Link>
        </div>
        <div className="flex items-start gap-1 relative">
          {!comment.isDeleted && (
            <>
              <div className="flex flex-col">
                {user ? (
                  <RoundedButton
                    icon={!isLiked ? regularFaHeart : faHeart}
                    size="sm"
                    onClick={toggleLike}
                    aria-label={isLiked ? 'Unlike comment' : 'Like comment'}
                    className={
                      isLiked ? 'text-sp-red-400!' : 'hover:text-sp-red-400!'
                    }
                  />
                ) : (
                  <RoundedButtonLink
                    size="sm"
                    icon={regularFaHeart}
                    href="/auth/"
                    aria-label="Like comment"
                    className=""
                  />
                )}
                <button
                  className="block text-xs text-center text-sp-gray-500 dark:text-sp-gray-400"
                  onClick={() => setLikesModal(true)}
                  disabled={likeCount === 0}
                  aria-label="View likes"
                >
                  {likeCount}
                </button>
              </div>
              {user && (
                <div className="flex flex-col">
                  <RoundedButton
                    icon={faReply}
                    size="sm"
                    aria-label="Reply"
                    onClick={() => {
                      commentFormContext.setReplyTo(comment);
                    }}
                  />
                </div>
              )}

              <div className="flex flex-col relative">
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <RoundedButton
                        icon={faEllipsis}
                        size="sm"
                        aria-label="More options"
                      />
                    }
                  />
                  <DropdownMenuContent>
                    {user && user.username === comment.userUsername && (
                      <>
                        <DropdownMenuButtonOption
                          icon={faPen}
                          onClick={() => {
                            commentFormContext.setEditId(comment.id);
                            commentFormContext.setEditText(comment.content);
                          }}
                          text="Edit"
                        />
                        <DropdownMenuButtonOption
                          icon={faTrashCan}
                          onClick={async () => {
                            const res = await fetch(
                              `/api/v1/comments/${comment.id}`,
                              { method: 'DELETE' },
                            );
                            if (res.ok) deleteComment(comment.id);
                          }}
                          text="Delete"
                        />
                      </>
                    )}
                    <DropdownMenuButtonOption
                      icon={faCopy}
                      text="Copy comment ID"
                      onClick={() => {
                        navigator.clipboard.writeText(comment.id.toString());
                      }}
                    />
                    {canReport && (
                      <DropdownMenuButtonOption
                        icon={faFlag}
                        text="Report"
                        onClick={() => setReportModal(true)}
                      />
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </>
          )}
        </div>
      </div>
      <div style={{ whiteSpace: 'pre-wrap' }} className="mt-1">
        {!comment.isDeleted ? (
          <ReadMore maxLines={2}>
            <SanitizeContent data={comment.content} className="text-md" />
          </ReadMore>
        ) : (
          <span className="italic text-sp-gray-500 dark:text-sp-gray-400 block mt-1">
            Comment deleted
          </span>
        )}
      </div>
      <CommentLikesModal
        isOpen={likesModal}
        setIsOpen={setLikesModal}
        isLoading={isLoading}
        error={error as Error | null}
        likedUsers={likedUsers}
      />
      {canReport && (
        <ReportModal
          isOpen={reportModal}
          onClose={() => setReportModal(false)}
          mode="report"
          targetType="comment"
          targetId={comment.id}
        />
      )}
    </article>
  );
};

export default CommentDisplay;
