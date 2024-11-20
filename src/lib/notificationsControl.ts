import pgConnect from "./pgConnect";
import { NotificationCodename } from "./types/Notification";

const sendNotification = async (
  userId: number,
  link: string,
  content: string,
  codename: NotificationCodename,
) => {
  const client = await pgConnect();
  await client.query(
    `INSERT INTO notifications (user_id, link, content, codename) VALUES ($1, $2, $3, $4)`,
    [userId, link, content, codename],
  );
  console.log("HELLO");
};

export default sendNotification;
