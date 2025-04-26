import { internal_checkAuth } from "@/lib/internalCheckAuth";
import pgConnect from "@/lib/pgConnect";
import { NotificationOptions } from "@/lib/types/Notification";
import { redirect } from "next/navigation";
import NotificationsForm from "./NotificationsForm";
import Link from "next/link";

const page = async () => {
  const client = await pgConnect();
  const user = await internal_checkAuth();
  if (!user) {
    // if no user and no username in url
    redirect("/auth/");
  }
  const data = (
    await client.query(
      `SELECT notification_options, newsletter FROM users WHERE id = $1`,
      [user.id],
    )
  ).rows[0];
  return (
    <>
      <h2 className="text-xl font-bold mb-2">Notifications</h2>
      <NotificationsForm
        notificationOptions={data.notification_options as NotificationOptions}
      />
      <h2 className="text-xl font-bold my-2">Newsletter</h2>
      <Link href={"https://google.com"}>
        Proper link to be added here
      </Link>
    </>
  );
};

export default page;
