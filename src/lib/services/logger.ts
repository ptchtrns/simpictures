import "server-only";

import pino from "pino";
import "pino-mongodb";

const transport = pino.transport({
  target: "pino-mongodb",
  level: "info",
  options: {
    uri: process.env.MONGODB_URI,
    collection: "logs",
  },
});

const logger = pino(transport);

export default logger;
