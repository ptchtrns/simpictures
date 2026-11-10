// row: grid-sized icons in a single horizontally scrolling row
// queue: compact rows with the screening status, for screeners
export type ListStyle = 'list' | 'grid' | 'row' | 'queue' | 'highlightVote';

/** The styles a user can pick, the rest are set per list. */
export type PreferredListStyle = 'list' | 'grid';

// Stored in a cookie so the server renders the chosen layout right away.
export const LIST_STYLE_COOKIE = 'pictureListStyle';

export const parseListStyle = (
  value: string | undefined,
): PreferredListStyle => (value === 'list' ? 'list' : 'grid');
