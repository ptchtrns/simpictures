'use client';

import { usePathname, useSelectedLayoutSegments } from 'next/navigation';
import type { PicturesFilter } from '@/db/queries/pictures';
import type { PictureKey } from './pictureQueries';

// The picture modal only writes its URL to the browser history. Next.js keeps
// rendering the page under it, so opening a picture makes no server request.
// Each entry keeps the list it was opened from, so going back restores it.

type PictureHistoryState = {
  pictureOrigin?: string;
  pictureList?: PicturesFilter;
} | null;

const historyState = () => window.history.state as PictureHistoryState;

/** Key of the picture in a /picture/... pathname. */
export const pictureKeyFromPath = (pathname: string): PictureKey | null => {
  const preview = pathname.match(/^\/picture\/preview\/([^/]+)$/);
  if (preview) return decodeURIComponent(preview[1]);
  const id = pathname.match(/^\/picture\/(\d+)$/);
  if (id) return Number(id[1]);
  return null;
};

/** Pathname of the page the router rendered, the URL can differ while the modal is open. */
export const useRenderedPathname = () => {
  const segments = useSelectedLayoutSegments();
  return '/' + segments.filter((s) => !s.startsWith('(')).join('/');
};

/** Key of the picture open in the modal, null when no modal is open. */
export const usePictureModalKey = (): PictureKey | null => {
  const pathname = usePathname();
  const renderedPathname = useRenderedPathname();
  if (pathname === renderedPathname) return null;
  return pictureKeyFromPath(pathname);
};

/**
 * List the open picture was opened from, call only while the modal is open.
 * Read during render, it stays current since every modal step changes the URL.
 */
export const pictureListFromHistory = () => historyState()?.pictureList ?? null;

/**
 * Opens a picture over the current page, or moves to another one in the modal.
 * Without a list, moving in the modal keeps the list of the current picture.
 */
export const openPicture = (href: string, list?: PicturesFilter | null) => {
  const state = historyState();
  const isModalOpen = !!state?.pictureOrigin;
  const pictureOrigin = isModalOpen
    ? state.pictureOrigin
    : window.location.pathname + window.location.search;
  const pictureList = list ?? (isModalOpen ? state.pictureList : undefined);
  window.history.pushState({ pictureOrigin, pictureList }, '', href);
};

/** Returns to the page the modal was opened on. */
export const closePicture = (fallback: string) => {
  window.history.pushState(null, '', historyState()?.pictureOrigin ?? fallback);
};
