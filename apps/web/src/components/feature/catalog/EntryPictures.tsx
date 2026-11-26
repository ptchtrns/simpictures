'use client';

import { Suspense } from 'react';
import Image from 'next/image';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeart } from '@fortawesome/free-solid-svg-icons';
import { generatePictureUrl } from '@simpictures/shared';

import CatalogPictures, {
  CatalogPicturesSkeleton,
  type SummaryShortcut,
} from '@/components/feature/picture/CatalogPictures';
import PictureLink from '@/components/feature/picture/PictureLink';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import type { PictureFilterField } from '@/components/feature/picture/pictureListOptions';
import { blurHashToDataURL } from '@/lib/utils/pixelsToBase64';
import type { PicturesFilter } from '@/schemas/pictureList.schema';
import type { PictureSummary } from '@/db/queries/data';
import { formatCount, formatNumber, mutedText } from './EntryBlocks';

/* The entry's most liked picture across the top of its header. */
export const FeaturedPicture = ({
  picture,
}: {
  picture: NonNullable<PictureSummary['featured']>;
}) => (
  <div className="relative w-full aspect-2.5/1 rounded-[11px] overflow-hidden">
    <Image
      fill
      unoptimized
      priority
      src={generatePictureUrl(picture.storageVersion, picture.image, 'full')}
      alt={`Picture by ${picture.username}`}
      className="object-cover"
      {...(picture.previewHash && {
        placeholder: 'blur',
        blurDataURL: blurHashToDataURL(picture.previewHash),
      })}
    />
    <div className="absolute inset-0 bg-linear-to-t from-black/50 via-transparent" />
    <PictureLink
      href={`/picture/${picture.id}`}
      className="absolute bottom-3 right-4 flex items-center gap-3 text-white hover:link-underline"
    >
      <span>by {picture.username}</span>
      {picture.likeCount > 0 && (
        <span className="flex items-center gap-1.5">
          <FontAwesomeIcon icon={faHeart} />
          <span className="sr-only">Likes: </span>
          {formatNumber(picture.likeCount)}
        </span>
      )}
    </PictureLink>
  </div>
);

// The simulators are left out when the entry is one.
const pictureTotals = (summary: PictureSummary, filter: PicturesFilter) =>
  [
    formatCount(summary.pictureCount, 'picture'),
    `by ${formatCount(summary.contributorCount, 'contributor')}`,
    summary.flightsimCount > 0 &&
      !filter.flightsimIds &&
      `in ${formatCount(summary.flightsimCount, 'simulator')}`,
  ]
    .filter(Boolean)
    .join(' ');

/* Pictures of an entry with their totals, or a note when there are none. */
export const EntryPictures = ({
  summary,
  baseFilter,
  impliedFilters,
  shortcut,
  flightsims,
  emptyText,
}: {
  summary: PictureSummary;
  baseFilter: PicturesFilter;
  // Link after the totals that filters the list, e.g. to "2 taken here"
  shortcut?: SummaryShortcut;
  impliedFilters?: readonly PictureFilterField[];
  flightsims: FlightsimOption[];
  emptyText: string;
}) => (
  <section className="flex flex-col gap-4">
    {summary.pictureCount > 0 ? (
      <Suspense
        fallback={
          <CatalogPicturesSkeleton
            summary={pictureTotals(summary, baseFilter)}
            shortcut={shortcut}
          />
        }
      >
        <CatalogPictures
          summary={pictureTotals(summary, baseFilter)}
          shortcut={shortcut}
          baseFilter={baseFilter}
          impliedFilters={impliedFilters}
          flightsims={flightsims}
        />
      </Suspense>
    ) : (
      <>
        <h2 className="text-lg font-bold mt-2">Pictures</h2>
        <p className={mutedText}>{emptyText}</p>
      </>
    )}
  </section>
);
