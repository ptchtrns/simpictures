import pgConnect from '@/lib/db/pgConnect';
import { MetadataRoute } from 'next';

// Define the batch size limit for sitemaps (e.g., 50,000 entries)
const BATCH_SIZE = 50000;

// This function generates the necessary number of sitemaps based on the total users count
export async function generateSitemaps() {
  const client = await pgConnect();

  // Get the total number of users
  const totalUsersQuery = await client.query(`SELECT COUNT(*) FROM users`);
  const totalUsers = parseInt(totalUsersQuery.rows[0].count);

  // Calculate how many sitemaps are needed based on BATCH_SIZE
  const numSitemaps = Math.ceil(totalUsers / BATCH_SIZE);

  // Return an array of sitemaps with their respective IDs
  return Array.from({ length: numSitemaps }, (_, index) => ({ id: index }));
}

// This function generates the sitemap for a specific batch of users
export default async function sitemap({
  id,
}: {
  id: number;
}): Promise<MetadataRoute.Sitemap> {
  const client = await pgConnect();

  // Determine the range of users for this sitemap
  const start = id * BATCH_SIZE;
  const end = start + BATCH_SIZE;

  // Fetch the users within this range
  const usersQuery = await client.query(
    `SELECT username, last_modified FROM users WHERE id BETWEEN $1 AND $2`,
    [start, end],
  );
  const users = usersQuery.rows;

  // Return the sitemap entries based on usernames and last modified dates
  return users.map((user: { username: string; last_modified: Date }) => ({
    url: `${process.env.NEXT_PUBLIC_BASE_URL}/member/${user.username}`,
    lastModified: user.last_modified,
  }));
}
