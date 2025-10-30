/**
 * This is the page for a member
 *
 */

import type { Metadata } from "next";

import { getUserData } from "@/app/api/v1/member/getUserData";
import { notFound, redirect } from "next/navigation";
import { internal_checkAuth } from "@/lib/internalCheckAuth";
import CheckAuth from "@/lib/types/CheckAuth";
import Member from "./Member";
import { Suspense } from "react";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata | null> {
  const username: string = (await params).username;

  let userObject;

  const user: CheckAuth | null = await internal_checkAuth();
  if (!user && !username) {
    // if no user and no username in url
    return {
      title: "User not found",
    };
  }
  if (username) {
    // if there is a username however, get a user
    userObject = await getUserData(username, "username");
  }
  if (!userObject || userObject.status === "banned") {
    // if there is not such user or user is banned, show no user
    return {
      title: "User not found",
    };
  }

  return {
    title: userObject.username,
    description: userObject.quick_bio,
    keywords: [
      userObject.username,
      "profile",
      userObject.quick_bio,
      userObject.home_airport_icao,
    ],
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
      description: userObject.quick_bio,
      url: "https://simpictures.com/member/" + userObject.username, // Replace with the actual URL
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
  return (
    <Suspense fallback={<MemberSkeleton />}>
      <MemberGate params={params} />
    </Suspense>
  )
}

const MemberGate = async ({ params }: { params: Promise<{ username: string }> }) => {
  const { username } = await params;

  let sameUserMode: boolean;

  const user: CheckAuth | null = await internal_checkAuth();
  if (!user && !username) {
    // if no user and no username in url
    notFound();
  }
  if (user && !username) {
    // if there is user and no username in url, redirect the user
    redirect("/member/" + user.username);
  }
  const userObject = await getUserData(username, "username");

  if (!userObject || userObject.status === "banned") {
    // if there is not such user or user is banned, show no user
    notFound();
  }
  if (user && userObject.username === user.username) {
    // check if user is the same as the one signed in
    sameUserMode = true;
  } else {
    sameUserMode = false;
  }

  return (
    <Member userObject={userObject} sameUserMode={sameUserMode} />
  );
}

const MemberSkeleton = () => {
  return (
    <div className="block-element with-border">
      <div className="relative">
        <div
          className={`w-full aspect-[2.5/1] bg-cover bg-center relative rounded-[11px] overflow-hidden background-color-secondary`}
        >
          <div
            className={`absolute inset-0 bg-gradient-to-t z-[2] from-black/20 via-transparent`}
          ></div>
        </div>
        <div className="absolute bottom-[-50px] flex items-center text-white w-full px-8 z-[5]">
          <div className="w-[125px] h-[125px] lg:w-[200px] lg:h-[200px] relative inline-block align-top mx-auto lg:ml-0 lg:mr-6">
            <div className="border-8 border-sp-gray-100 dark:border-sp-gray-700 rounded-full background-color-secondary w-full h-full animate-pulse"></div>
          </div>
          <div className="lg:flex hidden flex-col gap-1">
            <div className="h-7 w-48 bg-sp-gray-100 dark:bg-sp-gray-500 rounded-full"></div>
            <div className="h-4 w-96 bg-sp-gray-100 dark:bg-sp-gray-500 rounded-full"></div>
          </div>
        </div>
      </div>
      <div className="md:mt-0 px-6 sm:px-12 pb-4 xl:pr-[15%]">
        <div className="flex flex-col gap-2 items-center lg:hidden pb-3 mt-20">
          <div className="h-7 w-40 background-color-secondary rounded-full"></div>
          <div className="h-4 w-80 background-color-secondary rounded-full"></div>
        </div>
        <div className="md:mt-20">
          <div className="flex flex-col gap-2">
            <div className="h-4 w-12 background-color-secondary rounded-full"></div>
            <div className="h-4 w-72 background-color-secondary rounded-full"></div>
            <div className="h-4 w-64 background-color-secondary rounded-full"></div>
          </div>
          <div className="flex flex-col gap-2 mt-6">
            <div className="h-4 w-12 background-color-secondary rounded-full"></div>
            <div className="h-4 w-72 background-color-secondary rounded-full"></div>
          </div>
        </div>
      </div>
    </div>
  )
}
