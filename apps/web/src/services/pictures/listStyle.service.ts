import 'server-only';

import { cookies } from 'next/headers';
import {
  LIST_STYLE_COOKIE,
  parseListStyle,
  type PreferredListStyle,
} from '@/lib/utils/listStyle';

export async function getListStyle(): Promise<PreferredListStyle> {
  return parseListStyle((await cookies()).get(LIST_STYLE_COOKIE)?.value);
}
