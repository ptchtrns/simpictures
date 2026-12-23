import type { PictureSummary } from '@/db/queries/data';
import { formatCount } from './entryFormat';

type Counts = { summary: PictureSummary; addonCount?: number };

/*
 * What an entry page has to show, e.g. "Screenshots and Addons", for its
 * title. Empty when there is nothing.
 */
export const entryTopics = ({ summary, addonCount = 0 }: Counts) =>
  [summary.pictureCount > 0 && 'Screenshots', addonCount > 0 && 'Addons']
    .filter(Boolean)
    .join(' and ');

/*
 * Description of an entry page: a sentence about the entry, then how many
 * pictures and addons its page has.
 */
export const entryDescription = (
  about: string,
  { summary, addonCount = 0 }: Counts,
) => {
  const counts = [
    summary.pictureCount > 0 &&
      `${formatCount(summary.pictureCount, 'flight simulator screenshot')} by ${formatCount(summary.contributorCount, 'contributor')}`,
    addonCount > 0 && formatCount(addonCount, 'addon'),
  ]
    .filter(Boolean)
    .join(' and ');
  return counts ? `${about}. ${counts}.` : `${about}.`;
};
