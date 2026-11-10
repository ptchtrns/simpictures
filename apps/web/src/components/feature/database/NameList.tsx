import Link from 'next/link';

import type { IndexGroup, IndexItem } from '@/services/data/data.service';

const Empty = () => (
  <p className="text-sp-gray-500 dark:text-sp-gray-400">Nothing here yet</p>
);

/* Entry names linking to `${hrefBase}/${id}`, in columns on wider screens. */
export const NameList = ({
  items,
  hrefBase,
}: {
  items: IndexItem[];
  hrefBase: string;
}) =>
  items.length === 0 ? (
    <Empty />
  ) : (
    <ul className="sm:columns-2 lg:columns-3 gap-6">
      {items.map(({ id, name }) => (
        <li key={id} className="break-inside-avoid py-0.5">
          <Link
            href={`${hrefBase}/${id}`}
            className="hover:underline underline-offset-2"
          >
            {name}
          </Link>
        </li>
      ))}
    </ul>
  );

/* NameList per group under its title. */
export const GroupedNameList = ({
  groups,
  hrefBase,
}: {
  groups: IndexGroup[];
  hrefBase: string;
}) =>
  groups.length === 0 ? (
    <Empty />
  ) : (
    groups.map((group) => (
      <section key={group.key} className="flex flex-col gap-2">
        <h2 className="text-lg font-bold break-words">
          {group.href ? (
            <Link
              href={group.href}
              className="hover:underline underline-offset-2"
            >
              {group.title}
            </Link>
          ) : (
            group.title
          )}
        </h2>
        <NameList items={group.items} hrefBase={hrefBase} />
      </section>
    ))
  );
