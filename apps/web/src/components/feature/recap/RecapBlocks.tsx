import type { CSSProperties, Key, ReactNode } from 'react';
import Image from 'next/image';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { getPictureTitle } from '@simpictures/shared';

import BlockElement from '@/components/common/BlockElement';
import { EntryLink } from '@/components/feature/catalog/EntryBlocks';
import PictureDisplay from '@/components/feature/picture/PictureDisplay';
import PictureLink from '@/components/feature/picture/PictureLink';
import type { RecapPictureRow } from '@/db/queries/recap';
import { cn } from '@/lib/utils/cn';
import { formatCount } from '@/lib/utils/entryFormat';
import { generatePfpWithPreview } from '@/lib/utils/generatePfpWithPreview';
import { blurHashToDataURL } from '@/lib/utils/pixelsToBase64';
import RecapReveal from './RecapReveal';

/* Building blocks of the yearly recap. */

export const mutedText = 'text-sp-gray-500 dark:text-sp-gray-400';

// Room for descenders, which the clipped background would cut off
const gradientText = 'bg-linear-to-b bg-clip-text text-transparent pb-1';
// Light gradient of the text on the blue blocks
export const heroText = cn(gradientText, 'from-white to-sp-gray-300');
const panelGradient =
  'from-sp-gray-700 to-sp-gray-500 dark:from-white dark:to-sp-gray-300';

/* Blue block with the main numbers of a recap. */
export const RecapHero = ({
  icon,
  title,
  text,
  action,
  children,
}: {
  icon: IconDefinition;
  title: ReactNode;
  text?: ReactNode;
  action?: ReactNode;
  // Rows of numbers
  children: ReactNode;
}) => (
  <div className="relative isolate overflow-hidden rounded-xl bg-recap-hero text-sp-gray-200 px-6 py-10 sm:p-12 lg:p-16">
    <FontAwesomeIcon
      aria-hidden="true"
      icon={icon}
      className="absolute -z-1 top-6 lg:top-10 -left-20 text-[10rem] lg:text-[13rem] text-white/7"
    />
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-x-8 gap-y-4 mb-12 lg:mb-16">
      <div className="min-w-0">
        {title}
        {text && <p className="mt-2 text-lg text-balance">{text}</p>}
      </div>
      {action}
    </div>
    <RecapReveal className="flex flex-col gap-10 lg:gap-12">
      {children}
    </RecapReveal>
  </div>
);

export const heroTitle = cn(
  'text-5xl sm:text-6xl lg:text-7xl font-black break-words',
  heroText,
);

export const HeroStats = ({ children }: { children: ReactNode }) => (
  <dl className="flex flex-wrap gap-x-12 2xl:gap-x-16 gap-y-10 recap-stagger">
    {children}
  </dl>
);

export const HeroStat = ({
  emoji,
  label,
  hint,
  compact,
  children,
}: {
  emoji: string;
  label: string;
  hint?: ReactNode;
  // For lists, which take several lines
  compact?: boolean;
  children: ReactNode;
}) => (
  <div className="flex flex-col recap-rise">
    <dt className="text-lg 2xl:text-xl">
      <span aria-hidden="true">{emoji}</span> {label}
    </dt>
    <dd>
      <span
        className={cn(
          'block mt-1 font-black',
          compact
            ? 'max-w-60 text-3xl 2xl:text-4xl leading-tight 2xl:leading-tight'
            : 'text-4xl sm:text-5xl 2xl:text-6xl',
          heroText,
        )}
      >
        {children}
      </span>
      {hint}
    </dd>
  </div>
);

/*
 * Section of the recap with a faded icon behind its title. The title sits in
 * the bottom right corner on wide screens, or above the content when `wide`.
 */
