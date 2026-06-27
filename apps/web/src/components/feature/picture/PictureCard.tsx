'use client';

import PictureDisplay from './PictureDisplay';
import Image from 'next/image';
import Link from 'next/link';
import { useContext, useRef, useState } from 'react';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faEllipsis,
  faHeart,
  faCopy,
  faShare,
  faArrowRight,
  faMedal,
  faXmark,
  faStamp,
  faStar,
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

import { getPictureTitle, getPictureTitleParts } from '@simpictures/shared';
import convertZuluToFullTime from '@/lib/utils/convertMinutesToReadableTime';
import { pgFullPicture } from '@/types/data/pgPicture';
import { displayDate } from '@/lib/utils/displayDate';
import { generatePfpWithPreview } from '@/lib/utils/generatePfpWithPreview';
import ReadMore from '@/components/common/ReadMore';
import useClickOutside from '@/lib/hooks/useClickOutside';
import SanitizeContent from '@/components/common/SanitizeContent';
import { AuthContext } from '@/components/feature/auth/AuthWrapper';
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
import PictureLikesModal from './PictureLikesModal';
import PictureHighlightModal from './PictureHighlightModal';
import PictureSubmitHighlightModal from './PictureSubmitHighlightModal';
import PictureWatermarkModal from './PictureWatermarkModal';
import PictureWatermarkSuccessModal from './PictureWatermarkSuccessModal';
import { Button } from '@/components/common/Button';
import { useProcessingRefresh } from '@/lib/hooks/useProcessingRefresh';

