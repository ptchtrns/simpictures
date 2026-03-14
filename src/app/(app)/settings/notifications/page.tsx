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
    <BlockElement className="px-6 py-4 w-full">
      <h2 className="text-xl font-bold mt-4 mb-2">Notification management</h2>
      <NotificationsForm />
      <h2 className="text-xl font-bold mt-4 mb-2">Newsletter subscription</h2>
      <p className="mt-2">
        Get notified about new SimPictures improvements, news and more stuff
        related to virtual aviation!
      </p>
      <NewsletterForm />
    </BlockElement>
  );
};

export default page;
