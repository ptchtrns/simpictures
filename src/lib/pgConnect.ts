import "server-only";

import { Pool, PoolClient } from "pg";

// Use a global variable to maintain the cached connection
declare global {
  var pgPool: { conn: PoolClient | null; promise: Promise<PoolClient> | null }; //eslint-disable-line no-var
}

// PostgreSQL connection string
const POSTGRESQL_URI = process.env.SUPABASE!;

if (!POSTGRESQL_URI) {
  throw new Error(
    "Please define the SUPABASE environment variable inside .env.local",
  );
}

// Create a cached object to store the connection and promise
let cached = global.pgPool;

if (!cached) {
  cached = global.pgPool = { conn: null, promise: null };
}

async function pgConnect() {
  // If the connection is already cached, return it
  if (cached.conn) {
    return cached.conn;
  }

  // If there is no promise, create a new one to connect to the database
  if (!cached.promise) {
    cached.promise = new Pool({
      connectionString: POSTGRESQL_URI,
      ssl: {
        rejectUnauthorized: false,
      },
      idleTimeoutMillis: 0,
    })
      .connect()
      .then((client) => {
        // Return the client after a successful connection
        return client;
      });
  }

  try {
    // Wait for the promise to resolve and store the connection
    cached.conn = await cached.promise;
  } catch (e) {
    // If an error occurs, reset the promise and rethrow the error
    cached.promise = null;
    throw e;
  }

  return cached.conn;
}

export default pgConnect;
