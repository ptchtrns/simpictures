"use server";

import dbConnect from "@/lib/dbConnect";
import pgConnect from "@/lib/pgConnect";

// TODO: This function has to be removed, as I don't think fetching with actions is not good. The usage of this component is not the best too.
export async function getUser(ident: string | number, identType: string) {
  const client = await pgConnect();
  try {
    await dbConnect();
    let user;
    switch (identType) {
      case "id":
        user = (
          await client.query(
            `
          SELECT 
              u.id,
              u.created_at, 
              u.username, 
              u.status, 
              u.email, 
              u.banner, 
              u.banner_preview_hash, 
              u.quick_bio, 
              u.bio, 
              u.home_airport_id,
              a.gps_code AS home_airport_icao, 
              u.pfp, 
              u.pfp_preview_hash
          FROM 
              users u
          LEFT JOIN 
              airports a ON u.home_airport_id = a.id 
          WHERE 
              u.id = $1
          `,
            [ident],
          )
        ).rows[0];
        break;
      case "username":
        user = (
          await client.query(
            `
          SELECT 
              u.id,
              u.created_at, 
              u.username, 
              u.status, 
              u.email, 
              u.banner, 
              u.banner_preview_hash, 
              u.quick_bio, 
              u.bio, 
              u.home_airport_id,
              a.gps_code AS home_airport_icao, 
              u.pfp, 
              u.pfp_preview_hash
          FROM 
              users u
          LEFT JOIN 
              airports a ON u.home_airport_id = a.id 
          WHERE 
              u.username = $1
          `,
            [ident],
          )
        ).rows[0];
        break;
    }
    // check user ban
    if (user && user.status === "banned") {
      user.username = "banned";
      user.pfp = null;
      user.pfp_preview_hash = null;
      user.banner = "#000000";
      user.banner_preview_hash = null;
    }
    return user ? JSON.stringify(user) : null;
  } catch (error) {
    console.log(error);
    return null;
  }
}
