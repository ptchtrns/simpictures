import pgConnect from "./pgConnect";
import { NotificationCodename } from "./types/Notification";

const sendNotification = async (
  userId: number,
  link: string,
  instance: number | null,
  content: string,
  codename: NotificationCodename,
  image: string | null,
) => {
  const client = await pgConnect();
  await client.query(
    `INSERT INTO notifications (user_id, link, content, codename, image, instance) VALUES ($1, $2, $3, $4, $5, $6)`,
    [userId, link, content, codename, image, instance],
  );
};

export default sendNotification;
