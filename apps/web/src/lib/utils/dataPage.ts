// Rows of the data pages under the entries they are grouped by.
export type DataGroup<T> = {
  key: string | number;
  title: string;
  // Country whose flag and page the title shows, the title being its name
  countryCode?: string;
  // Muted after the title
  note?: string;
  // Entry page of the grouping entry, if it has one
  href?: string;
  rows: T[];
  groups?: DataGroup<T>[];
};

type PagedGroup<T> = Omit<DataGroup<T>, 'groups'> & {
  // On all pages
  rowCount: number;
  // Starts on an earlier page
  continued: boolean;
  groups: PagedGroup<T>[];
};

export type DataPage<T> = {
  page: number;
  pageCount: number;
  groups: PagedGroup<T>[];
};

const DATA_PAGE_SIZE = 50;

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

const countRows = <T>({ rows, groups = [] }: DataGroup<T>): number =>
  rows.length + sum(groups.map(countRows));

// Rows a group takes up on the pages. An empty one counts as a row, so it is
// listed as well.
const countSlots = <T>({ rows, groups = [] }: DataGroup<T>): number =>
  Math.max(1, rows.length + sum(groups.map(countSlots)));

// The part of the groups between two slots, counted from the first group.
const sliceGroups = <T>(
  groups: DataGroup<T>[],
  start: number,
  end: number,
): PagedGroup<T>[] => {
  let offset = 0;
  return groups.flatMap((group) => {
    const from = start - offset;
    const to = end - offset;
    const slots = countSlots(group);
    offset += slots;
    if (from >= slots || to <= 0) return [];
    const { rows, groups: subgroups = [] } = group;
    return [
      {
        ...group,
        rowCount: countRows(group),
        continued: from > 0,
        rows: rows.slice(Math.max(from, 0), to),
        groups: sliceGroups(subgroups, from - rows.length, to - rows.length),
      },
    ];
  });
};

/* One page of grouped rows, the last one for a page past the end. */
export const paginateGroups = <T>(
  groups: DataGroup<T>[],
  requestedPage: number,
): DataPage<T> => {
  const slots = sum(groups.map(countSlots));
  const pageCount = Math.max(1, Math.ceil(slots / DATA_PAGE_SIZE));
  const page = Math.min(requestedPage, pageCount);
  const start = (page - 1) * DATA_PAGE_SIZE;
  return {
    page,
    pageCount,
    groups: sliceGroups(groups, start, start + DATA_PAGE_SIZE),
  };
};
