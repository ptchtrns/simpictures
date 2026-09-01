'use client';

import PictureDisplay from './PictureDisplay';
import PictureInformationTiles from './PictureInformationTiles';
import Image from 'next/image';
import Link from 'next/link';
import { useContext, useRef, useState } from 'react';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faEllipsis,
  faHeart,
  faCopy,
  faShare,
  faMedal,
  faPen,
  faTag,
  faTrashCan,
  faStar,
  faUserShield,
  faCircleQuestion,
} from '@fortawesome/free-solid-svg-icons';
import { faHeart as regularFaHeart } from '@fortawesome/free-regular-svg-icons';

import CommentList from '../comments/CommentList';
import {
  RoundedButton,
  RoundedButtonDiv,
} from '@/components/common/RoundedButton';
import {
  StyledDropwdownMenu,
  StyledDropdownMenuButtonOption,
} from '@/components/common/Dropdown';

import {
  getPictureTitle,
  getPictureTitleTemplate,
  hasTitleData,
  getRejectionReasonDescription,
  pictureCategories,
} from '@simpictures/shared';
import type { PictureEntryData } from './usePictureDetails';
import { displayDate } from '@/lib/utils/displayDate';
import { generatePfpWithPreview } from '@/lib/utils/generatePfpWithPreview';
import { getSubcategoryLabel } from '@/lib/utils/pictureCategoryFields';
import ReadMore from '@/components/common/ReadMore';
import useClickOutside from '@/lib/hooks/useClickOutside';
import SanitizeContent from '@/components/common/SanitizeContent';
import Tooltip from '@/components/common/Tooltip';
import { AuthContext } from '@/components/layout/AuthWrapper';
import { sessionUserIsStaff } from '@/lib/utils/authPredicates';
import { PictureListContext } from './PictureListProvider';
import BlockElement from '@/components/common/BlockElement';
import { LabelDiv } from '@/components/common/Label';
import { usePictureLikes } from './usePictureLikes';
import PictureFullscreen from './PictureFullscreen';
import { useInView } from '@/lib/hooks/useInView';
import CommentsProvider from '../comments/CommentProvider';
import CommentForm from '../comments/CommentForm';
import WarningBlock from '@/components/common/WarningBlock';
import PictureAttributionModal from './PictureAttributionModal';
import PictureScreenerInfoModal from '../moderation/PictureScreenerInfoModal';
import PictureLikesModal from './PictureLikesModal';
import PictureSubmitHighlightModal from '../moderation/PictureSubmitHighlightModal';
import { useProcessingRefresh } from '@/lib/hooks/useProcessingRefresh';
import SubmissionRemoveModal from './SubmissionRemoveModal';
import UserBadges from '@/components/feature/badges/UserBadges';

