'use client';

import {
  type ComponentProps,
  Fragment,
  type Key,
  type ReactNode,
  useContext,
  useId,
  useState,
} from 'react';
import Link from 'next/link';
import {
  faChevronDown,
  faChevronUp,
  faCopy,
  faEllipsis,
  faFlag,
  faPen,
  faPenToSquare,
} from '@fortawesome/free-solid-svg-icons';

import BlockElement from '@/components/common/BlockElement';
import { LabelDiv } from '@/components/common/Label';
import { RoundedButtonDiv } from '@/components/common/RoundedButton';
import {
  DropdownMenu,
  DropdownMenuButtonOption,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/common/Dropdown';
import { AuthContext } from '@/components/layout/AuthWrapper';
import { cn } from '@/lib/utils/cn';
import { sessionUserIsActive } from '@/lib/utils/authPredicates';
import { ADDON_LINK_KINDS } from '@/schemas/catalog.schema';
import type { AddonDetails } from '@/db/queries/data';
import ReportModal from '@/components/feature/report/ReportModal';

/*
 * Building blocks of the catalog entry pages (airline, addon, airport, etc.):
 * facts under the header, sections of rows and the More menu.
 */

export const mutedText = 'text-sp-gray-500 dark:text-sp-gray-400';

export const grayLabel =
  'bg-sp-gray-100 dark:bg-sp-gray-800 text-sp-gray-500 dark:text-sp-gray-400 border border-sp-gray-200 dark:border-sp-gray-600';

export const labelOf = <T extends string>(
  options: readonly { value: T; label: string }[],
  value: T,
) => options.find((option) => option.value === value)?.label ?? value;

// Dates are stored as YYYY-MM-DD, shown as DD.MM.YYYY.
export const formatDay = (date: string) => date.split('-').reverse().join('.');

const numberFormat = new Intl.NumberFormat('en-US');

export const formatNumber = (value: number) => numberFormat.format(value);

// A count with its noun, e.g. "1 picture" or "1,480 pictures".
export const formatCount = (count: number, noun: string) =>
  `${formatNumber(count)} ${count === 1 ? noun : `${noun}s`}`;

export const Fact = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <div className="pb-2 pr-6 inline-block align-top">
    <span className={`${mutedText} text-sm`}>{label}</span>
    <span className="block">{children}</span>
  </div>
);

/* Row along a vertical line: caption on the left, list of items on the right. */
export const LineRow = ({
  caption,
  columns,
  children,
}: {
  caption: ReactNode;
  // Lays out the items in columns where there is room
  columns?: boolean;
  children: ReactNode;
}) => (
  <li className="list-none group/line flex flex-col sm:flex-row sm:gap-5">
    <span
      className={`${mutedText} sm:w-44 sm:pb-4 group-last/line:pb-0 shrink-0 break-words tabular-nums`}
    >
      {caption}
    </span>
    <ul
      className={cn(
        'grow min-w-0 pb-4 group-last/line:pb-0 sm:pl-5 sm:border-l border-sp-gray-200 dark:border-sp-gray-600',
        columns && 'columns-3xs gap-x-6',
      )}
    >
      {children}
    </ul>
  </li>
);

