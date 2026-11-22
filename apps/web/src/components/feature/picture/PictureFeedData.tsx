import { Suspense } from 'react';
import { fetchPictureListPage } from '@/services/pictures/getPictures.service';
import { getFlightsimOptions } from '@/services/moderation/catalog.service';
import { getPublishedAirlineNames } from '@/services/data/data.service';
import {
  parsePicturesFilter,
  type PicturesFilter,
} from '@/schemas/pictureList.schema';
import PictureFeed, { PictureFeedSkeleton } from './PictureFeed';
import { feedUrlKeys } from './pictureListOptions';

export type PageSearchParams = Record<string, string | string[] | undefined>;

/**
 * A picture feed with its first page rendered on the server for the filter
 * in the page URL, read the same way the client reads it.
 */
const PictureFeedData = ({
  variant,
  sameUserMode = false,
  baseFilter = {},
  searchParams,
}: {
  variant: 'home' | 'member';
  sameUserMode?: boolean;
  baseFilter?: PicturesFilter;
  searchParams: Promise<PageSearchParams>;
}) => {
  // All start from the request, so none runs while prerendering.
  const filter = searchParams.then((params): PicturesFilter => ({
    ...parsePicturesFilter(params, feedUrlKeys),
    ...baseFilter,
  }));
  const initialData = filter.then(fetchPictureListPage);
  const flightsims = searchParams
    .then(() => getFlightsimOptions())
    .then(([, sims]) => sims ?? []);
  const airlineNames = filter.then(async ({ airlineIds }) => {
    if (!airlineIds?.length) return [];
    const [, names] = await getPublishedAirlineNames(airlineIds);
    return names ?? [];
  });

  return (
    <Suspense
      fallback={
        <PictureFeedSkeleton variant={variant} sameUserMode={sameUserMode} />
      }
    >
      <PictureFeed
        variant={variant}
        sameUserMode={sameUserMode}
        baseFilter={baseFilter}
        initialData={initialData}
        flightsims={flightsims}
        airlineNames={airlineNames}
      />
    </Suspense>
  );
};

export default PictureFeedData;
