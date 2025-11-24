/**
 * This is the page for member data on member page
 */

import { internal_checkAuth } from "@/lib/internalCheckAuth";
import CheckAuth from "@/lib/types/CheckAuth";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import HighlightsCalendar from "./HighlightsCalendar";
import { Suspense } from "react";
import Loading from "../loading";

// force-dynamic was disabled here for nextjs 16 update

export const metadata: Metadata = {
  title: "Highlights calendar",
};

export default async function Page() {
  return <Suspense fallback={<Loading />}><HighlightsCalendarGate /></Suspense>
}

const HighlightsCalendarGate = async () => {
  const user: CheckAuth | null = await internal_checkAuth();
  if (!user || user.status !== "moderator") {
    // if no user and no username in url
    redirect("/auth/");
  }

  return <HighlightsCalendar />
}
