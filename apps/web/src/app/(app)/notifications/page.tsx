import { getSessionUser } from "@/lib/services/auth/getSessionUser";
import { redirect } from "next/navigation";
import NotificationsPage from "../../../components/feature/notifications/NotificationsPage";
import { Metadata } from "next";

// force-dynamic was disabled here for nextjs 16 update

export const metadata: Metadata = {
  title: "Notifications",
};

const Page = async () => {
  const user = await getSessionUser();
  if (!user) redirect("/auth/");
  return <NotificationsPage />;
};

export default Page;
