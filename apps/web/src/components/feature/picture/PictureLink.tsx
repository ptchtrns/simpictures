'use client';

import Link from 'next/link';
import { ComponentProps, createContext, useContext } from 'react';
import type { PicturesFilter } from '@/db/queries/pictures';
import { openPicture } from './pictureHistory';

/** List of the picture links inside, the modal navigates through it. */
export const ModalListContext = createContext<PicturesFilter | null>(null);

type PictureLinkProps = Omit<ComponentProps<typeof Link>, 'href'> & {
  href: string;
};

/** Opens the picture in the modal. Modified clicks open the full page as usual. */
const PictureLink = ({ href, onClick, ...props }: PictureLinkProps) => {
  const list = useContext(ModalListContext);
  return (
    <Link
      href={href}
      prefetch={false}
      scroll={false}
      {...props}
      onClick={(e) => {
        onClick?.(e);
        if (
          e.defaultPrevented ||
          e.button !== 0 ||
          e.metaKey ||
          e.ctrlKey ||
          e.shiftKey ||
          e.altKey
        )
          return;
        e.preventDefault();
        openPicture(href, list);
      }}
    />
  );
};

export default PictureLink;
