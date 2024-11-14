/**
 * This is the page for a member
 *
 */

import type { Metadata } from "next";

import { getUser } from "@/app/actions/user/getUser";
import { redirect } from "next/navigation";
import NoUser from "./NoUser";
import ListPictures from "../../components/picture/ListPictures";
import {
  getBannerUrlByUuid,
  isBannerColor,
  pfpWithPreview,
} from "@/lib/profileImages";
import Image from "next/image";
import { blurHashToDataURL } from "@/lib/pixelsToBase64";
import { RoundedButtonLink } from "@/app/components/styledComponents/RoundedButton";
import { faPen } from "@fortawesome/free-solid-svg-icons";
import { displayDate } from "@/lib/displayDate";
import ReadMore from "@/app/components/ReadMore";
import { Interweave } from "interweave";
import { polyfill } from "interweave-ssr";
import { MemberLinkButton } from "./MemberClientComponents";
import { internal_checkAuth } from "@/lib/internalCheckAuth";
import CheckAuth from "@/lib/types/CheckAuth";

polyfill(); // used to make interweave work on server side. do not remove

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const username: string = (await params).username;

  let userObject;

  const user: CheckAuth | null = await internal_checkAuth();
  if (!user && !username) {
    // if no user and no username in url
    return {
      title: "No such user found",
    };
  }
  if (username) {
    // if there is a username however, get a user
    const result = await getUser(username, "username");
    userObject = result ? JSON.parse(result) : null;
  }
  if (!userObject || userObject.status === "banned") {
    // if there is not such user or user is banned, show no user
    return {
      title: "No such user found",
    };
  }

  return {
    title: userObject.username,
    description: userObject.description,
    openGraph: {
      type: "profile",
      images: [
        ...(userObject.pfp
          ? [
              {
                url: `https://d857qi8ux23to.cloudfront.net/${userObject.pfp}.jpg`,
                type: "image/jpeg",
                width: 300,
                height: 300,
                alt: `${userObject.username} profile picture`,
              },
            ]
          : []),
      ],
      username: userObject.username,
      title: userObject.username,
      description: userObject.description,
      url: "https://app.simpictures.com/member/" + userObject.username, // Replace with the actual URL
      siteName: "SimPictures",
      locale: "en_US",
    },
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const username: string = (await params).username;

  let sameUserMode: boolean;

  const user: CheckAuth | null = await internal_checkAuth();
  if (!user && !username) {
    // if no user and no username in url
    return (
      <div className="">
        <NoUser />
      </div>
    );
  }
  if (user && !username) {
    // if there is user and no username in url, redirect the user
    return redirect("/member/" + user.username);
  }
  const result = await getUser(username, "username");
  const userObject = result ? JSON.parse(result) : null;
  if (!userObject || userObject.status === "banned") {
    // if there is not such user or user is banned, show no user
    return (
      <div className="">
        <NoUser />
      </div>
    );
  }
  if (user && userObject.username === user.username) {
    // check if user is the same as the one signed in
    sameUserMode = true;
  } else {
    sameUserMode = false;
  }

  const filter = { user_id: userObject.id };

  return (
    <div className="">
      {/* <MemberData user={JSON.stringify(userObject)} sameUserMode={sameUserMode} /> */}
      <div className="block-element with-border mb-6">
        <div className="relative z-[0]">
          <div className="relative">
            <div
              className={`w-full aspect-[2.5/1] bg-cover bg-center relative rounded-[11px] overflow-hidden`}
              style={
                isBannerColor(userObject.banner)
                  ? { backgroundColor: userObject.banner }
                  : undefined
              }
            >
              <div
                className={`absolute inset-0 bg-gradient-to-t z-[2] ${isBannerColor(userObject.banner) ? "from-black/20" : "from-black/30"} via-transparent`}
              ></div>
              {!isBannerColor(userObject.banner) && (
                <Image
                  fill
                  src={getBannerUrlByUuid(userObject.banner)}
                  alt="User's banner"
                  {...(userObject.banner_preview_hash && {
                    placeholder: "blur",
                    blurDataURL: blurHashToDataURL(
                      userObject.banner_preview_hash,
                    ),
                  })}
                />
              )}
            </div>
            <div className="absolute bottom-[-50px] flex items-center text-white w-full px-8 z-[5]">
              <div className="w-[125px] h-[125px] lg:w-[200px] lg:h-[200px] relative inline-block align-top mx-auto lg:ml-0 lg:mr-6">
                <Image
                  {...pfpWithPreview(
                    userObject.pfp,
                    userObject.pfp_preview_hash,
                  )}
                  fill
                  alt="profile picture"
                  quality={100}
                  className="border-8 border-white dark:border-bw1 rounded-full"
                />
              </div>
              <div className="mr-auto lg:inline-block hidden">
                <h1 className="text-3xl font-bold mb-1">
                  {userObject.username}
                </h1>
                <span className="block">{userObject.quick_bio}</span>
              </div>
              {/*             <div className="hidden xl:inline-block">
                <div className="inline-block text-center w-24">
                  <span className="block text-2xl font-extrabold">4</span>
                  <span className="block">Followers</span>
                </div>
                <div className="inline-block text-center w-24">
                  <span className="block text-2xl font-extrabold">4</span>
                  <span className="block">Following</span>
                </div>
                <div className="inline-block text-center w-24">
                  <span className="block text-2xl font-extrabold">4</span>
                  <span className="block">Posts</span>
                </div>
              </div> */}
            </div>
          </div>
          <div className="px-3 sm:px-6 py-2 relative z-[5] text-right w-full">
            {!sameUserMode && (
              <div className="hidden xl:inline-block relative w-auto text-left align-top">
                {/*                 <FontAwesomeIcon
                  icon={faPlus}
                  className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  color="white"
                />
                <Link href="/auth/sign-up/" className="btn btn-blue w-full">
                  Follow
                </Link> */}
              </div>
            )}
            {sameUserMode && (
              <div className="w-10 ml-2 text-center text-sm inline-flex flex-col gap-1">
                <RoundedButtonLink icon={faPen} href="/settings" />
                <span className="text-xs w-10 text-color-secondary align-middle">
                  Edit
                </span>
              </div>
            )}
            <div className="w-10 ml-2 text-center text-sm inline-flex flex-col gap-1">
              <MemberLinkButton />
              <span className="text-xs w-10 text-color-secondary align-middle">
                URL
              </span>
            </div>
            {/*             <div className="inline-block relative w-auto text-left align-top">
              <RoundedButton icon={faEllipsis} onClick={() => setDropDownMenu(!dropDownMenu)} className="ml-3" />
              <StyledDropwdownMenu showMenu={dropDownMenu} setShowMenu={setDropDownMenu}>
                { sameUserMode && (
                  <StyledDropdownMenuLinkOption showMenu={dropDownMenu} setShowMenu={setDropDownMenu} href="/settings/profile" icon={faPen} text="Edit profile" className="md:hidden" />
                )}
              </StyledDropwdownMenu>
            </div> */}
          </div>
          {/* Mobile version divs */}
          <div className="md:mt-0 px-6 sm:px-12 pb-4 xl:pr-[15%]">
            <div className="inline-block align-top w-full">
              <div className="block lg:hidden pb-3 text-center">
                <h1 className="text-3xl font-bold mb-1">
                  {userObject.username}
                </h1>
                <span className="block">{userObject.quick_bio}</span>
              </div>
              {/*               <div className="xl:hidden flex justify-center pb-6">
                <div className="inline-block text-center w-24">
                  <span className="block text-2xl font-extrabold">4</span>
                  <span className="block">Followers</span>
                </div>
                <div className="inline-block text-center w-24">
                  <span className="block text-2xl font-extrabold">4</span>
                  <span className="block">Following</span>
                </div>
                <div className="inline-block text-center w-24">
                  <span className="block text-2xl font-extrabold">4</span>
                  <span className="block">Posts</span>
                </div>
              </div> */}
              {sameUserMode ? (
                ""
              ) : (
                <div className="text-center">
                  {/*                   <div className="inline-block xl:hidden relative w-auto text-left align-top mb-6">
                    <FontAwesomeIcon
                      icon={faPlus}
                      className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                      color="white"
                    />
                    <Link href="/auth/sign-up/" className="btn btn-blue w-full">
                      Follow
                    </Link>
                  </div> */}
                </div>
              )}
              {/* Mobile version divs END */}
              {userObject.bio && (
                <div className="pb-4">
                  <span className="text-color-secondary text-sm">Bio</span>
                  <div style={{ whiteSpace: "pre-wrap" }}>
                    <ReadMore maxLines={4}>
                      <Interweave
                        content={userObject.bio as string}
                        className="text-md mt-1"
                        noHtml
                      />
                    </ReadMore>
                  </div>
                </div>
              )}
              <div className="pb-2 pr-6 inline-block">
                <span className="text-color-secondary text-sm">
                  Member since
                </span>
                <br />
                <span>{displayDate(new Date(userObject.created_at))}</span>
              </div>
              {userObject.home_airport_icao ? (
                <div className="pb-2 pr-6 inline-block">
                  <span className="text-color-secondary text-sm">Based in</span>
                  <br />
                  <span>{userObject.home_airport_icao}</span>
                </div>
              ) : (
                ""
              )}
            </div>
          </div>
        </div>
      </div>
      <ListPictures filter={JSON.stringify(filter)} isPublished="all" />
    </div>
  );
}
