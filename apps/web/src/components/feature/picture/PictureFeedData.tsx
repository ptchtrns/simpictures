import { Suspense } from 'react';
import { fetchPictureListPage } from '@/services/pictures/getPictures.service';
import { getFlightsimOptions } from '@/services/moderation/catalog.service';
import { getPublishedAirlineNames } from '@/services/data/data.service';
import {
  parsePicturesFilter,
  type PicturesFilter,
} from '@/schemas/pictureList.schema';
import { parsePageParam } from '@/lib/utils/pageParam';
import PictureFeed, { PictureFeedSkeleton } from './PictureFeed';
import { feedListConfig, listFilter } from './pictureListOptions';

export type PageSearchParams = Record<string, string | string[] | undefined>;

/**
 * A picture feed with its first page rendered on the server for the filter
 * in the page URL, read the same way the client reads it.
 */
const PictureFeedData = ({
  variant,
  sameUserMode = false,
  baseFilter = {},
  pagePath,
  searchParams,
}: {
  variant: 'home' | 'member';
  sameUserMode?: boolean;
  baseFilter?: PicturesFilter;
  /** URL whose pages the feed continues on, links to them when set. */
  pagePath?: string;
  searchParams: Promise<PageSearchParams>;
}) => {
  const config = feedListConfig(sameUserMode);
  // All start from the request, so none runs while prerendering.
  const filter = searchParams.then((params) =>
    listFilter(parsePicturesFilter(params, config.urlKeys), baseFilter, config),
  );
  const initialData = Promise.all([filter, searchParams]).then(
    ([listed, params]) =>
      fetchPictureListPage(listed, pagePath ? parsePageParam(params) : 1),
  );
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
        pagePath={pagePath}
        initialData={initialData}
        flightsims={flightsims}
        airlineNames={airlineNames}
      />
    </Suspense>
  );
};

export default PictureFeedData;
