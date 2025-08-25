import axios from "axios";
import "server-only";

const discordLogger = async (title: string, message: string) => {
  await axios
    .post(
      `${process.env.BACKEND_BASE_URL}/discord/log`,
      {
        title,
        message,
        environment: process.env.NODE_ENV ?? "unknown",
      },
      {
        headers: {
          "Content-Type": "application/json",
          "X-API-KEY": process.env.BACKEND_INTERNAL_API_KEY,
        },
      },
    )
    .then((response) => {
      console.log("Success:", response.data);
    })
    .catch((error) => {
      console.error("Error:", error);
    });
};

export default discordLogger;
