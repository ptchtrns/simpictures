import { startTransition, useOptimistic } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

/*
 * Filters of a find page, kept in the URL. A change shows at once, before the
 * server responds with its results.
 */
export const useFindFilters = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useOptimistic(searchParams.toString());
  const params = new URLSearchParams(query);

  const setFilter = (name: string, value: string) => {
    const next = new URLSearchParams(query);
    if (value) next.set(name, value);
    else next.delete(name);
    startTransition(() => {
      setQuery(next.toString());
      router.replace(`${pathname}?${next}`, { scroll: false });
    });
  };

  return [(name: string) => params.get(name) ?? '', setFilter] as const;
};
