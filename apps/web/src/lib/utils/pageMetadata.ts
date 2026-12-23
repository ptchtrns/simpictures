import type { Metadata } from 'next';

export const SITE_NAME = 'SimPictures';
export const SITE_DESCRIPTION =
  'Flight simulator screenshots from Microsoft Flight Simulator, X-Plane, Prepar3D and DCS World. Browse pictures by aircraft, airport, airline and addon, and share your own.';

// Site origin without a trailing slash
const BASE_URL = (
  process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000'
).replace(/\/+$/, '');

export const absoluteUrl = (path: string) => `${BASE_URL}${path}`;

/* Kept out of search results, its links are still followed. */
export const NO_INDEX = {
  index: false,
  follow: true,
} as const satisfies Metadata['robots'];

/* Metadata of the root layouts, the default for every page under them. */
export const rootMetadata = (defaultTitle: string): Metadata => ({
  metadataBase: new URL(BASE_URL),
  title: { template: `%s - ${SITE_NAME}`, default: defaultTitle },
  description: SITE_DESCRIPTION,
  robots: { 'max-image-preview': 'large' },
});

export type PreviewImage = {
  url: string;
  width?: number;
  height?: number;
  alt?: string;
};

const DEFAULT_IMAGE: PreviewImage = {
  url: '/og-image.png',
  width: 1200,
  height: 630,
  alt: 'SimPictures, flight simulator screenshots',
};

/* Path of a page of a list, the first one has no parameter. */
export const pagePath = (path: string, page: number) =>
  page > 1 ? `${path}?page=${page}` : path;

/*
 * Metadata of a public page: title, description, canonical URL and social
 * preview. Open Graph fields are not merged with the layout's, so they are
 * always set in full.
 */
export const pageMetadata = ({
  title,
  absoluteTitle = false,
  description = SITE_DESCRIPTION,
  path,
  page = 1,
  image = DEFAULT_IMAGE,
  index = true,
  openGraph,
}: {
  title: string;
  // Leaves out the site name after the title
  absoluteTitle?: boolean;
  description?: string;
  // Main spelling of the URL, without filters
  path: string;
  // Page of the list the page shows
  page?: number;
  image?: PreviewImage;
  index?: boolean;
  openGraph?: Metadata['openGraph'];
}): Metadata => {
  const fullTitle = page > 1 ? `${title}, page ${page}` : title;
  const url = pagePath(path, page);
  return {
    title: absoluteTitle ? { absolute: fullTitle } : fullTitle,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      locale: 'en_US',
      title: fullTitle,
      description,
      url,
      images: [image],
      ...openGraph,
    },
    ...(!index && { robots: NO_INDEX }),
  };
};
