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
import { pgComment } from '@/app/types/data/pgComment';
import { displayDate } from '@/lib/utils/displayDate';
import ReadMore from '@/components/common/ReadMore';
import useClickOutside from '@/lib/hooks/useClickOutside';
import SanitizeContent from '@/components/common/SanitizeContent';
import { AuthContext } from '../auth/AuthWrapper';
import { CommentContext } from './CommentProvider';
import { useCommentLikes } from './useCommentLikes';
import { generatePfpWithPreview } from '@/lib/utils/generatePfpWithPreview';
import CommentLikesModal from './CommentLikesModal';

export default function CommentDisplay({ comment }: { comment: pgComment }) {
  const { user } = useContext(AuthContext);

  const [dropDownMenu, setDropDownMenu] = useState<boolean>(false);
  const [commentObject, setCommentObject] = useState<pgComment>(comment);
  const [likesModal, setLikesModal] = useState<boolean>(false);

  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);
  useClickOutside(() => setDropDownMenu(false), [menuButtonRef, menuRef]);

  useEffect(() => {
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
    comment.like_count ? Number(comment.like_count) : 0,
    comment.is_liked,
    likesModal,
  );
  return (
    <article className="sm:px-2 py-2">
      <div className="flex flex-row">
        <div className="flex flex-row grow">
          <Link
            href={`/member/${commentObject.user_username}`}
            className="flex flex-row items-start group"
          >
            <div className="relative w-8 h-8 mt-0.5 border border-sp-gray-200 dark:border-sp-gray-600 rounded-full mr-2">
              <Image
                {...generatePfpWithPreview(
                  commentObject.user_pfp,
                  commentObject.user_pfp_preview_hash,
                  commentObject.user_pfp_storage_version,
                  'small',
                )}
                fill
                alt={`${commentObject.user_username}'s profile picture`}
                quality={100}
                className="rounded-full"
              />
            </div>
            <div className="flex flex-col">
              <span
                className={`font-bold block text-sm ${commentObject.user_status === 'banned' && 'text-sp-gray-500 dark:text-sp-gray-400'}`}
              >
                {commentObject.user_username}
              </span>
              <span className="text-sp-gray-500 dark:text-sp-gray-400 text-xs block">
                {displayDate(new Date(commentObject.created_at))}{' '}
                {commentObject.updated_at && '(edited)'}
              </span>
            </div>
          </Link>
        </div>
        <div className="flex items-start gap-1 relative">
          {!commentObject.is_deleted && (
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
                  {user && user.username === commentObject.user_username && (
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
                            updated_at: null,
                            is_deleted: true,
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
        {!commentObject.is_deleted ? (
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
}
