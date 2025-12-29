"use client";

import {
  faHeart,
  faEllipsis,
  faReply,
  faPen,
  faTrashCan,
  faCopy,
} from "@fortawesome/free-solid-svg-icons";
import { faHeart as regularFaHeart } from "@fortawesome/free-regular-svg-icons";
import Image from "next/image";
import Link from "next/link";
import {
  RoundedButton,
  RoundedButtonLink,
} from "@/components/common/RoundedButton";
import {
  StyledDropwdownMenu,
  StyledDropdownMenuButtonOption,
} from "@/components/common/Dropdown";
import { useContext, useEffect, useRef, useState } from "react";
import { CommentFormContext } from "./ListComments";
import deleteComment from "@/app/actions/picture/comments/deleteComment";
import { pgComment } from "@/app/types/data/pgComment";
import { pfpWithPreview } from "@/lib/utils/profileImages";
import { displayDate } from "@/lib/utils/displayDate";
import { debounce } from "@/lib/utils/debounce";
import ReadMore from "@/components/common/ReadMore";
import useClickOutside from "@/hooks/useClickOutside";
import SanitizeContent from "@/components/common/SanitizeContent";
import { AuthContext } from "../auth/AuthWrapper";
import axios from "axios";

export default function CommentDisplay({ comment }: { comment: pgComment }) {
  const { user } = useContext(AuthContext);

  const [dropDownMenu, setDropDownMenu] = useState<boolean>(false);
  const [commentObject, setCommentObject] = useState<pgComment>(comment);
  const [likesNumber, setLikesNumber] = useState<number>(0);
  const [isLiked, setIsLiked] = useState<boolean>(false);

  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);
  useClickOutside(() => setDropDownMenu(false), [menuButtonRef, menuRef]);

  useEffect(() => {
    const fetch = async () => {
      setCommentObject(comment);
      setLikesNumber(comment.like_count ? comment.like_count : 0);
      setIsLiked(comment.is_liked);
    };

    fetch();
  }, [comment]);

  const commentFormContext = useContext(CommentFormContext);

  const handleLikeClick = useRef<() => void>(null);

  useEffect(() => {
    if (!comment) return;
    handleLikeClick.current = debounce(
      async () => {
        // Set assumed like info
        let assumedIsLikeAdded = isLiked;
        let assumedLikeCount = likesNumber;
        setIsLiked((prevIsLiked) => {
          assumedIsLikeAdded = !prevIsLiked;
          setLikesNumber((prevLikesNumber) => {
            assumedLikeCount = assumedIsLikeAdded
              ? Number(prevLikesNumber) + 1
              : Number(prevLikesNumber) - 1;
            return assumedLikeCount;
          });
          return assumedIsLikeAdded;
        });
        // Make request
        const result = await axios.post<{ action: "removed" | "added" }>(
          `/api/v1/comment/${commentObject.id}/like`,
        );
        if (result.status !== 200) {
          if (result.data.action === "added" && !assumedIsLikeAdded) {
            setIsLiked(true);
            setLikesNumber((likesNumber) => Number(likesNumber) + 1);
          } else if (result.data.action === "removed" && assumedIsLikeAdded) {
            setIsLiked(false);
            setLikesNumber((likesNumber) => Number(likesNumber) - 1);
          }
        }
        if (result.data.action === "added" && !assumedIsLikeAdded) {
          setIsLiked(true);
          setLikesNumber((likesNumber) => Number(likesNumber) + 2);
        } else if (result.data.action === "removed" && assumedIsLikeAdded) {
          setIsLiked(false);
          setLikesNumber((likesNumber) => Number(likesNumber) - 2);
        }
      },
      500,
      true,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comment]);
  return (
    <div className="px-2 sm:px-2 py-2">
      <div className="flex flex-row">
        <div className="flex flex-row grow">
          <Link
            href={`/member/${commentObject.user_username}`}
            className="flex flex-row items-start group"
          >
            <div className="relative w-8 h-8 mt-0.5 border border-sp-gray-200 dark:border-sp-gray-600 rounded-full mr-2">
              <Image
                {...pfpWithPreview(
                  commentObject.user_pfp,
                  commentObject.user_pfp_preview_hash,
                )}
                fill
                alt="profile picture"
                quality={100}
                className="rounded-full"
              />
            </div>
            <div className="flex flex-col">
              <span
                className={`font-bold block text-sm ${commentObject.user_status === "banned" && "text-sp-gray-500 dark:text-sp-gray-400"}`}
              >
                {commentObject.user_username}
              </span>
              <span className="text-sp-gray-500 dark:text-sp-gray-400 text-xs block">
                {displayDate(new Date(commentObject.created_at))}{" "}
                {commentObject.updated_at && "(edited)"}
              </span>
            </div>
          </Link>
        </div>
        <div className="flex items-start relative">
          {!commentObject.is_deleted && (
            <>
              <div className="ml-1 flex flex-col">
                {user ? (
                  <RoundedButton
                    icon={!isLiked ? regularFaHeart : faHeart}
                    size="sm"
                    onClick={() => handleLikeClick.current?.()}
                    className={
                      isLiked ? "text-sp-red-400!" : "hover:text-sp-red-400!"
                    }
                  />
                ) : (
                  <RoundedButtonLink
                    size="sm"
                    icon={regularFaHeart}
                    href="/auth/"
                    className=""
                  />
                )}
                <span className="block text-xs text-center text-sp-gray-500 dark:text-sp-gray-400">
                  {likesNumber}
                </span>
              </div>
              {user && (
                <div className="ml-1 flex flex-col">
                  <RoundedButton
                    icon={faReply}
                    size="sm"
                    onClick={() => {
                      commentFormContext.setReplyTo(commentObject);
                    }}
                  />
                </div>
              )}

              <div className="ml-1 flex flex-col relative">
                <RoundedButton
                  icon={faEllipsis}
                  size="sm"
                  onClick={() => setDropDownMenu(!dropDownMenu)}
                  ref={menuButtonRef}
                />
                <StyledDropwdownMenu
                  showMenu={dropDownMenu}
                  setShowMenu={setDropDownMenu}
                  ref={menuRef}
                >
                  {user && user.username === commentObject.user_username && (
                    <>
                      <StyledDropdownMenuButtonOption
                        showMenu={dropDownMenu}
                        setShowMenu={setDropDownMenu}
                        icon={faPen}
                        onClick={() => {
                          commentFormContext.setEditId(
                            commentObject.id,
                          );
                          commentFormContext.setEditText(commentObject.content);
                        }}
                        text="Edit"
                      />
                      <StyledDropdownMenuButtonOption
                        showMenu={dropDownMenu}
                        setShowMenu={setDropDownMenu}
                        icon={faTrashCan}
                        onClick={async () => {
                          deleteComment(commentObject.id);
                          commentObject.updated_at = null;
                          commentObject.is_deleted = true;
                          commentObject.content = "";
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
      <div style={{ whiteSpace: "pre-wrap" }} className="mt-1">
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
    </div>
  );
}
