'use client';

import PictureDisplay from './PictureDisplay';
import PictureInformationTiles from './PictureInformationTiles';
import Image from 'next/image';
import Link from 'next/link';
import { useContext, useState } from 'react';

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
  faFlag,
  faPenToSquare,
  faScaleBalanced,
} from '@fortawesome/free-solid-svg-icons';
import { faHeart as regularFaHeart } from '@fortawesome/free-regular-svg-icons';

import CommentList from '../comments/CommentList';
import {
  RoundedButton,
  RoundedButtonDiv,
} from '@/components/common/RoundedButton';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuButtonOption,
  DropdownMenuLinkOption,
} from '@/components/common/Dropdown';

import {
  getPictureTitle,
  getPictureTitleTemplate,
  hasTitleData,
  getRejectionReasonDescription,
  pictureCategories,
} from '@simpictures/shared';
import { pictureKey, type PictureEntryData } from './pictureQueries';
import { displayDate } from '@/lib/utils/displayDate';
import { generatePfpWithPreview } from '@/lib/utils/generatePfpWithPreview';
import { getSubcategoryLabel } from '@/lib/utils/pictureCategoryFields';
import PictureDetailLink from './PictureDetailLink';
import { pictureListHref } from './pictureListOptions';
import ReadMore from '@/components/common/ReadMore';
import SanitizeContent from '@/components/common/SanitizeContent';
import Tooltip from '@/components/common/Tooltip';
import { AuthContext } from '@/components/layout/AuthWrapper';
import {
  sessionUserIsActive,
  sessionUserIsAdmin,
  sessionUserIsStaff,
} from '@/lib/utils/authPredicates';
import { usePictureCache } from './usePictureCache';
import BlockElement from '@/components/common/BlockElement';
import { Button } from '@/components/common/Button';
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
import ReportModal from '@/components/feature/report/ReportModal';

