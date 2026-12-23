import type { Metadata } from 'next';

import { getUserData } from '@/app/api/v1/member/getUserData';
import { notFound, redirect } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsScreener } from '@/lib/utils/authPredicates';
import MemberPage from '@/components/feature/member/MemberPage';
import type { PageSearchParams } from '@/components/feature/picture/PictureFeedData';
import JsonLd from '@/components/common/JsonLd';
import { formatCount } from '@/lib/utils/entryFormat';
import { pageMetadata } from '@/lib/utils/pageMetadata';
import { parsePageParam } from '@/lib/utils/pageParam';
import { breadcrumbData, memberData } from '@/lib/utils/structuredData';
import { existingPage } from '@/services/pictures/getPictures.service';
import { USER_ROLE, generatePfpUrl } from '@simpictures/shared';

const memberPath = (username: string) =>
  `/member/${encodeURIComponent(username)}`;

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ username: string }>;
  searchParams: Promise<PageSearchParams>;
}): Promise<Metadata> {
  const username: string = (await params).username;

  let userObject;

  const user = await getSessionUser();
  if (!user && !username) {
    // if no user and no username in url
    return {
      title: 'User not found',
    };
  }
  if (username) {
    // if there is a username however, get a user
    userObject = await getUserData({ username });
  }
  if (
    !userObject ||
    userObject.roles.some((role) => role.name === USER_ROLE.BANNED)
  ) {
    // if there is not such user or user is banned, show no user
    return {
      title: 'User not found',
    };
  }

  const pictureCount = userObject.acceptedPhotosCount;
  return pageMetadata({
    title: `${userObject.username}, Flight Simulator Screenshots`,
    description: [
      pictureCount > 0
        ? `${formatCount(pictureCount, 'flight simulator screenshot')} by ${userObject.username}.`
        : `${userObject.username} on SimPictures.`,
      userObject.quickBio,
    ]
      .filter(Boolean)
      .join(' '),
    path: memberPath(userObject.username),
    page: existingPage(parsePageParam(await searchParams), pictureCount),
    image: userObject.pfp
      ? {
          url: generatePfpUrl(
            userObject.pfp,
            userObject.pfpStorageVersion,
            'full',
          ),
          width: 300,
          height: 300,
          alt: `${userObject.username} profile picture`,
        }
      : undefined,
    index: pictureCount > 0,
    openGraph: { type: 'profile', username: userObject.username },
  });
}

const Page = async ({
  params,
  searchParams,
}: {
  params: Promise<{ username: string }>;
  searchParams: Promise<PageSearchParams>;
}) => {
  const { username } = await params;

  let sameUserMode: boolean;

  const user = await getSessionUser();
  if (!user && !username) {
    // if no user and no username in url
    notFound();
  }
  if (user && !username) {
    // if there is user and no username in url, redirect the user
    redirect('/member/' + user.username);
  }
  const userObject = await getUserData({ username });

  if (
    !userObject ||
    userObject.roles.some((role) => role.name === USER_ROLE.BANNED)
  ) {
    // if there is not such user or user is banned, show no user
    notFound();
  }
  if (
    user &&
    (userObject.username === user.username || sessionUserIsScreener(user))
  ) {
    // check if user is the same as the one signed in
    sameUserMode = true;
  } else {
    sameUserMode = false;
  }

  return (
    <>
      <JsonLd data={memberData(userObject)} />
      <JsonLd
        data={breadcrumbData([
          {
            name: userObject.username,
            path: memberPath(userObject.username),
          },
        ])}
      />
      <MemberPage
        userObject={userObject}
        sameUserMode={sameUserMode}
        searchParams={searchParams}
      />
    </>
  );
};

export default Page;
