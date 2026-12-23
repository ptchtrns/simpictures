import { CC_BY_ND_LICENSE } from '@/schemas/pictureList.schema';

const CC_BY_ND_URL = 'https://creativecommons.org/licenses/by-nd/4.0/';

/*
 * License of a picture. Older pictures without one are treated as the more
 * restrictive choice.
 */
export const pictureLicense = (license: string | null) =>
  license === CC_BY_ND_LICENSE
    ? ({ name: 'CC BY-ND 4.0', url: CC_BY_ND_URL } as const)
    : ({ name: 'All Rights Reserved', url: null } as const);
