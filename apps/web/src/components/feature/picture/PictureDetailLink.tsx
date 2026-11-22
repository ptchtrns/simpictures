import Link from 'next/link';
import type { ReactNode } from 'react';
import type { PicturesFilter } from '@/schemas/pictureList.schema';
import { cn } from '@/lib/utils/cn';
import { pictureListHref } from './pictureListOptions';

/** A picture detail linking to the other pictures that share it. */
const PictureDetailLink = ({
  filter,
  label,
  className,
  children,
}: {
  filter: PicturesFilter;
  /** Accessible name, containing the visible text, e.g. "Pictures at EFHK". */
  label: string;
  className?: string;
  children: ReactNode;
}) => (
  <Link
    href={pictureListHref(filter)}
    prefetch={false}
    aria-label={label}
    title={label}
    className={cn(
      'underline decoration-dotted decoration-1 underline-offset-4 decoration-sp-gray-400 hover:text-sp-blue-400 hover:decoration-sp-blue-400',
      className,
    )}
  >
    {children}
  </Link>
);

export default PictureDetailLink;
