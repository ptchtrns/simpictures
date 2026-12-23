'use client';

import { useCallback, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  parsePicturesFilter,
  picturesFilterId,
  picturesFilterParamNames,
  toPicturesFilterParams,
  type PicturesFilter,
} from '@/schemas/pictureList.schema';
import { usePictureModalKey } from './pictureHistory';
import { listFilter, type PictureListConfig } from './pictureListOptions';

/**
 * Filter of a picture list kept in the page URL, so the list can be shared
 * and reloaded. `base` holds the fields the page fixes, `config` the ones the
 * URL may set and the sorts offered. Changes replace the history entry
 * instead of adding one, and only write the URL, so the list refetches
 * without a server render.
 */
export function usePicturesFilterUrl(
  base: PicturesFilter,
  config: PictureListConfig,
) {
  const keys = config.urlKeys;
  const searchParams = useSearchParams();
  const isModalOpen = usePictureModalKey() !== null;
  const fromUrl = parsePicturesFilter(searchParams, keys);

  // While a picture modal is open the URL is the picture's, the list under it
  // keeps the filter it was opened from.
  const [shown, setShown] = useState(fromUrl);
  if (!isModalOpen && picturesFilterId(shown) !== picturesFilterId(fromUrl)) {
    setShown(fromUrl);
  }
  const filter = listFilter(isModalOpen ? shown : fromUrl, base, config);

  const setFilter = useCallback(
    (next: PicturesFilter) => {
      const params = new URLSearchParams(window.location.search);
      for (const key of keys) params.delete(picturesFilterParamNames[key]);
      // The changed list starts from its first page
      params.delete('page');
      const picked = Object.fromEntries(
        keys.map((key) => [key, next[key]]),
      ) as PicturesFilter;
      toPicturesFilterParams(picked, { omitDefaults: true }).forEach(
        (value, name) => params.append(name, value),
      );
      const query = params.toString();
      window.history.replaceState(
        null,
        '',
        window.location.pathname + (query ? `?${query}` : ''),
      );
    },
    [keys],
  );

  return [filter, setFilter] as const;
}
