'use client';

import {
  faHeart,
  faEllipsis,
  faReply,
  faPen,
  faTrashCan,
  faCopy,
} from '@fortawesome/free-solid-svg-icons';
import { faHeart as regularFaHeart } from '@fortawesome/free-regular-svg-icons';
import Image from 'next/image';
import Link from 'next/link';
import {
  RoundedButton,
  RoundedButtonLink,
} from '@/components/common/RoundedButton';
import {
  StyledDropwdownMenu,
  StyledDropdownMenuButtonOption,
} from '@/components/common/Dropdown';
import { useContext, useEffect, useRef, useState } from 'react';
import type { CommentRow } from '@/db/queries/comments';
import { displayDate } from '@/lib/utils/displayDate';
import ReadMore from '@/components/common/ReadMore';
import useClickOutside from '@/lib/hooks/useClickOutside';
import SanitizeContent from '@/components/common/SanitizeContent';
import { AuthContext } from '../../layout/AuthWrapper';
import { CommentContext } from './CommentProvider';
import { useCommentLikes } from './useCommentLikes';
import { generatePfpWithPreview } from '@/lib/utils/generatePfpWithPreview';
import CommentLikesModal from './CommentLikesModal';
import UserBadges from '@/components/feature/badges/UserBadges';

const CommentDisplay = ({ comment }: { comment: CommentRow }) => {
  const { user } = useContext(AuthContext);

  const [dropDownMenu, setDropDownMenu] = useState<boolean>(false);
  const [commentObject, setCommentObject] = useState<CommentRow>(comment);
  const [likesModal, setLikesModal] = useState<boolean>(false);

  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);
  useClickOutside(() => setDropDownMenu(false), [menuButtonRef, menuRef]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCommentObject(comment);
  }, [comment]);

  const commentFormContext = useContext(CommentContext);

  const {
    likesNumber,
    isLiked,
    handleLikeClick,
    likedUsers,
    isLoading,
    error,
  } = useCommentLikes(
    comment,
    comment.likeCount ? Number(comment.likeCount) : 0,
    comment.isLiked,
    likesModal,
  );
  return (
    <article className="sm:px-2 py-2">
      <div className="flex flex-row">
        <div className="flex flex-row grow">
          <Link
            href={`/member/${commentObject.userUsername}`}
            className="flex flex-row items-start group"
          >
            <div className="relative w-8 h-8 mt-0.5 border border-sp-gray-200 dark:border-sp-gray-600 rounded-full mr-2">
              <Image
                {...generatePfpWithPreview(
                  commentObject.userPfp,
                  commentObject.userPfpPreviewHash,
                  commentObject.userPfpStorageVersion,
                  'small',
                )}
                fill
                alt={`${commentObject.userUsername}'s profile picture`}
                quality={100}
                className="rounded-full"
              />
            </div>
            <div className="flex flex-col">
              <span
                className={`font-bold flex items-center gap-1.5 text-sm ${commentObject.userBanned && 'text-sp-gray-500 dark:text-sp-gray-400'}`}
              >
                {commentObject.userUsername}
                {!commentObject.userBanned && (
                  <UserBadges
                    roles={commentObject.userRoles}
                    hiddenRoles={commentObject.userHiddenBadgeRoles ?? []}
                  />
                )}
              </span>
              <span className="text-sp-gray-500 dark:text-sp-gray-400 text-xs block">
                {displayDate(new Date(commentObject.createdAt))}{' '}
                {commentObject.updatedAt && '(edited)'}
              </span>
            </div>
          </Link>
        </div>
        <div className="flex items-start gap-1 relative">
          {!commentObject.isDeleted && (
            <>
              <div className="flex flex-col">
                {user ? (
                  <RoundedButton
                    icon={!isLiked ? regularFaHeart : faHeart}
                    size="sm"
                    onClick={handleLikeClick}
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
                  disabled={likesNumber === 0}
                  aria-label="View likes"
                >
                  {likesNumber}
                </button>
              </div>
              {user && (
                <div className="flex flex-col">
                  <RoundedButton
                    icon={faReply}
                    size="sm"
                    aria-label="Reply"
                    onClick={() => {
                      commentFormContext.setReplyTo(commentObject);
                    }}
                  />
                </div>
              )}

              <div className="flex flex-col relative">
                <RoundedButton
                  icon={faEllipsis}
                  size="sm"
                  aria-label="More options"
                  aria-haspopup="menu"
                  aria-expanded={dropDownMenu}
                  aria-controls="comment-menu"
                  onClick={() => setDropDownMenu(!dropDownMenu)}
                  ref={menuButtonRef}
                />
                <StyledDropwdownMenu
                  showMenu={dropDownMenu}
                  setShowMenu={setDropDownMenu}
                  ref={menuRef}
                  id="comment-menu"
                  triggerRef={menuButtonRef}
                >
                  {user && user.username === commentObject.userUsername && (
                    <>
                      <StyledDropdownMenuButtonOption
                        showMenu={dropDownMenu}
                        setShowMenu={setDropDownMenu}
                        icon={faPen}
                        onClick={() => {
                          commentFormContext.setEditId(commentObject.id);
                          commentFormContext.setEditText(commentObject.content);
                        }}
                        text="Edit"
                      />
                      <StyledDropdownMenuButtonOption
                        showMenu={dropDownMenu}
                        setShowMenu={setDropDownMenu}
                        icon={faTrashCan}
                        onClick={async () => {
                          fetch(`/api/v1/comments/${commentObject.id}`, {
                            method: 'DELETE',
                          });
                          setCommentObject((prev) => ({
                            ...prev,
                            updatedAt: null,
                            isDeleted: true,
                            content: '',
                          }));
                        }}
                        text="Delete"
                      />
                    </>
                  )}
                  <StyledDropdownMenuButtonOption
                    showMenu={dropDownMenu}
                    setShowMenu={setDropDownMenu}
                    icon={faCopy}
                    text="Copy comment ID"
                    onClick={() => {
                      navigator.clipboard.writeText(
                        commentObject.id.toString(),
                      );
                    }}
                  />
                </StyledDropwdownMenu>
              </div>
            </>
          )}
        </div>
      </div>
      <div style={{ whiteSpace: 'pre-wrap' }} className="mt-1">
        {!commentObject.isDeleted ? (
          <ReadMore maxLines={2}>
            <SanitizeContent data={commentObject.content} className="text-md" />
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
    </article>
  );
};

export default CommentDisplay;