const PictureCard = ({
  data,
  disableBlockElementStyles = false,
}: {
  data: PictureEntryData;
  disableBlockElementStyles?: boolean;
}) => {
  const { user } = useContext(AuthContext);
  const pictureCache = usePictureCache();
  const { ref, isVisible } = useInView<HTMLDivElement>();

  const [likesModal, setLikesModal] = useState<boolean>(false);
  const { likedUsers, isLoading, error, toggleLike } = usePictureLikes(
    data,
    likesModal,
  );

  // Picture state comes from the cache through `data`, see usePictureCache.
  const { status, highlightStatus, isLiked } = data;
  const removed = !!data.isRemoved;

  const [showHeart, setShowHeart] = useState(false);
  const [removeModal, setRemoveModal] = useState<boolean>(false);
  // Only a queued submission can be taken off the queue — drafts and
  // rejected pictures have nothing to dequeue, so they always fully remove.
  const canDequeue = status === 'queued' && !data.hasActiveScreening;

  const handleDoubleClick = () => {
    if (!user) return;
    if (!isLiked) toggleLike();
    // Show heart animation
    setShowHeart(true);
    // Hide heart after animation
    setTimeout(() => setShowHeart(false), 800); // match CSS animation duration
  };

  const [attributionModal, setAttributionModal] = useState<boolean>(false);
  const [screenerInfoModal, setScreenerInfoModal] = useState<boolean>(false);
  const [fullscreen, setFullscreen] = useState(false);

  const [submitHighlightModal, setSubmitHighlightModal] =
    useState<boolean>(false);

  const [reportMode, setReportMode] = useState<
    'report' | 'request' | 'appeal' | null
  >(null);
  const isAuthor = user?.id === data.userId;
  const isPastDraft =
    status === 'accepted' || status === 'queued' || status === 'rejected';
  const canReport = sessionUserIsActive(user) && isPastDraft;
  // The author's way to change a rejected picture is the appeal
  const canAppeal =
    canReport && isAuthor && status === 'rejected' && !data.hasRejectionAppeal;

  useProcessingRefresh(status === 'processing', () =>
    pictureCache.refreshPicture(pictureKey(data)),
  );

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
        onSuccess={() => pictureCache.updateHighlightVote(data.id, 'for')}
      />
      {canReport && (
        <ReportModal
          isOpen={reportMode !== null}
          onClose={() => setReportMode(null)}
          mode={reportMode ?? 'report'}
          targetType="picture"
          targetId={data.id}
          // Earlier states are removed by the author directly
          allowDeletion={isAuthor && status === 'accepted'}
          onSent={() => {
            if (reportMode === 'appeal')
              pictureCache.refreshPicture(pictureKey(data));
          }}
        />
      )}
      <SubmissionRemoveModal
        isOpen={removeModal}
        setIsOpen={setRemoveModal}
        data={data}
        fromQueueOnly={canDequeue}
        onSuccess={() => {
          if (canDequeue) pictureCache.dequeuePicture(data.previewUuid);
          else pictureCache.removePicture(data.previewUuid);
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
                    <UserBadges roles={data.userRoles} />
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
                        onClick={toggleLike}
                      />
                      <button
                        type="button"
                        className="leading-10 text-sp-gray-500 dark:text-sp-gray-400 px-1 text-sm select-none line-clamp-1 focus-visible:ring-3 cursor-pointer bg-transparent border-none p-0"
                        onClick={() => setLikesModal(true)}
                      >
                        {data.likeCount} Likes
                      </button>
                    </div>
                  ) : (
                    <Link
                      href="/auth/"
                      className="flex items-center cursor-pointer group gap-1"
                    >
                      <RoundedButtonDiv icon={regularFaHeart} />
                      <span className="leading-10 text-sp-gray-500 dark:text-sp-gray-400 px-1 text-sm select-none">
                        {data.likeCount} Likes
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
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      aria-label="More options"
                      className="flex items-center cursor-pointer group gap-1"
                    >
                      <RoundedButtonDiv icon={faEllipsis} />
                      <span className="leading-10 text-sp-gray-500 dark:text-sp-gray-400 select-none px-1 text-sm">
                        More
                      </span>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      {status === 'accepted' &&
                        highlightStatus === null &&
                        sessionUserIsStaff(user) &&
                        user.id !== data.userId && (
                          <DropdownMenuButtonOption
                            icon={faStar}
                            text="Submit highlight"
                            onClick={() => setSubmitHighlightModal(true)}
                          />
                        )}
                      <DropdownMenuButtonOption
                        icon={faCopy}
                        text="Copy ID"
                        onClick={() => {
                          navigator.clipboard.writeText(data.id.toString());
                        }}
                      />
                      {sessionUserIsStaff(user) && (
                        <DropdownMenuButtonOption
                          icon={faUserShield}
                          text="Screener info"
                          onClick={() => setScreenerInfoModal(true)}
                        />
                      )}
                      {sessionUserIsAdmin(user) && isPastDraft && (
                        <DropdownMenuLinkOption
                          icon={faPen}
                          text="Edit"
                          href={`/moderation/picture/${data.id}`}
                        />
                      )}
                      {canAppeal && (
                        <DropdownMenuButtonOption
                          icon={faScaleBalanced}
                          text="Appeal the rejection"
                          onClick={() => setReportMode('appeal')}
                        />
                      )}
                      {canReport && !canAppeal && (
                        <DropdownMenuButtonOption
                          icon={faPenToSquare}
                          text="Request a change"
                          onClick={() => setReportMode('request')}
                        />
                      )}
                      {canReport && !isAuthor && (
                        <DropdownMenuButtonOption
                          icon={faFlag}
                          text="Report"
                          onClick={() => setReportMode('report')}
                        />
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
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
                    <Link
                      href={pictureListHref({
                        categories: [`${data.category}:${data.subcategory}`],
                      })}
                      prefetch={false}
                      title="More pictures in this category"
                      className="inline-block mb-2 text-sm py-0.5 px-2 bg-sp-gray-100 dark:bg-sp-gray-800 border border-sp-gray-200 dark:border-sp-gray-600 hover:border-sp-blue-400 dark:hover:border-sp-blue-400 rounded-full mr-1.5"
                    >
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
                    </Link>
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
                              if (data.locationAirportIcao)
                                return (
                                  <PictureDetailLink
                                    key={i}
                                    filter={{
                                      locationAirportIcaos: [
                                        data.locationAirportIcao,
                                      ],
                                    }}
                                    label={`Pictures at ${data.locationAirportIcao}`}
                                  >
                                    {data.locationAirportIcao}
                                  </PictureDetailLink>
                                );
                              return location ? (
                                <span key={i}>{location}</span>
                              ) : null;
                            }
                            return <span key={i}>{segment}</span>;
                          });
                        return (
                          <>
                            {segments}
                            {data.flightsimName && (
                              <>
                                {' - '}
                                {data.flightsimId ? (
                                  <PictureDetailLink
                                    filter={{
                                      flightsimIds: [data.flightsimId],
                                    }}
                                    label={`Pictures in ${data.flightsimName}`}
                                  >
                                    {data.flightsimName}
                                  </PictureDetailLink>
                                ) : (
                                  data.flightsimName
                                )}
                              </>
                            )}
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
                  {canAppeal && (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 mt-2">
                      <p>
                        If you think the rejection is wrong, you can appeal it
                        once.
                      </p>
                      <Button
                        icon={faScaleBalanced}
                        text="Appeal the rejection"
                        size="small"
                        className="w-fit"
                        onClick={() => setReportMode('appeal')}
                      />
                    </div>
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
