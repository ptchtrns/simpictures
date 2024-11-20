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
  SmallRoundedButton,
  SmallRoundedButtonLink,
} from "@/app/components/styledComponents/RoundedButton";
import {
  StyledDropwdownMenu,
  StyledDropdownMenuButtonOption,
} from "@/app/components/styledComponents/Dropdown";
import { useContext, useEffect, useRef, useState } from "react";
import { CommentFormContext } from "./ListComments";
import deleteComment from "@/app/actions/picture/comments/deleteComment";
import controlCommentLikes from "@/app/actions/picture/comments/(likes)/controlCommentLikes";
import { UserContext } from "../../../UserProvider";
import { pgComment } from "@/app/types/data/pgComment";
import { pfpWithPreview } from "@/lib/profileImages";
import { displayDate } from "@/lib/displayDate";
import { debounce } from "@/lib/debounce";
import { Interweave } from "interweave";
import ReadMore from "@/app/components/ReadMore";
import useClickOutside from "@/lib/useClickOutside";

export default function CommentDisplay({ comment }: { comment: string }) {
  const user = useContext(UserContext);

  const [dropDownMenu, setDropDownMenu] = useState<boolean>(false);
  const [commentObject, setCommentObject] = useState<pgComment>(
    JSON.parse(comment),
  );
  const [likesNumber, setLikesNumber] = useState<number>(0);
  const [isLiked, setIsLiked] = useState<boolean>(false);

  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);
  useClickOutside(() => setDropDownMenu(false), [menuButtonRef, menuRef]);

  useEffect(() => {
    const fetch = async () => {
      const defaultCommentData = JSON.parse(comment);
      setCommentObject(defaultCommentData);
      setLikesNumber(
        defaultCommentData.like_count ? defaultCommentData.like_count : 0,
      );
      setIsLiked(defaultCommentData.is_liked);
    };

    fetch();
  }, [comment]);
  const commentFormContext = useContext(CommentFormContext);
  return (
    <div className="px-2 sm:px-2 py-2">
      <div className="flex flex-row">
        <div className="flex flex-row grow">
          <Link
            href={`/member/${commentObject.user_username}`}
            className="flex flex-row items-start group"
          >
            <div className="relative w-8 h-8 mt-0.5 with-border-group rounded-full mr-2">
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
                className={`font-bold block text-sm ${commentObject.user_status === "banned" && "text-color-secondary"}`}
              >
                {commentObject.user_username}
              </span>
              <span className="text-color-secondary text-xs block">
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
                  <SmallRoundedButton
                    icon={!isLiked ? regularFaHeart : faHeart}
                    onClick={debounce(
                      async () => {
                        const result = await controlCommentLikes(
                          commentObject.id.toString(),
                        );
                        if (result.result === "added") {
                          setIsLiked(true);
                          setLikesNumber(
                            (likesNumber) => Number(likesNumber) + 1,
                          );
                        } else if (result.result === "removed") {
                          setIsLiked(false);
                          setLikesNumber(
                            (likesNumber) => Number(likesNumber) - 1,
                          );
                        }
                      },
                      1000,
                      true,
                    )}
                    className={isLiked ? "!text-red" : "hover:!text-red"}
                  />
                ) : (
                  <SmallRoundedButtonLink
                    icon={regularFaHeart}
                    href="/auth/"
                    className="with-border with-background with-text-color"
                  />
                )}
                <span className="block text-xs text-center text-color-secondary">
                  {likesNumber}
                </span>
              </div>
              {user && (
                <div className="ml-1 flex flex-col">
                  <SmallRoundedButton
                    icon={faReply}
                    onClick={() => {
                      commentFormContext.setReplyTo(commentObject);
                    }}
                  />
                </div>
              )}

              <div className="ml-1 flex flex-col relative">
                <SmallRoundedButton
                  icon={faEllipsis}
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
                            commentObject.id.toString(),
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
      <div style={{ whiteSpace: "pre-wrap" }}>
        {!commentObject.is_deleted ? (
          <ReadMore maxLines={2}>
            <Interweave
              content={commentObject.content}
              className="text-md mt-1"
              noHtml
            />
          </ReadMore>
        ) : (
          <span className="italic text-color-secondary block mt-1">
            Comment deleted
          </span>
        )}
      </div>
    </div>
  );
}
