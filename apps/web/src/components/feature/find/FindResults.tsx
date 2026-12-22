import { Fragment, type Key, type ReactNode, Suspense } from 'react';

import SkeletonElement from '@/components/common/SkeletonElement';

const layouts = {
  entries: {
    grid: 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4',
    skeleton: 'h-32',
  },
  members: {
    grid: 'flex flex-col xl:grid xl:grid-cols-4 gap-4',
    skeleton: 'h-40 xl:h-[320px]',
  },
};

type Layout = keyof typeof layouts;

type Props<T> = {
  // Plural entry kind, e.g. "airlines"
  noun: string;
  layout?: Layout;
  load: () => Promise<readonly [unknown, T[] | null]>;
  entryKey: (entry: T) => Key;
  // Card of an entry
  children: (entry: T) => ReactNode;
};

const Message = ({ children }: { children: ReactNode }) => (
  <p className="text-sp-gray-500 dark:text-sp-gray-400">{children}</p>
);

export const FindResultsSkeleton = ({
  layout = 'entries',
}: {
  layout?: Layout;
}) => (
  <div className={layouts[layout].grid}>
    {Array.from({ length: 20 }).map((_, index) => (
      <SkeletonElement key={index} className={layouts[layout].skeleton} />
    ))}
  </div>
);

const LoadedResults = async <T,>({
  noun,
  layout = 'entries',
  load,
  entryKey,
  children,
}: Props<T>) => {
  const [, entries] = await load();
  if (!entries?.length) return <Message>No {noun} found.</Message>;

  return (
    <div className={layouts[layout].grid}>
      {entries.map((entry) => (
        <Fragment key={entryKey(entry)}>{children(entry)}</Fragment>
      ))}
    </div>
  );
};

/* Results of a find page, streamed in after their skeleton. */
const FindResults = <T,>({
  searchKey,
  ...props
}: Props<T> & {
  // Tells searches apart so each shows the skeleton, empty for no search
  searchKey: string;
}) => {
  if (!searchKey)
    return <Message>Type in the search bar to find {props.noun}.</Message>;

  return (
    <Suspense
      key={searchKey}
      fallback={<FindResultsSkeleton layout={props.layout} />}
    >
      <LoadedResults {...props} />
    </Suspense>
  );
};

export default FindResults;
