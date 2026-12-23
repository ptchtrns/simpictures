import {
  generatePfpUrl,
  generatePictureUrl,
  getPictureTitle,
  getRatioInfo,
  type RatioString,
} from '@simpictures/shared';
import type { PostRow } from '@/db/queries/blog';
import type { PictureRow } from '@/db/queries/pictures';
import type { MemberRow } from '@/db/queries/users';
import { absoluteUrl, SITE_DESCRIPTION, SITE_NAME } from './pageMetadata';
import { pictureLicense } from './pictureLicense';
import { pictureDescription } from './pictureText';

/*
 * schema.org data of the public pages, rendered by JsonLd. Google's rich
 * results define which fields matter.
 */

const CONTEXT = 'https://schema.org';

const person = (username: string) => ({
  '@type': 'Person',
  name: username,
  url: absoluteUrl(`/member/${encodeURIComponent(username)}`),
});

const publisher = () => ({
  '@type': 'Organization',
  '@id': absoluteUrl('/#organization'),
  name: SITE_NAME,
  url: absoluteUrl('/'),
  logo: absoluteUrl('/og-logo.png'),
});

export const siteData = () => ({
  '@context': CONTEXT,
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': absoluteUrl('/#website'),
      name: SITE_NAME,
      url: absoluteUrl('/'),
      description: SITE_DESCRIPTION,
      publisher: { '@id': absoluteUrl('/#organization') },
    },
    publisher(),
  ],
});

export type Breadcrumb = { name: string; path: string };

/* Where a page sits on the site, from the home page down to the page itself. */
export const breadcrumbData = (items: Breadcrumb[]) => ({
  '@context': CONTEXT,
  '@type': 'BreadcrumbList',
  itemListElement: [{ name: SITE_NAME, path: '/' }, ...items].map(
    ({ name, path }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: absoluteUrl(path),
    }),
  ),
});

export const pictureData = (picture: PictureRow) => {
  const username = picture.userUsername ?? '';
  const { width, height } = getRatioInfo(picture.aspectRatio as RatioString)
    .sizes.full;
  const url = absoluteUrl(`/picture/${picture.id}`);
  return {
    '@context': CONTEXT,
    '@type': 'ImageObject',
    name: getPictureTitle({ ...picture, username }, { seo: true }),
    description: pictureDescription(picture),
    url,
    contentUrl: generatePictureUrl(
      picture.storageVersion,
      picture.image,
      'full',
    ),
    thumbnailUrl: generatePictureUrl(
      picture.storageVersion,
      picture.image,
      'small',
    ),
    width,
    height,
    uploadDate: new Date(picture.acceptedAt ?? picture.createdAt).toISOString(),
    creator: person(username),
    creditText: `${username} on ${SITE_NAME}`,
    copyrightNotice: `© ${username}`,
    // The terms describe what All Rights Reserved means here
    license: pictureLicense(picture.license).url ?? absoluteUrl('/docs/terms'),
    acquireLicensePage: url,
  };
};

export const blogPostData = (article: PostRow) => ({
  '@context': CONTEXT,
  '@type': 'BlogPosting',
  headline: article.title,
  description: article.summary,
  image: article.imageUrl,
  datePublished: new Date(article.createdAt).toISOString(),
  url: absoluteUrl(`/blog/${article.slug}`),
  author: person(article.authorUsername),
  publisher: publisher(),
});

export const memberData = (member: MemberRow) => ({
  '@context': CONTEXT,
  '@type': 'ProfilePage',
  dateCreated: new Date(member.createdAt).toISOString(),
  mainEntity: {
    ...person(member.username),
    identifier: String(member.id),
    ...(member.quickBio && { description: member.quickBio }),
    ...(member.pfp && {
      image: generatePfpUrl(member.pfp, member.pfpStorageVersion, 'full'),
    }),
  },
});
