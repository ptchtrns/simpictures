import { internal_checkAuth } from "@/lib/internalCheckAuth";
import pgConnect from "@/lib/pgConnect";
import { NotificationOptions } from "@/lib/types/Notification";
import { redirect } from "next/navigation";
import NotificationsForm from "./NotificationsForm";
import NewsletterForm from "./NewsletterForm";

const page = async () => {
  const client = await pgConnect();
  const user = await internal_checkAuth();
  if (!user) {
    // if no user and no username in url
    redirect("/auth/");
  }
  const data = (
    await client.query(
      `SELECT notification_options FROM users WHERE id = $1`,
      [user.id],
    )
  ).rows[0];
  return (
    <>
      <h2 className="text-xl font-bold mb-2">Notification management</h2>
      <NotificationsForm
        notificationOptions={data.notification_options as NotificationOptions}
      />
      <h2 className="text-xl font-bold">Newsletter subscription</h2>
      <p className="mt-2">Get notified about new SimPictures improvements, news and more stuff related to virtual aviation!</p>
      <NewsletterForm />
    </>
  );
};

export default page;
