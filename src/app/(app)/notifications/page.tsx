import { internal_checkAuth } from "@/lib/services/internalCheckAuth";
import { redirect } from "next/navigation";
import NotificationsPage from "./NotificationsPage";
import { Metadata } from "next";
import { Suspense } from "react";
import BlockElement from "@/components/common/BlockElement";
import SkeletonElement from "@/components/common/SkeletonElement";

// force-dynamic was disabled here for nextjs 16 update

export const metadata: Metadata = {
  title: "Notifications",
};

const Page = async () => {
  return (
    <Suspense fallback={<NotificationsSkeleton />}>
      <NotificationsGate />
    </Suspense>
  );
};

const NotificationsGate = async () => {
  const user = await internal_checkAuth();
  if (!user) redirect("/auth/");
  return <NotificationsPage />;
}

export const NotificationsSkeleton = () => {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 mt-4 mb-16">
        <SkeletonElement className="h-7 w-40 mb-4" />
        <SkeletonElement className="h-4 w-60" />
      </div>
      <div className="flex flex-col gap-4">
        {Array.from({ length: 10 }).map((_, count) => (
          <BlockElement
            key={"notification-page-skelethon-" + count}
            className="flex gap-4 items-center"
          >
            <SkeletonElement className="w-[140px] h-[85px]" />
            <div className="grow flex flex-col gap-4">
              <SkeletonElement className="h-4 w-60" />
              <SkeletonElement className="h-4 w-60" />
            </div>
          </BlockElement>
        ))}
      </div>
    </div>
  )
}

export default Page;
