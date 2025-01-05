/**
 * This is the page for a member
 *
 */

import type { Metadata } from "next";

import { getUserData } from "@/app/api/v1/member/getUserData";
import { redirect } from "next/navigation";
import { internal_checkAuth } from "@/lib/internalCheckAuth";
import CheckAuth from "@/lib/types/CheckAuth";
import NotFound from "../../not-found";
import Member from "./Member";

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
    userObject = await getUserData(username, "username");
  }
  if (!userObject || userObject.status === "banned") {
    // if there is not such user or user is banned, show no user
    return {
      title: "No such user found",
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
        <NotFound />
      </div>
    );
  }
  if (user && !username) {
    // if there is user and no username in url, redirect the user
    redirect("/member/" + user.username);
  }
  const userObject = await getUserData(username, "username");

  if (!userObject || userObject.status === "banned") {
    // if there is not such user or user is banned, show no user
    return (
      <div className="">
        <NotFound />
      </div>
    );
  }
  if (user && userObject.username === user.username) {
    // check if user is the same as the one signed in
    sameUserMode = true;
  } else {
    sameUserMode = false;
  }

  return <Member userObject={userObject} sameUserMode={sameUserMode} />;
}
