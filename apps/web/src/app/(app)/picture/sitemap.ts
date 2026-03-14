import pgConnect from "@/lib/db/pgConnect";
import { MetadataRoute } from "next";

// Define the batch size limit for sitemaps (e.g., 50,000 entries)
const BATCH_SIZE = 50000;

// This function generates the necessary number of sitemaps based on the total pictures count
export async function generateSitemaps() {
  const client = await pgConnect();

  // Get the total number of pictures
  const totalPicturesQuery = await client.query(
    `SELECT COUNT(*) FROM pictures`,
  );
  const totalPictures = parseInt(totalPicturesQuery.rows[0].count);

  // Calculate how many sitemaps are needed based on BATCH_SIZE
  const numSitemaps = Math.ceil(totalPictures / BATCH_SIZE);

  // Return an array of sitemaps with their respective IDs
  return Array.from({ length: numSitemaps }, (_, index) => ({ id: index }));
}

// This function generates the sitemap for a specific batch of pictures
export default async function sitemap({
  id,
}: {
  id: number;
}): Promise<MetadataRoute.Sitemap> {
  const client = await pgConnect();

  const start = id * BATCH_SIZE;
  const end = start + BATCH_SIZE;

  const picturesQuery = await client.query(
    `SELECT id, last_modified FROM pictures WHERE id BETWEEN $1 AND $2`,
    [start, end],
  );
  const pictures = picturesQuery.rows;

  return pictures.map((picture: { id: number; last_modified: Date }) => ({
    url: `${process.env.NEXT_PUBLIC_BASE_URL}/picture/${picture.id}`,
    lastModified: picture.last_modified,
  }));
}
