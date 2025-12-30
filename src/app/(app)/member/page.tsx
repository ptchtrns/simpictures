import type { Metadata } from "next";
import { redirect } from "next/navigation";
import CheckAuth from "@/types/CheckAuth";
import { internal_checkAuth } from "@/lib/services/internalCheckAuth";
import NotFound from "../not-found";
import { MemberSkeleton } from "./[username]/page";
import { Suspense } from "react";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "No such user found",
  };
}

const MemberGate = async () => {
  const user: CheckAuth | null = await internal_checkAuth();
  if (user) {
    // if there is user and no username in url, redirect the user
    redirect("/member/" + user.username);
  } else {
    return <NotFound />;
  }
}

export default async function Page() {
  return (
    <Suspense fallback={<MemberSkeleton />}>
      <MemberGate />
    </Suspense>
  )
}
