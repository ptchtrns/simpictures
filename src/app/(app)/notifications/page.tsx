import { internal_checkAuth } from "@/lib/internalCheckAuth";
import { redirect } from "next/navigation";
import NotificationsPage from "./NotificationsPage";
import { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Notifications",
};

const Page = async () => {
  const user = await internal_checkAuth();
  if (!user) redirect("/auth/");
  return <NotificationsPage />;
};

export default Page;
