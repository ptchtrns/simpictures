import 'server-only';

import {
  catalogListConfig,
  listFilter,
  type PictureFilterField,
} from '@/components/feature/picture/pictureListOptions';
import type { PageSearchParams } from '@/components/feature/picture/PictureFeedData';
import type { PictureListResponse } from '@/components/feature/picture/pictureQueries';
import type { PictureSummary } from '@/db/queries/data';
import { parsePageParam } from '@/lib/utils/pageParam';
import {
  parsePicturesFilter,
  type PicturesFilter,
} from '@/schemas/pictureList.schema';
import { fetchPictureListPage } from './getPictures.service';

export type EntryPicturesData = {
  /** The entry the pictures belong to, e.g. the airline. */
  baseFilter: PicturesFilter;
  /** Filters the entry fixes without one in `baseFilter`, not offered. */
  impliedFilters?: readonly PictureFilterField[];
  /** URL of the entry page, for links to its pages of pictures. */
  path: string;
  /** First page for the URL's filter, left unawaited so it streams in. */
  initialData?: Promise<PictureListResponse>;
};

/*
 * Pictures of an entry page with their first page rendered on the server, for
 * the filter in the page URL. Read the same way the client reads it.
 */
export function loadEntryPictures({
  summary,
  searchParams,
  ...entry
}: Omit<EntryPicturesData, 'initialData'> & {
  summary: PictureSummary;
  searchParams: Promise<PageSearchParams>;
}): EntryPicturesData {
  if (summary.pictureCount === 0) return entry;

  const { baseFilter, impliedFilters } = entry;
  const config = catalogListConfig(baseFilter, impliedFilters);
  const initialData = searchParams.then((params) =>
    fetchPictureListPage(
      listFilter(
        parsePicturesFilter(params, config.urlKeys),
        { ...baseFilter, status: 'published' },
        config,
      ),
      parsePageParam(params),
    ),
  );
  return { ...entry, initialData };
}
