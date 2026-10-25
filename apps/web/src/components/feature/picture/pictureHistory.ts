'use client';

import { usePathname, useSelectedLayoutSegments } from 'next/navigation';
import type { PictureKey } from './pictureQueries';

// The picture modal only writes its URL to the browser history. Next.js keeps
// rendering the page under it, so opening a picture makes no server request.

type PictureHistoryState = { pictureOrigin?: string } | null;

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

/** Opens a picture over the current page, or moves to another one in the modal. */
export const openPicture = (href: string) => {
  const pictureOrigin =
    historyState()?.pictureOrigin ??
    window.location.pathname + window.location.search;
  window.history.pushState({ pictureOrigin }, '', href);
};

/** Returns to the page the modal was opened on. */
export const closePicture = (fallback: string) => {
  window.history.pushState(null, '', historyState()?.pictureOrigin ?? fallback);
};
