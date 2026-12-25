// Years with a recap page, in order. The footer links to the last one.
export const RECAP_YEARS = [2026];

export const LATEST_RECAP_YEAR = Math.max(...RECAP_YEARS);

// Year of a URL parameter, undefined without a recap
export const findRecapYear = (param: string) =>
  RECAP_YEARS.find((year) => String(year) === param);

export const recapPath = (year: number) => `/recap/${year}`;
