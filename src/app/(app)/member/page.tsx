/**
 * This is the page for a member
 *
 */

import type { Metadata } from "next";

import { redirect } from "next/navigation";
import NoUser from "./[username]/NoUser";
import CheckAuth from "@/lib/types/CheckAuth";
import { internal_checkAuth } from "@/lib/internalCheckAuth";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "No such user found",
  };
}

export default async function Page() {
  const user: CheckAuth | null = await internal_checkAuth();
  if (user) {
    // if there is user and no username in url, redirect the user
    return redirect("/member/" + user.username);
  } else {
    return (
      <div className="">
        <NoUser />
      </div>
    );
  }
}
