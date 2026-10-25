'use client';

import Link from 'next/link';
import { ComponentProps } from 'react';
import { openPicture } from './pictureHistory';

type PictureLinkProps = Omit<ComponentProps<typeof Link>, 'href'> & {
  href: string;
};

/** Opens the picture in the modal. Modified clicks open the full page as usual. */
const PictureLink = ({ href, onClick, ...props }: PictureLinkProps) => (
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
      openPicture(href);
    }}
  />
);

export default PictureLink;
