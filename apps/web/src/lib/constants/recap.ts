// Years with a recap page, in order. The footer links to the last one.
export const RECAP_YEARS = [2026];

export const LATEST_RECAP_YEAR = Math.max(...RECAP_YEARS);

export const recapPath = (year: number) => `/recap/${year}`;
