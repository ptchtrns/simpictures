'use client';

import Link from 'next/link';
import {
  faChevronLeft,
  faChevronRight,
  type IconDefinition,
} from '@fortawesome/free-solid-svg-icons';

import { RoundedButton, RoundedButtonLink } from './RoundedButton';
import { cn } from '@/lib/utils/cn';

// First, last and the pages around the current one, null for a gap.
const shownPages = (page: number, pageCount: number) => {
  const pages = [...new Set([1, page - 1, page, page + 1, pageCount])].filter(
    (shown) => shown >= 1 && shown <= pageCount,
  );
  return pages.flatMap((shown, index) => {
    const skipped = index > 0 ? shown - pages[index - 1] - 1 : 0;
    // A gap of one page is as wide as the page itself
    if (skipped === 1) return [shown - 1, shown];
    return skipped > 1 ? [null, shown] : [shown];
  });
};

const StepButton = ({
  label,
  icon,
  href,
}: {
  label: string;
  icon: IconDefinition;
  // Disabled without one
  href?: string;
}) =>
  href ? (
    <RoundedButtonLink href={href} icon={icon} aria-label={label} contrast />
  ) : (
    <RoundedButton icon={icon} aria-label={label} contrast disabled />
  );

/* Numbered page links, left out for a single page. */
const Pagination = ({
  page,
  pageCount,
  hrefOf,
}: {
  page: number;
  pageCount: number;
  hrefOf: (page: number) => string;
}) => {
  if (pageCount <= 1) return null;

  return (
    <nav
      aria-label="Pages"
      className="flex flex-wrap items-center justify-center gap-1"
    >
      <StepButton
        label="Previous page"
        icon={faChevronLeft}
        href={page > 1 ? hrefOf(page - 1) : undefined}
      />
      {shownPages(page, pageCount).map((shown, index) =>
        shown === null ? (
          <span
            key={`gap-${index}`}
            aria-hidden="true"
            className="px-1 text-sp-gray-500 dark:text-sp-gray-400"
          >
            …
          </span>
        ) : (
          <Link
            key={shown}
            href={hrefOf(shown)}
            aria-label={`Page ${shown}`}
            aria-current={shown === page ? 'page' : undefined}
            className={cn(
              'min-w-9.75 px-2 leading-9.75 rounded-full text-center tabular-nums',
              shown === page
                ? 'bg-sp-blue-400 text-white'
                : 'text-sp-gray-500 dark:text-sp-gray-400 hover:text-sp-gray-900 dark:hover:text-sp-gray-300',
            )}
          >
            {shown}
          </Link>
        ),
      )}
      <StepButton
        label="Next page"
        icon={faChevronRight}
        href={page < pageCount ? hrefOf(page + 1) : undefined}
      />
    </nav>
  );
};

export default Pagination;
