import type { Metadata } from 'next';

import { getUserData } from '@/app/api/v1/member/getUserData';
import { notFound, redirect } from 'next/navigation';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { sessionUserIsScreener } from '@/lib/utils/authPredicates';
import MemberPage from '@/components/feature/member/MemberPage';
import type { PageSearchParams } from '@/components/feature/picture/PictureFeedData';
import { USER_ROLE, generatePfpUrl } from '@simpictures/shared';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata | null> {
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

  return {
    title: userObject.username,
    description: userObject.quickBio,
    keywords: [
      userObject.username,
      'profile',
      userObject.quickBio,
      userObject.homeAirportIcao ?? '',
    ],
    openGraph: {
      type: 'profile',
      images: [
        ...(userObject.pfp
          ? [
              {
                url: generatePfpUrl(
                  userObject.pfp,
                  userObject.pfpStorageVersion,
                  'full',
                ),
                type: 'image/jpeg',
                width: 300,
                height: 300,
                alt: `${userObject.username} profile picture`,
              },
            ]
          : []),
      ],
      username: userObject.username,
      title: userObject.username,
      description: userObject.quickBio,
      url: 'https://simpictures.com/member/' + userObject.username, // Replace with the actual URL
      siteName: 'SimPictures',
      locale: 'en_US',
    },
  };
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
    <MemberPage
      userObject={userObject}
      sameUserMode={sameUserMode}
      searchParams={searchParams}
    />
  );
};

export default Page;
