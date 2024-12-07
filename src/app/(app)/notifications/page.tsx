import { internal_checkAuth } from "@/lib/internalCheckAuth";
import { redirect } from "next/navigation";
import NotificationsPage from "./NotificationsPage";

export const dynamic = "force-dynamic";

const Page = async () => {
  const user = await internal_checkAuth();
  if (!user) redirect("/auth/");
  return <NotificationsPage />;
};

export default Page;
