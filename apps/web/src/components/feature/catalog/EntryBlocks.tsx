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
  faArrowUpRightFromSquare,
  faCopy,
  faEllipsis,
  faFlag,
  faPen,
  faPenToSquare,
} from '@fortawesome/free-solid-svg-icons';

import { Button } from '@/components/common/Button';
import { LabelDiv } from '@/components/common/Label';
import { RoundedButtonDiv } from '@/components/common/RoundedButton';
import {
  DropdownMenu,
  DropdownMenuButtonOption,
  DropdownMenuContent,
  DropdownMenuLinkOption,
  DropdownMenuTrigger,
} from '@/components/common/Dropdown';
import { AuthContext } from '@/components/layout/AuthWrapper';
import {
  sessionUserIsActive,
  sessionUserIsDatabaseManager,
} from '@/lib/utils/authPredicates';
import ReportModal from '@/components/feature/report/ReportModal';
import type { ReportTargetType } from '@/schemas/report.schema';

/*
 * Building blocks of the catalog entry pages (airline, addon, airport, etc.):
 * facts under the header, links and the More menu.
 */

export { formatCount, formatNumber, labelOf } from '@/lib/utils/entryFormat';

export const mutedText = 'text-sp-gray-500 dark:text-sp-gray-400';

export const grayLabel =
  'bg-sp-gray-100 dark:bg-sp-gray-800 text-sp-gray-500 dark:text-sp-gray-400 border border-sp-gray-200 dark:border-sp-gray-600';

// Dates are stored as YYYY-MM-DD, shown as DD.MM.YYYY.
export const formatDay = (date: string) => date.split('-').reverse().join('.');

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

/* Code shown as a fact, e.g. an ICAO code. */
export const CodeValue = ({ children }: { children: ReactNode }) => (
  <span className="text-lg leading-6 font-bold break-words">{children}</span>
);

// Links between entry pages underline on hover only, as most of them are
// titles that already stand out.
export const EntryLink = ({
  href,
  title,
  children,
}: {
  href: string;
  // Shown on hover, e.g. the name of an airport linked by its code
  title?: string;
  children: ReactNode;
}) => (
  <Link href={href} title={title} className="hover:link-underline">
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

// Site name shown for a link, its host without www.
export const linkHost = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

/* Button opening a link to another site, for the link tables. */
export const OpenLinkButton = ({ url }: { url: string }) => (
  <Button
    href={url}
    text="Open"
    icon={faArrowUpRightFromSquare}
    variant="blue"
    isExternal
    nofollow
  />
);

/* More menu of an entry page header: Edit, Copy ID and reports. */
export const EntryMoreMenu = ({
  entryLabel,
  entryId,
  onEdit,
  reportTarget,
}: {
  // Lowercase entry kind, e.g. "airline"
  entryLabel: string;
  entryId: number;
  // Offered to database managers
  onEdit?: () => void;
  // Offers Report and Request a change for entries that take reports
  reportTarget?: Extract<ReportTargetType, 'addon' | 'airline' | 'developer'>;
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
          {onEdit && sessionUserIsDatabaseManager(user) && (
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
          {reportTarget && !user && (
            <DropdownMenuLinkOption
              icon={faPenToSquare}
              text="Sign in to request a change"
              href="/auth/"
            />
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
};