const PictureCard = ({
  data,
  disableBlockElementStyles = false,
}: {
  data: PictureEntryData;
  disableBlockElementStyles?: boolean;
}) => {
  const { user } = useContext(AuthContext);
  const pictureListCtx = useContext(PictureListContext);
  const { ref, isVisible } = useInView<HTMLDivElement>();

  const [likesModal, setLikesModal] = useState<boolean>(false);
  const {
    likedUsers,
    likesNumber,
    isLiked,
    handleLikeClick,
    isLoading,
    error,
  } = usePictureLikes(
    data.id,
    data.likeCount,
    data.isLiked,
    likesModal,
    pictureListCtx?.updateLikes,
  );

  const [showHeart, setShowHeart] = useState(false);
  const [removed, setRemoved] = useState<boolean>(!!data.isRemoved);
  const [removeModal, setRemoveModal] = useState<boolean>(false);
  // Local override so a dequeue reflects immediately even outside a
  // PictureListProvider (e.g. the standalone /picture/preview/[key] route),
  // where there is no list context to patch.
  const [status, setStatus] = useState(data.status);
  // Only a queued submission can be taken off the queue — drafts and
  // rejected pictures have nothing to dequeue, so they always fully remove.
  const canDequeue = status === 'queued' && !data.hasActiveScreening;

  const handleDoubleClick = () => {
    if (!user) return;
    // Trigger the like mutation
    if (!isLiked) handleLikeClick(); // from usePictureLikes hook
    // Show heart animation
    setShowHeart(true);
    // Hide heart after animation
    setTimeout(() => setShowHeart(false), 800); // match CSS animation duration
  };

  const [dropDownMenu, setDropDownMenu] = useState<boolean>(false);
  const [attributionModal, setAttributionModal] = useState<boolean>(false);
  const [screenerInfoModal, setScreenerInfoModal] = useState<boolean>(false);
  const [fullscreen, setFullscreen] = useState(false);

  const [submitHighlightModal, setSubmitHighlightModal] =
    useState<boolean>(false);
  const [highlightStatus, setHighlightStatus] = useState(data.highlightStatus);

  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);
  useClickOutside(() => setDropDownMenu(false), [menuButtonRef, menuRef]);

  useProcessingRefresh(status === 'processing');

  if (!data) return null;

  return (
    <>
      <PictureAttributionModal
        isOpen={attributionModal}
        setIsOpen={setAttributionModal}
        data={data}
      />
      <PictureScreenerInfoModal
        isOpen={screenerInfoModal}
        setIsOpen={setScreenerInfoModal}
        data={data}
      />
      <PictureSubmitHighlightModal
        isOpen={submitHighlightModal}
        setIsOpen={setSubmitHighlightModal}
        data={data}
        vote="for"
        title="Submit Highlight"
        description="Suggest this picture for highlighting."
        requireMessage
        onSuccess={() => {
          setHighlightStatus((prev) => prev ?? 'submitted');
          pictureListCtx?.updateHighlightVote(data.id, 'for');
        }}
      />
      <SubmissionRemoveModal
        isOpen={removeModal}
        setIsOpen={setRemoveModal}
        data={data}
        fromQueueOnly={canDequeue}
        onSuccess={() => {
          if (canDequeue) {
            setStatus('draft');
            pictureListCtx?.dequeuePicture(data.previewUuid);
          } else {
            setRemoved(true);
            pictureListCtx?.removePicture(data.previewUuid);
          }
        }}
      />
      <PictureLikesModal
        isOpen={likesModal}
        setIsOpen={setLikesModal}
        isLoading={isLoading}
        error={error}
        likedUsers={likedUsers}
      />
      <PictureFullscreen
        fullscreen={fullscreen}
        setFullscreen={setFullscreen}
        image={data.image}
        alt={getPictureTitle(
          { ...data, username: data.userUsername },
          { seo: true },
        )}
        aspectRatio={data.aspectRatio}
        previewHash={data.previewHash}
        storageVersion={data.storageVersion}
        isProcessing={status === 'processing'}
      />
      <BlockElement
        id={`picture-${data.id.toString()}`}
        ref={ref}
        bgVariant={disableBlockElementStyles ? 'none' : 'default'}
        bordered={!disableBlockElementStyles}
      >
        <PictureDisplay
          image={data.image}
          alt={getPictureTitle(data, { seo: true })}
          aspectRatio={data.aspectRatio}
          isProcessing={status === 'processing'}
          removed={removed}
          storageVersion={data.storageVersion}
          size="full"
          previewHash={data.previewHash}
          onClick={() => setFullscreen(true)}
          onDoubleClick={() => handleDoubleClick()}
          showHeart={showHeart}
        />
        <div className="px-6 my-4">
          <div className="relative flex flex-col sm:flex-row">
            <div className="grow">
              <Link
                href={`/member/${data.userUsername}`}
                className="inline-flex flex-row group items-center w-fit-con"
              >
                <div className="mr-3">
                  <div className="relative w-10 h-10 rounded-full">
                    <Image
                      {...generatePfpWithPreview(
                        data.userPfp,
                        data.userPfpPreviewHash,
                        data.userPfpStorageVersion,
                        'small',
                      )}
                      fill
                      alt={`${data.userUsername}'s profile picture`}
                      quality={100}
                      className="rounded-full"
                    />
                  </div>
                </div>
                <div>
                  <span className="font-bold flex items-center gap-2 whitespace-nowrap">
                    {data.userUsername}
                    <UserBadges
                      roles={data.userRoles}
                      hiddenRoles={data.userHiddenBadgeRoles ?? []}
                    />
                  </span>
                  <span className="text-sp-gray-500 dark:text-sp-gray-400 text-sm block whitespace-nowrap">
                    {displayDate(new Date(data.createdAt))}
                  </span>
                </div>
              </Link>
            </div>
            <div className="flex flex-row w-full mt-4 sm:my-0 justify-between sm:justify-end gap-4">
              {status === 'accepted' ? (
                <>
                  {user ? (
                    <div className="flex items-center cursor-pointer gap-1">
                      <RoundedButton
                        icon={!isLiked ? regularFaHeart : faHeart}
                        className={`${isLiked ? 'text-sp-red-400!' : 'hover:text-sp-red-400!'}`}
                        aria-label={isLiked ? 'Unlike' : 'Like'}
                        onClick={handleLikeClick}
                      />
                      <button
                        type="button"
                        className="leading-10 text-sp-gray-500 dark:text-sp-gray-400 px-1 text-sm select-none line-clamp-1 focus-visible:ring-3 cursor-pointer bg-transparent border-none p-0"
                        onClick={() => setLikesModal(true)}
                      >
                        {likesNumber} Likes
                      </button>
                    </div>
                  ) : (
                    <Link
                      href="/auth/"
                      className="flex items-center cursor-pointer group gap-1"
                    >
                      <RoundedButtonDiv icon={regularFaHeart} />
                      <span className="leading-10 text-sp-gray-500 dark:text-sp-gray-400 px-1 text-sm select-none">
                        {likesNumber} Likes
                      </span>
                    </Link>
                  )}
                  <div
                    className="flex items-center cursor-pointer group gap-1"
                    onClick={() => {
                      setAttributionModal(true);
                    }}
                  >
                    <RoundedButton icon={faShare} aria-label="Share" />
                    <span className="leading-10 text-sp-gray-500 dark:text-sp-gray-400 select-none px-1 text-sm">
                      Share
                    </span>
                  </div>
                </>
              ) : (
                !removed && (
                  <>
                    {status === 'draft' && (
                      <Link
                        href={`/upload/${data.previewUuid}`}
                        className="flex items-center cursor-pointer group gap-1 shrink-0"
                      >
                        <RoundedButtonDiv icon={faPen} />
                        <span className="leading-10 text-sp-gray-500 dark:text-sp-gray-400 select-none px-1 text-sm">
                          Edit
                        </span>
                      </Link>
                    )}
                    {(status === 'draft' ||
                      status === 'queued' ||
                      status === 'rejected') && (
                      <div
                        className="flex items-center cursor-pointer group gap-1 shrink-0"
                        onClick={() => setRemoveModal(true)}
                      >
                        <RoundedButton
                          icon={faTrashCan}
                          aria-label={
                            canDequeue
                              ? 'Remove from queue'
                              : 'Remove submission'
                          }
                        />
                        <span className="leading-10 text-sp-gray-500 dark:text-sp-gray-400 select-none px-1 text-sm">
                          {canDequeue ? 'Remove from queue' : 'Remove'}
                        </span>
                      </div>
                    )}
                  </>
                )
              )}
              {!removed && (
                <div className="text-center flex relative">
                  <div
                    className="flex items-center cursor-pointer group gap-1"
                    onClick={() =>
                      setDropDownMenu((dropDownMenu) => !dropDownMenu)
                    }
                    ref={menuButtonRef}
                  >
                    <RoundedButton
                      icon={faEllipsis}
                      aria-label="More options"
                      aria-haspopup="menu"
                      aria-expanded={dropDownMenu}
                    />
                    <span className="leading-10 text-sp-gray-500 dark:text-sp-gray-400 select-none px-1 text-sm ">
                      More
                    </span>
                  </div>
                  <StyledDropwdownMenu
                    showMenu={dropDownMenu}
                    setShowMenu={setDropDownMenu}
                    ref={menuRef}
                  >
                    {status === 'accepted' &&
                      highlightStatus === null &&
                      sessionUserIsStaff(user) &&
                      user.id !== data.userId && (
                        <StyledDropdownMenuButtonOption
                          showMenu={dropDownMenu}
                          setShowMenu={setDropDownMenu}
                          icon={faStar}
                          text="Submit highlight"
                          onClick={() => setSubmitHighlightModal(true)}
                        />
                      )}
                    <StyledDropdownMenuButtonOption
                      showMenu={dropDownMenu}
                      setShowMenu={setDropDownMenu}
                      icon={faCopy}
                      text="Copy ID"
                      onClick={() => {
                        navigator.clipboard.writeText(data.id.toString());
                      }}
                    />
                    {sessionUserIsStaff(user) && (
                      <StyledDropdownMenuButtonOption
                        showMenu={dropDownMenu}
                        setShowMenu={setDropDownMenu}
                        icon={faUserShield}
                        text="Screener info"
                        onClick={() => setScreenerInfoModal(true)}
                      />
                    )}
                  </StyledDropwdownMenu>
                </div>
              )}
            </div>
          </div>
          {removed ? (
            <div className="mt-4 text-sp-gray-500 dark:text-sp-gray-400">
              <p>Submission removed.</p>
            </div>
          ) : (
            <>
              <div>
                <div className="my-3" style={{ whiteSpace: 'pre-wrap' }}>
                  {data.category && data.subcategory && (
                    <span className="inline-block mb-2 text-sm py-0.5 px-2 bg-sp-gray-100 dark:bg-sp-gray-800 border border-sp-gray-200 dark:border-sp-gray-600 rounded-full mr-1.5">
                      <FontAwesomeIcon
                        aria-hidden="true"
                        className="mr-1 text-sp-blue-500 dark:text-sp-blue-400"
                        icon={faTag}
                      />
                      <span className="sr-only">Category: </span>
                      <span className="font-bold">
                        {pictureCategories.find(
                          (cat) => cat.value === data.category,
                        )?.label ?? data.category}
                        :
                      </span>{' '}
                      {getSubcategoryLabel(data.category, data.subcategory)}
                    </span>
                  )}
                  {highlightStatus === 'highlighted' && (
                    <span className="inline-block mb-2 text-sm py-0.5 px-2 bg-sp-gray-100 dark:bg-sp-gray-800 border border-sp-gray-200 dark:border-sp-gray-600 rounded-full mr-1.5">
                      <FontAwesomeIcon
                        aria-hidden="true"
                        className="mr-1 text-sp-gold"
                        icon={faMedal}
                      />
                      Highlighted
                    </span>
                  )}
                  <div className="w-full text-lg leading-relaxed">
                    <span>
                      {(() => {
                        if (!hasTitleData(data)) return 'No Title Available';
                        const template = getPictureTitleTemplate(data);
                        const location =
                          data.locationAirportIcao || data.locationString;
                        // Split into segments (rather than using the plain
                        // getPictureTitle() string) since aircraft, location,
                        // flight sim are expected to become individual links.
                        const segments = template
                          .split(/(\{aircraft\}|\{location\})/)
                          .map((segment, i) => {
                            if (segment === '{aircraft}') {
                              return data.aircraftName ? (
                                <span key={i}>{data.aircraftName}</span>
                              ) : null;
                            }
                            if (segment === '{location}') {
                              return location ? (
                                <span key={i}>{location}</span>
                              ) : null;
                            }
                            return <span key={i}>{segment}</span>;
                          });
                        return (
                          <>
                            {segments}
                            {data.flightsimName && <> - {data.flightsimName}</>}
                          </>
                        );
                      })()}
                    </span>
                  </div>
                  <div className="mt-1">
                    {data.description && (
                      <ReadMore maxLines={2}>
                        <SanitizeContent
                          data={data.description as string}
                          className="text-md block"
                        />
                      </ReadMore>
                    )}
                  </div>
                  {data.addons && data.addons.length > 0 && (
                    <div className="mt-3">
                      {data.addons.map((addon) => (
                        <LabelDiv
                          key={`${data.id}-${addon.id}-${addon.name}`}
                          text={addon.name}
                        />
                      ))}
                    </div>
                  )}
                </div>
                <PictureInformationTiles data={data} />
                <div className="py-1">
                  <span className="text-sp-gray-500 dark:text-sp-gray-400 text-sm">
                    All trademarks and product names mentioned are the property
                    of their respective owners and are not affiliated with
                    SimPictures.
                  </span>
                </div>
              </div>
            </>
          )}
          {!removed &&
            (status === 'accepted' ? (
              <CommentsProvider>
                <CommentList
                  pictureId={Number(data.id)}
                  commentsNumber={data.commentCount}
                  isVisible={isVisible}
                />
                {user && <CommentForm pictureId={Number(data.id)} />}
              </CommentsProvider>
            ) : user?.username == data.userUsername ||
              sessionUserIsStaff(user) ? (
              status === 'rejected' ? (
                <WarningBlock className="mt-2" variation="error">
                  <p>Unfortunately, your picture has been rejected.</p>
                  {data.screeningMessage && (
                    <>
                      <p>Reason(s):</p>
                      <ul className="list-disc pl-5">
                        {data.screeningMessage.split('\n').map((reason, i) => {
                          // A line is either a canned reason's label or a
                          // screener's own words, which have no description.
                          const description =
                            getRejectionReasonDescription(reason);
                          return (
                            <li key={`${i}-${reason}`}>
                              {reason}
                              {description && (
                                <Tooltip content={description}>
                                  <FontAwesomeIcon
                                    icon={faCircleQuestion}
                                    className="ml-1.5 cursor-help"
                                    tabIndex={0}
                                    aria-label={description}
                                  />
                                </Tooltip>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </>
                  )}
                  {data.allowAppeals && (
                    <p>
                      You can appeal by sending an email to{' '}
                      <Link
                        href="mailto:appeal@simpictures.com"
                        className="font-bold"
                      >
                        appeal@simpictures.com
                      </Link>{' '}
                      or by creating a ticket on our{' '}
                      <Link
                        href={process.env.NEXT_PUBLIC_DISCORD_INVITE_URL ?? ''}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold"
                      >
                        Discord server
                      </Link>
                    </p>
                  )}
                </WarningBlock>
              ) : status === 'processing' ? (
                <WarningBlock className="mt-2" variation="warning">
                  <p>
                    The image is currently being processed. This usually takes
                    no longer than a few minutes. If the image remains stuck in
                    processing, please contact support.
                  </p>
                </WarningBlock>
              ) : (
                status === 'queued' && (
                  <WarningBlock className="mt-2" variation="warning">
                    <p>
                      Your submission is in the queue and will be reviewed by
                      screeners soon.
                      {data.queuePosition != null && (
                        <> It is number {data.queuePosition} in line.</>
                      )}
                    </p>
                    {data.queuePosition != null && (
                      <p>
                        The number in line does not guarantee that the picture
                        will be screened in that exact order, it may be screened
                        earlier or later.
                      </p>
                    )}
                  </WarningBlock>
                )
              )
            ) : (
              <WarningBlock className="mt-2" variation="warning">
                <p>
                  Please note that this content has not yet been reviewed by
                  screeners.
                </p>
              </WarningBlock>
            ))}
        </div>
      </BlockElement>
    </>
  );
};

export default PictureCard;
