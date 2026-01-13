import { internal_checkAuth } from "@/lib/services/internalCheckAuth";
import { redirect } from "next/navigation";
import NotificationsPage from "../../../components/feature/notifications/NotificationsPage";
import { Metadata } from "next";

// force-dynamic was disabled here for nextjs 16 update

export const metadata: Metadata = {
  title: "Notifications",
};

const Page = async () => {
  const user = await internal_checkAuth();
  if (!user) redirect("/auth/");
  return <NotificationsPage />;
};

export default Page;
