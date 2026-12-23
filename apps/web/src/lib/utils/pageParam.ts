import { firstParam, type FindSearchParams } from './findParams';

const MAX_PAGE = 10000;

/* Page of a list in the URL, the first one when missing or invalid. */
export const parsePageParam = ({ page }: FindSearchParams) => {
  const value = Number(firstParam(page) ?? 1);
  return Number.isInteger(value) && value >= 1 && value <= MAX_PAGE ? value : 1;
};
