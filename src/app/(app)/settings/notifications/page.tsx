import { internal_checkAuth } from "@/lib/internalCheckAuth";
import pgConnect from "@/lib/pgConnect";
import { NotificationOptions } from "@/lib/types/Notification";
import { redirect } from "next/navigation";
import NotificationsForm from "./NotificationsForm";

const page = async () => {
  const client = await pgConnect();
  const user = await internal_checkAuth();
  if (!user) {
    // if no user and no username in url
    return redirect("/auth/");
  }
  const notificationOptions: NotificationOptions = (
    await client.query(`SELECT notification_options FROM users WHERE id = $1`, [
      user.id,
    ])
  ).rows[0].notification_options;
  return (
    <>
      <h2 className="text-xl font-bold mb-2">Notifications</h2>
      <NotificationsForm notificationOptions={notificationOptions} />
    </>
  );
};

export default page;