export const LineItem = ({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) => (
  <li className={cn('list-none break-words break-inside-avoid', className)}>
    {children}
  </li>
);

/* Section of line rows. */
export const LineSection = ({
  title,
  className,
  children,
  ...rest
}: Omit<ComponentProps<typeof BlockElement>, 'title'> & {
  title: string;
}) => (
  <BlockElement className={cn('p-6', className)} {...rest}>
    <h2 className="text-lg font-bold mb-4">{title}</h2>
    <ul>{children}</ul>
  </BlockElement>
);

export type FactListData = {
  title: string;
  items: { label: string; content: ReactNode }[];
};

/* Titled lists of labelled values side by side, empty ones left out. */
export const FactLists = ({ lists }: { lists: FactListData[] }) => {
  const shown = lists.filter(({ items }) => items.length > 0);
  if (shown.length === 0) return null;

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] gap-x-8 gap-y-4 mt-2 pt-4 border-t border-sp-gray-200 dark:border-sp-gray-600">
      {shown.map(({ title, items }) => (
        <div key={title} className="min-w-0">
          <h2 className="text-base font-bold mb-1">{title}</h2>
          <ul>
            {items.map(({ label, content }, index) => (
              <li key={index} className="list-none break-words">
                <span className={mutedText}>{label}: </span>
                {content}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
};

/*
 * Expand button at the bottom of an entry header, opens the sections above it.
 */
export const ExpandableSections = ({
  label,
  children,
}: {
  // Lowercase name of the content, for screen readers
  label: string;
  children: ReactNode;
}) => {
  const contentId = useId();
  const [open, setOpen] = useState(false);
  const action = open ? 'Collapse' : 'Expand';

  return (
    <div className="mt-4 flex flex-col items-center gap-4">
      {open && (
        <div
          id={contentId}
          className="w-full grid grid-cols-[repeat(auto-fit,minmax(min(100%,28rem),1fr))] gap-4"
        >
          {children}
        </div>
      )}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? contentId : undefined}
        aria-label={`${action} ${label}`}
        onClick={() => setOpen(!open)}
        className="group flex items-center gap-2 cursor-pointer"
      >
        <RoundedButtonDiv icon={open ? faChevronUp : faChevronDown} size="sm" />
        <span className={cn('select-none', mutedText)}>{action}</span>
      </button>
    </div>
  );
};

/* Line section inside an entry header. */
export const InnerLineSection = (
  props: Omit<ComponentProps<typeof LineSection>, 'bgVariant' | 'className'>,
) => (
  <LineSection
    bgVariant="alternative"
    className="min-w-0 p-4 sm:p-6"
    {...props}
  />
);

// Items of a list by label, in the order the labels first appear.
const groupByLabel = (items: FactListData['items']) => {
  const groups = new Map<string, ReactNode[]>();
  items.forEach(({ label, content }) =>
    groups.set(label, [...(groups.get(label) ?? []), content]),
  );
  return [...groups];
};

/* Lists as expandable line sections, one row per label, empty ones left out. */
export const ExpandableFactLists = ({
  label,
  lists,
}: {
  label: string;
  lists: FactListData[];
}) => {
  const shown = lists.filter(({ items }) => items.length > 0);
  if (shown.length === 0) return null;

  return (
    <ExpandableSections label={label}>
      {shown.map(({ title, items }) => (
        <InnerLineSection key={title} title={title}>
          {groupByLabel(items).map(([caption, contents]) => (
            <LineRow key={caption} caption={caption}>
              {contents.map((content, index) => (
                <LineItem key={index}>{content}</LineItem>
              ))}
            </LineRow>
          ))}
        </InnerLineSection>
      ))}
    </ExpandableSections>
  );
};

/* Code shown as a fact, e.g. an ICAO code. */
export const CodeValue = ({ children }: { children: ReactNode }) => (
  <span className="text-lg leading-6 font-bold break-words">{children}</span>
);

// Links between entry pages underline on hover only, as most of them are
// titles that already stand out.
export const EntryLink = ({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) => (
  <Link href={href} className="underline-offset-2 hover:underline">
    {children}
  </Link>
);

// Items rendered by children, separated by commas.
export const CommaList = <T,>({
  items,
  itemKey,
  children,
}: {
  items: readonly T[];
  itemKey: (item: T) => Key;
  children: (item: T) => ReactNode;
}) =>
  items.map((item, index) => (
    <Fragment key={itemKey(item)}>
      {index > 0 && ', '}
      {children(item)}
    </Fragment>
  ));

export const GrayLabel = ({ text }: { text: string }) => (
  <LabelDiv text={text} className={`${grayLabel} mb-0`} />
);

type AddonLinkData = AddonDetails['links'][number];

// Store name shown for a link, its host without www.
const linkHost = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

/* Link to another site, shown by its host. */
export const ExternalLink = ({ url }: { url: string }) => (
  <a
    href={url}
    target="_blank"
    rel="noopener noreferrer nofollow"
    className="underline underline-offset-2"
  >
    {linkHost(url)}
  </a>
);

/* Links of an addon or group by kind, with the simulator they are for. */
export const addonLinkList = (links: AddonLinkData[]): FactListData => ({
  title: 'Links',
  items: ADDON_LINK_KINDS.flatMap(({ value, label }) =>
    links
      .filter(({ kind }) => kind === value)
      .map(({ url, flightsimName }) => ({
        label,
        content: (
          <>
            {url ? <ExternalLink url={url} /> : 'In-sim marketplace'}
            {flightsimName && (
              <span className={mutedText}> ({flightsimName})</span>
            )}
          </>
        ),
      })),
  ),
});

/* More menu of an entry page header, with Copy ID and Edit where possible. */
export const EntryMoreMenu = ({
  entryLabel,
  entryId,
  onEdit,
  reportTarget,
}: {
  // Lowercase entry kind, e.g. "airline"
  entryLabel: string;
  entryId: number;
  onEdit?: () => void;
  // Offers Report and Request a change for entries that take reports
  reportTarget?: 'addon' | 'airline';
}) => {
  const { user } = useContext(AuthContext);
  const [reportMode, setReportMode] = useState<'report' | 'request' | null>(
    null,
  );
  const canReport = !!reportTarget && sessionUserIsActive(user);

  return (
    <>
      {canReport && (
        <ReportModal
          isOpen={reportMode !== null}
          onClose={() => setReportMode(null)}
          mode={reportMode ?? 'report'}
          targetType={reportTarget}
          targetId={entryId}
        />
      )}
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="More options"
          className="flex items-center cursor-pointer group gap-1 shrink-0"
        >
          <RoundedButtonDiv icon={faEllipsis} />
          <span
            className={`hidden sm:block leading-10 select-none px-1 text-sm ${mutedText}`}
          >
            More
          </span>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {onEdit && (
            <DropdownMenuButtonOption
              icon={faPen}
              text={`Edit ${entryLabel}`}
              onClick={onEdit}
            />
          )}
          <DropdownMenuButtonOption
            icon={faCopy}
            text={`Copy ${entryLabel} ID`}
            onClick={() => {
              navigator.clipboard.writeText(entryId.toString());
            }}
          />
          {canReport && (
            <>
              <DropdownMenuButtonOption
                icon={faPenToSquare}
                text="Request a change"
                onClick={() => setReportMode('request')}
              />
              <DropdownMenuButtonOption
                icon={faFlag}
                text="Report"
                onClick={() => setReportMode('report')}
              />
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
};
