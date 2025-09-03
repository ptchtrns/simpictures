import { internal_checkAuth } from "@/lib/internalCheckAuth";
import { redirect } from "next/navigation";
import NotificationsForm from "./NotificationsForm";
import NewsletterForm from "./NewsletterForm";

const page = async () => {
  const user = await internal_checkAuth();
  if (!user) {
    // if no user and no username in url
    redirect("/auth/");
  }
  return (
    <>
      <h2 className="text-xl font-bold mb-4">Notification management</h2>
      <NotificationsForm />
      <h2 className="text-xl font-bold">Newsletter subscription</h2>
      <p className="mt-2">
        Get notified about new SimPictures improvements, news and more stuff
        related to virtual aviation!
      </p>
      <NewsletterForm />
    </>
  );
};

export default page;
