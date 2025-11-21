import { internal_checkAuth } from "@/lib/internalCheckAuth";
import { redirect } from "next/navigation";
import NotificationsPage from "./NotificationsPage";
import { Metadata } from "next";
import { Suspense } from "react";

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
        <div className="h-7 w-40 background-color-secondary rounded-full mb-4"></div>
        <div className="h-4 w-60 background-color-secondary rounded-full"></div>
      </div>
      <div className="flex flex-col gap-4">
        {Array.from({ length: 10 }).map((_, count) => (
          <div
            key={"notification-page-skelethon-" + count}
            className="flex gap-4 items-center block-element with-border with-rounded"
          >
            <div className="background-color-secondary animation-pulse w-[140px] h-[85px] rounded"></div>
            <div className="grow flex flex-col gap-4">
              <div className="background-color-secondary max-w-60 rounded h-2.5"></div>
              <div className="background-color-secondary max-w-40 rounded h-2.5"></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default Page;
