import type { ReactNode } from 'react';
import BlockElement from '@/components/common/BlockElement';
import { mutedText } from '@/components/feature/catalog/EntryBlocks';
import { cn } from '@/lib/utils/cn';

/* Building blocks of the screener activity pages. */

export const ActivitySection = ({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
}) => (
  <BlockElement className={cn('flex flex-col gap-4 p-4', className)}>
    <div className="flex flex-col gap-1">
      <h2 className="text-lg font-bold">{title}</h2>
      {description && <p className={mutedText}>{description}</p>}
    </div>
    {children}
  </BlockElement>
);

export const StatGrid = ({ children }: { children: ReactNode }) => (
  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{children}</div>
);

export const StatTile = ({
  label,
  value,
  hint,
}: {
  label: string;
  // Blank values show a dash
  value: ReactNode;
  hint?: ReactNode;
}) => (
  <BlockElement bgVariant="alternative" className="flex flex-col gap-1 p-4">
    <span className={mutedText}>{label}</span>
    <span className="text-2xl font-semibold">
      {value === '' || value === null ? '-' : value}
    </span>
    {hint && <span className={mutedText}>{hint}</span>}
  </BlockElement>
);

// "40% of 12", the share with what it is a share of. Null when blank, as
// DataTable leaves out blank cells.
export const shareOf = (share: string, total: number): ReactNode =>
  share === '' ? null : (
    <>
      {share}
      <span className={mutedText}> of {total}</span>
    </>
  );
