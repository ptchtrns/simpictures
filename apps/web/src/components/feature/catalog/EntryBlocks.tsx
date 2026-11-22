'use client';

import {
  Fragment,
  type Key,
  type ReactNode,
  useContext,
  useState,
} from 'react';
import Link from 'next/link';
import {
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
import { sessionUserIsActive } from '@/lib/utils/authPredicates';
import ReportModal from '@/components/feature/report/ReportModal';

/*
 * Building blocks of the catalog entry pages (airline, addon, developer,
 * addon group): facts under the header, sections of rows and the More menu.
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

export const Section = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <BlockElement className="p-6">
    <h2 className="text-lg font-bold mb-2">{title}</h2>
    <ul>{children}</ul>
  </BlockElement>
);

export const Row = ({
  caption,
  title,
  labels,
  details,
}: {
  caption?: string;
  title: ReactNode;
  labels?: ReactNode;
  details: (string | null | undefined)[];
}) => (
  <li className="list-none border-b border-sp-gray-200 dark:border-sp-gray-600 last:border-b-0 py-3 flex flex-col gap-0.5">
    {caption && <span className={mutedText}>{caption}</span>}
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="font-bold break-words">{title}</span>
      {labels}
    </div>
    {details
      .filter((detail) => detail)
      .map((detail) => (
        <span key={detail} className={mutedText}>
          {detail}
        </span>
      ))}
  </li>
);

export const EntryLink = ({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) => (
  <Link href={href} className="underline underline-offset-2">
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

// Store name shown for a link, its host without www.
export const linkHost = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

/* Store, download or official link of an addon or bundle. */
export const AddonLinkRow = ({
  link,
  kindLabel,
}: {
  link: { url: string | null; flightsimName: string | null };
  kindLabel: string;
}) => (
  <Row
    caption={[kindLabel, link.flightsimName].filter(Boolean).join(', ')}
    title={
      link.url ? (
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="underline underline-offset-2"
        >
          {linkHost(link.url)}
        </a>
      ) : (
        'In-sim marketplace'
      )
    }
    details={[]}
  />
);

/* More menu of an entry page header, with Edit and Copy ID. */
export const EntryMoreMenu = ({
  entryLabel,
  entryId,
  onEdit,
  reportTarget,
}: {
  // Lowercase entry kind, e.g. "airline"
  entryLabel: string;
  entryId: number;
  onEdit: () => void;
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
          <DropdownMenuButtonOption
            icon={faPen}
            text={`Edit ${entryLabel}`}
            onClick={onEdit}
          />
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
