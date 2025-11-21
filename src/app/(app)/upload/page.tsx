import { internal_checkAuth } from "@/lib/internalCheckAuth";
import UploadForm from "./Form";
import { redirect } from "next/navigation";
import CheckAuth from "@/lib/types/CheckAuth";
import { Metadata } from "next";
import { Suspense } from "react";
import { LoadingAnimationCircle } from "@/app/components/LoadingAnimation";

// force-dynamic was disabled here for nextjs 16 update

export const maxDuration = 30;

export const metadata: Metadata = {
  title: "Upload",
};

const Page = async () => {
  return (
    <Suspense fallback={<UploadSkeleton />}>
      <UploadGate />
    </Suspense>
  )
};

const UploadGate = async () => {
  const user: CheckAuth | null = await internal_checkAuth();
  if (!user) {
    // if no user
    redirect("/auth/");
  }

  return <UploadForm />;
};

const UploadSkeleton = async () => {
  return (
    <div className="block-element with-rounded with-border h-[75vh] flex items-center justify-center">
      <LoadingAnimationCircle />
    </div>
  )
};

export default Page;