export const RecapPanel = ({
  year,
  icon,
  title,
  text,
  wide,
  children,
}: {
  year: number;
  icon: IconDefinition;
  title: string;
  text?: string;
  wide?: boolean;
  children: ReactNode;
}) => (
  <BlockElement className="relative isolate overflow-hidden px-6 py-8 sm:p-10">
    <FontAwesomeIcon
      aria-hidden="true"
      icon={icon}
      className={cn(
        'absolute -z-1 -right-12 top-4 text-[9rem] text-sp-blue-400/8',
        !wide && 'lg:top-auto lg:bottom-10 lg:text-[16rem]',
      )}
    />
    <p
      aria-hidden="true"
      className={cn('lg:absolute lg:top-6 lg:right-8', mutedText)}
    >
      {year} Recap
    </p>
    <section
      className={cn(
        'flex flex-col gap-8',
        !wide && 'lg:flex-row-reverse lg:items-end lg:gap-10 lg:pt-6',
      )}
    >
      <div className={cn(!wide && 'lg:w-72 lg:shrink-0 lg:text-right')}>
        <h2
          className={cn(
            'text-4xl lg:text-5xl font-black',
            gradientText,
            panelGradient,
          )}
        >
          {title}
        </h2>
        {text && <p className="mt-2 text-balance">{text}</p>}
      </div>
      <RecapReveal className="grow min-w-0">{children}</RecapReveal>
    </section>
  </BlockElement>
);

export type RecapBar = {
  key: Key;
  label: string;
  href: string;
  // Length of the bar, from 0 to 1
  share: number;
  value: ReactNode;
};

/* Bars as long as their share, with the label after them. */
export const RecapBars = ({ bars }: { bars: RecapBar[] }) => (
  <ul className="flex flex-col gap-4 sm:gap-2 recap-stagger">
    {bars.map(({ key, label, href, share, value }) => (
      <li
        key={key}
        className="flex flex-col-reverse sm:flex-row sm:items-center gap-1 sm:gap-6"
      >
        <div
          aria-hidden="true"
          style={{ '--share': share } as CSSProperties}
          className="shrink-0 h-8 sm:h-14 lg:h-16 min-w-1.5 w-[calc(var(--share)*100%)] sm:w-[calc(var(--share)*70%)] rounded-lg bg-linear-to-b from-sp-blue-400 to-[#19aff1] recap-bar"
        />
        <span className="text-lg min-w-0">
          <span className="font-extrabold">
            <EntryLink href={href}>{label}</EntryLink>
          </span>{' '}
          {value}
        </span>
      </li>
    ))}
  </ul>
);

export const MemberName = ({
  member,
  large,
}: {
  member: Pick<
    RecapPictureRow,
    'username' | 'pfp' | 'pfpPreviewHash' | 'pfpStorageVersion'
  >;
  large?: boolean;
}) => (
  <span
    className={cn(
      'inline-flex items-center min-w-0 max-w-full',
      large ? 'gap-4 sm:gap-6' : 'gap-2',
    )}
  >
    <span
      className={cn(
        'relative shrink-0',
        large ? 'size-12 sm:size-14' : 'size-7',
      )}
    >
      <Image
        {...generatePfpWithPreview(
          member.pfp,
          member.pfpPreviewHash,
          member.pfpStorageVersion,
          'small',
        )}
        fill
        alt=""
        className="rounded-full"
      />
    </span>
    <span className="font-extrabold truncate">
      <EntryLink href={`/member/${member.username}`}>
        {member.username}
      </EntryLink>
    </span>
  </span>
);

/* Pictures side by side with their authors and likes. */
export const RecapPictures = ({
  pictures,
  withAuthor,
}: {
  pictures: RecapPictureRow[];
  withAuthor?: boolean;
}) => (
  <ul className="grid md:grid-cols-3 gap-x-6 gap-y-10 recap-stagger">
    {pictures.map((picture) => (
      <li key={picture.id} className="flex flex-col gap-3 recap-rise">
        <PictureLink
          href={`/picture/${picture.id}`}
          className="flex flex-col gap-3 text-lg hover:link-underline"
        >
          <PictureDisplay
            image={picture.image}
            alt={getPictureTitle(picture, { seo: true })}
            aspectRatio="16/9"
            storageVersion={picture.storageVersion}
            previewHash={
              blurHashToDataURL(picture.previewHash ?? undefined) ?? null
            }
            size="small"
          />
          {getPictureTitle(picture)}
        </PictureLink>
        {withAuthor && (
          <span className="flex items-center gap-2 mt-auto">
            by <MemberName member={picture} />
          </span>
        )}
        <span className="text-lg font-extrabold text-sp-blue-400">
          {formatCount(picture.likeCount, 'like')}
        </span>
      </li>
    ))}
  </ul>
);
