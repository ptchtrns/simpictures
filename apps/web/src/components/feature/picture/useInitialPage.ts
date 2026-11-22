'use client';

import { useState } from 'react';
import {
  picturesFilterId,
  type PicturesFilter,
} from '@/schemas/pictureList.schema';

/**
 * The server-rendered first page while the list shows the filter it was
 * rendered for. Dropped for good once the filter changes, as coming back
 * later would otherwise revive it as fresh after its cache entry is gone.
 */
export function useInitialPage<T>(filter: PicturesFilter, initialPage: T) {
  const filterId = picturesFilterId(filter);
  const [initialFilterId] = useState(filterId);
  const [hasSwitched, setHasSwitched] = useState(false);
  const isSwitched = hasSwitched || filterId !== initialFilterId;
  if (isSwitched && !hasSwitched) setHasSwitched(true);
  return isSwitched ? undefined : initialPage;
}