export default function PictureCard({
  data,
  disableBlockElementStyles = false,
}: {
  data: pgFullPicture;
  disableBlockElementStyles?: boolean;
}) {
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
    Number(data.id),
    Number(data.likeCount),
    data.isLiked,
    likesModal,
    pictureListCtx?.updateLikes,
  );

  const [showHeart, setShowHeart] = useState(false);
  const [cancelled, setCancelled] = useState<boolean>(!!data.isCancelled);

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
  const [fullscreen, setFullscreen] = useState(false);

  const [isHighlighted, setIsHighlighted] = useState(data.isHighlighted);
  const [highlightModal, setHighlightModal] = useState<boolean>(false);
  const [submitHighlightModal, setSubmitHighlightModal] =
    useState<boolean>(false);
  const [watermarkModal, setWatermarkModal] = useState<boolean>(false);
  const [watermarkSuccessModal, setWatermarkSuccessModal] =
    useState<boolean>(false);
  const [hasWatermark, setHasWatermark] = useState<boolean>(!!data.watermark);

  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);
  useClickOutside(() => setDropDownMenu(false), [menuButtonRef, menuRef]);

  useProcessingRefresh(data.moderationStatus === 'processing');

  if (!data) return null;

  return (
    <>
      <PictureAttributionModal
        isOpen={attributionModal}
        setIsOpen={setAttributionModal}
        data={data}
      />
      <PictureHighlightModal
        isOpen={highlightModal}
        setIsOpen={setHighlightModal}
        setIsHighlighted={setIsHighlighted}
        data={data}
      />
      <PictureSubmitHighlightModal
        isOpen={submitHighlightModal}
        setIsOpen={setSubmitHighlightModal}
        data={data}
      />
      <PictureWatermarkModal
        isOpen={watermarkModal}
        setIsOpen={setWatermarkModal}
        data={data}
        onApply={() => {
          setHasWatermark(true);
          const key = data.isPublished ? data.id : data.previewUuid;
          pictureListCtx?.markWatermarked(key);
          setWatermarkSuccessModal(true);
        }}
      />
      <PictureWatermarkSuccessModal
        isOpen={watermarkSuccessModal}
        setIsOpen={setWatermarkSuccessModal}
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
        alt={getPictureTitle({
          category: data.category,
          subcategory: data.subcategory,
          locationPrefix: data.locationPrefix,
          aircraftName: data.aircraftName,
          locationAirportIcao: data.locationAirportIcao,
          locationString: data.locationString,
          flightsimName: data.flightsimName,
          username: data.userUsername,
        })}
        aspectRatio={data.aspectRatio}
        previewHash={data.previewHash}
        storageVersion={data.storageVersion}
        isProcessing={data.moderationStatus === 'processing'}
      />
      <BlockElement
        id={`picture-${data.id.toString()}`}
        ref={ref}
        bgVariant={disableBlockElementStyles ? 'none' : 'default'}
        bordered={!disableBlockElementStyles}
      >
        <PictureDisplay
          image={data.image}
          alt={getPictureTitle({
            category: data.category,
            subcategory: data.subcategory,
            aircraftName: data.aircraftName,
            locationAirportIcao: data.locationAirportIcao,
            locationString: data.locationString,
          })}
          aspectRatio={data.aspectRatio}
          isProcessing={data.moderationStatus === 'processing'}
          cancelled={cancelled}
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
                  <span className="font-bold block whitespace-nowrap">
                    {data.userUsername}
                  </span>
                  <span className="text-sp-gray-500 dark:text-sp-gray-400 text-sm block whitespace-nowrap">
                    {displayDate(new Date(data.createdAt))}
                  </span>
                </div>
              </Link>
            </div>
            <div className="flex flex-row w-full mt-4 sm:my-0 justify-between sm:justify-end gap-4">
              {data.isPublished ? (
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
                !cancelled && (
                  <div
                    className="flex items-center cursor-pointer group gap-1 shrink-0"
                    onClick={() =>
                      fetch(`/api/v1/pictures/${data.id}/cancel`, {
                        method: 'DELETE',
                      }).then(() => {
                        setCancelled(true);
                        pictureListCtx?.cancelPicture(data.previewUuid);
                      })
                    }
                  >
                    <RoundedButton
                      icon={faXmark}
                      aria-label="Cancel submission"
                    />
                    <span className="leading-10 text-sp-gray-500 dark:text-sp-gray-400 select-none px-1 text-sm">
                      Cancel
                    </span>
                  </div>
                )
              )}
              {!cancelled && (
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
                    {data.isPublished &&
                      user?.status === 'moderator' &&
                      !isHighlighted && (
                        <>
                          <StyledDropdownMenuButtonOption
                            showMenu={dropDownMenu}
                            setShowMenu={setDropDownMenu}
                            icon={faStar}
                            text="Submit highlight"
                            onClick={() => setSubmitHighlightModal(true)}
                          />
                          <StyledDropdownMenuButtonOption
                            showMenu={dropDownMenu}
                            setShowMenu={setDropDownMenu}
                            icon={faMedal}
                            text="Highlight"
                            onClick={() => setHighlightModal(true)} // Open the confirmation modal
                          />
                        </>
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
                  </StyledDropwdownMenu>
                </div>
              )}
            </div>
          </div>
          {cancelled ? (
            <div className="mt-4 text-sp-gray-500 dark:text-sp-gray-400">
              <p>Submission cancelled.</p>
            </div>
          ) : (
            <>
              <div>
                <div className="my-3" style={{ whiteSpace: 'pre-wrap' }}>
                  {isHighlighted && (
                    <span className="inline-block mb-2 text-sm py-0.5 px-2 bg-sp-gray-100 dark:bg-sp-gray-800 border border-sp-gray-200 dark:border-sp-gray-600 rounded-full mr-1.5">
                      <FontAwesomeIcon
                        aria-hidden="true"
                        className="mr-1 text-sp-gold"
                        icon={faMedal}
                      />
                      Highlighted
                    </span>
                  )}
                  <div
                    className="whitespace-nowrap overflow-hidden text-ellipsis flex items-center text-lg"
                    style={{ display: 'inline-flex', width: '100%' }}
                  >
                    <span>
                      {(() => {
                        const {
                          subcategoryLabel,
                          aircraftConnector,
                          locationPreposition,
                        } = getPictureTitleParts({
                          category: data.category,
                          subcategory: data.subcategory,
                          locationPrefix: data.locationPrefix,
                        });
                        return (
                          <>
                            {subcategoryLabel}
                            {aircraftConnector && data.aircraftName && (
                              <>
                                {' '}
                                {aircraftConnector} {data.aircraftName}
                              </>
                            )}
                            {data.locationAirportIcao ? (
                              <>
                                {' '}
                                {locationPreposition} {data.locationAirportIcao}
                              </>
                            ) : data.locationString ? (
                              <>, {data.locationString}</>
                            ) : null}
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
                <div className="grid lg:grid-cols-2 2xl:grid-cols-3 py-1 gap-2 md:gap-4">
                  {data.departureAirportIcao && data.arrivalAirportIcao && (
                    <BlockElement
                      bgVariant="alternative"
                      className="p-4 flex flex-col justify-between overflow-hidden"
                    >
                      <div className="flex items-center gap-2">
                        <div className="max-w-[40%] overflow-hidden inline-block">
                          <span className="block text-2xl font-bold flex-1">
                            {data.departureAirportIcao}
                          </span>
                          <span className="block text-left text-sp-gray-500 dark:text-sp-gray-400 truncate">
                            {data.departureAirportMunicipality ||
                              data.departureAirportName}
                          </span>
                        </div>
                        <FontAwesomeIcon
                          aria-hidden="true"
                          icon={faArrowRight}
                          className="text-sp-gray-500 dark:text-sp-gray-400 px-2"
                        />
                        <div className="max-w-[40%] inline-block">
                          <span className="block text-2xl font-bold flex-1">
                            {data.arrivalAirportIcao}
                          </span>
                          <span className="block text-left text-sp-gray-500 dark:text-sp-gray-400 truncate">
                            {data.arrivalAirportMunicipality ||
                              data.arrivalAirportName}
                          </span>
                        </div>
                      </div>
                      {data.flightTime && data.flightTime > 0 ? (
                        <span className="block">
                          {convertZuluToFullTime(data.flightTime.toString())},{' '}
                          {data.flightDistance}nm
                        </span>
                      ) : (
                        <></>
                      )}
                    </BlockElement>
                  )}
                  {data.aircraftRegistration ? (
                    <BlockElement
                      bgVariant="alternative"
                      className="p-4 flex flex-col justify-evenly overflow-hidden"
                    >
                      <span className="text-xl font-bold block">
                        {data.aircraftRegistration}
                      </span>
                      <span className="text-xl font-bold block">
                        {data.aircraftName}
                      </span>
                      <span className="block text-sp-gray-500 dark:text-sp-gray-400">
                        for {data.flightsimName}
                      </span>
                    </BlockElement>
                  ) : (
                    <BlockElement
                      bgVariant="alternative"
                      className="p-4 flex flex-col justify-evenly overflow-hidden"
                    >
                      <span className="text-xl font-bold block">
                        {data.flightsimName}
                      </span>
                    </BlockElement>
                  )}
                  <BlockElement
                    bgVariant="alternative"
                    className="p-4 flex flex-col justify-evenly overflow-hidden"
                  >
                    {data.callsign && (
                      <>
                        {data.airlineCallsign && (
                          <span className="text-sp-gray-500 dark:text-sp-gray-400 block">
                            {data.airlineCallsign}
                          </span>
                        )}
                        <span className="text-xl font-bold">
                          {data.callsign}{' '}
                          {data.flightNumber && `(${data.flightNumber})`}
                        </span>
                      </>
                    )}
                    <span className="block">
                      {(data.airlineName &&
                        `Operated by ${data.airlineName}`) ??
                        'Private operator'}
                    </span>
                  </BlockElement>
                </div>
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
          {!cancelled &&
            (data.isPublished ? (
              <CommentsProvider>
                <CommentList
                  pictureId={Number(data.id)}
                  commentsNumber={data.commentCount}
                  isVisible={isVisible}
                />
                {user && <CommentForm pictureId={Number(data.id)} />}
              </CommentsProvider>
            ) : user?.username == data.userUsername ||
              user?.status == 'moderator' ? (
              data.moderationStatus === 'rejected' ? (
                <>
                  {data.moderatorUsername && (
                    <div className="py-1 flex items-center gap-2">
                      Screened by{' '}
                      <Link
                        href={'/member/' + data.moderatorUsername}
                        className="inline-flex items-center gap-2 font-bold"
                      >
                        <div className="size-6 inline-block relative">
                          <Image
                            {...generatePfpWithPreview(
                              data.moderatorPfp ?? '',
                              data.moderatorPfpPreviewHash,
                              data.moderatorPfpStorageVersion,
                              'small',
                            )}
                            fill
                            alt={`${data.moderatorUsername}'s profile picture`}
                            quality={100}
                            className="rounded-full"
                          />
                        </div>
                        {data.moderatorUsername}
                      </Link>
                    </div>
                  )}
                  <WarningBlock className="mt-2" variation="error">
                    <p>Unfortunately, your picture has been rejected.</p>
                    {data.moderationMessage && (
                      <>
                        <p>Reason:</p>
                        <p className="whitespace-pre-line">
                          {data.moderationMessage}
                        </p>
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
                          href={
                            process.env.NEXT_PUBLIC_DISCORD_INVITE_URL ?? ''
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold"
                        >
                          Discord server
                        </Link>
                      </p>
                    )}
                  </WarningBlock>
                </>
              ) : data.moderationStatus === 'processing' ? (
                <WarningBlock className="mt-2" variation="warning">
                  <p>
                    The image is currently being processed. This usually takes
                    no longer than a few minutes. If the image remains stuck in
                    processing, please contact support.
                  </p>
                </WarningBlock>
              ) : (
                data.moderationStatus === 'queued' && (
                  <WarningBlock className="mt-2" variation="warning">
                    <div className="flex flex-col gap-2 w-full">
                      <p>
                        Your submission is in the queue and will be reviewed by
                        screeners soon.
                      </p>
                      {!hasWatermark && (
                        <Button
                          className="self-start"
                          icon={faStamp}
                          text="Add watermark"
                          variant="blue"
                          onClick={() => setWatermarkModal(true)}
                        />
                      )}
                    </div>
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
}
