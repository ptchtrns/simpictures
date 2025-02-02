import axios from "axios";
import { NextResponse } from "next/server";

export const revalidate = 1200;

export async function GET() {
  try {

    const openidUrl = 'https://api.ivao.aero/.well-known/openid-configuration';

    const openIdConfig = await axios.get(openidUrl).then(res => res.data);
    const token = await axios.post(openIdConfig.token_endpoint, {
        grant_type: 'client_credentials',
        client_id: process.env.IVAO_CLIENT_ID,
        client_secret: process.env.IVAO_CLIENT_SECRET,
        scope: ""
    }).then(res => res.data.access_token);
    const events = await axios.get("https://api.ivao.aero/v1/events", { headers: { Authorization: `Bearer ${token}` } });
    return NextResponse.json(events.data);
  } catch (error) {
    console.error("Error fetching pictures:", error);
    return NextResponse.json(
      { error: "Error fetching pictures" },
      { status: 500 },
    );
  }
}