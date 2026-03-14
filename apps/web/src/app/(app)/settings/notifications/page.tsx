import { getSessionUser } from "@/lib/services/auth/getSessionUser";
import { redirect } from "next/navigation";
import NotificationsForm from "@/components/feature/settings/notifications/NotificationsForm";
import NewsletterForm from "@/components/feature/settings/notifications/NewsletterForm";
import BlockElement from "@/components/common/BlockElement";

const page = async () => {
  const user = await getSessionUser();
  if (!user) {
    // if no user and no username in url
    redirect("/auth/");
  }
  return (
    <BlockElement className="p-6 w-full flex flex-col gap-4">
      <h2 className="text-xl font-bold">Notification management</h2>
      <NotificationsForm />
      <h2 className="text-xl font-bold">Newsletter subscription</h2>
      <NewsletterForm />
    </BlockElement>
  );
};

export default page;
