export type FindSearchParams = Record<string, string | string[] | undefined>;

// Results shown on a find page at most.
export const FIND_LIMIT = 100;

// First value of a search param, null when missing.
export const firstParam = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value) ?? null;

export const parseFindQuery = ({ q }: FindSearchParams) =>
  (firstParam(q) ?? '').trim().slice(0, 255);
