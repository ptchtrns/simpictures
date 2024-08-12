"use server";

import dbConnect from "@/lib/dbConnect";
import pgConnect from "@/lib/pgConnect";

export async function getUser(ident: string | number, identType: string){
  const client = await pgConnect()
  try{
    await dbConnect()
    let user
    switch(identType){
      case 'id':
        user = (await client.query(`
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
              a.ident AS home_airport_icao, 
              u.pfp, 
              u.pfp_preview_hash, 
              u.id_mdb 
          FROM 
              users u
          LEFT JOIN 
              airports a ON u.home_airport_id = a.id 
          WHERE 
              u.id = $1
          `, [ident,])).rows[0]
        break;
      case 'username':
        user = (await client.query(`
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
              a.ident AS home_airport_icao, 
              u.pfp, 
              u.pfp_preview_hash, 
              u.id_mdb 
          FROM 
              users u
          LEFT JOIN 
              airports a ON u.home_airport_id = a.id 
          WHERE 
              u.username = $1
          `, [ident,])).rows[0]
        break;
    }
    return user ? JSON.stringify(user) : null
  }catch(error){
    console.log(error)
    return JSON.stringify({})
  }
}