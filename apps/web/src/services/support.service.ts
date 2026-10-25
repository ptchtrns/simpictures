import 'server-only';
import { cacheLife } from 'next/cache';
import { selectSiteTotals } from '@/db/queries/data';
import { selectUnbannedUserCount } from '@/db/queries/users';

export const getSiteStats = async () => {
  'use cache';
  cacheLife('days');

  const [totals, users] = await Promise.all([
    selectSiteTotals(),
    selectUnbannedUserCount(),
  ]);
  return { ...totals, users };
};
