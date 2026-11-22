'use client';

import { useCallback, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  parsePicturesFilter,
  picturesFilterId,
  picturesFilterParamNames,
  toPicturesFilterParams,
  type PicturesFilter,
  type PicturesFilterKey,
} from '@/schemas/pictureList.schema';
import { usePictureModalKey } from './pictureHistory';

/**
 * Filter of a picture list kept in the page URL, so the list can be shared
 * and reloaded. `keys` are the fields the URL may set, `base` the ones the
 * page fixes. Changes replace the history entry instead of adding one, and
 * only write the URL, so the list refetches without a server render.
 */
export function usePicturesFilterUrl(
  base: PicturesFilter,
  keys: readonly PicturesFilterKey[],
) {
  const searchParams = useSearchParams();
  const isModalOpen = usePictureModalKey() !== null;
  const fromUrl = parsePicturesFilter(searchParams, keys);

  // While a picture modal is open the URL is the picture's, the list under it
  // keeps the filter it was opened from.
  const [shown, setShown] = useState(fromUrl);
  if (!isModalOpen && picturesFilterId(shown) !== picturesFilterId(fromUrl)) {
    setShown(fromUrl);
  }
  const filter: PicturesFilter = {
    ...(isModalOpen ? shown : fromUrl),
    ...base,
  };

  const setFilter = useCallback(
    (next: PicturesFilter) => {
      const params = new URLSearchParams(window.location.search);
      for (const key of keys) params.delete(picturesFilterParamNames[key]);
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
