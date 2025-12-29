import { internal_checkAuth } from "@/lib/services/internalCheckAuth";
import UploadForm from "./Form";
import { redirect } from "next/navigation";
import CheckAuth from "@/types/CheckAuth";
import { Metadata } from "next";
import { Suspense } from "react";
import { LoadingAnimationCircle } from "@/components/common/LoadingAnimation";
import BlockElement from "@/components/common/BlockElement";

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
    <BlockElement className="h-[75vh] flex items-center justify-center">
      <LoadingAnimationCircle />
    </BlockElement>
  )
};

export default Page;
