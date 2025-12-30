import axios from "axios";
import { NextResponse } from "next/server";
import { ivaoExampleEvents } from "@/constants/ivaoExampleEvents";
import { cacheLife } from "next/cache";

const fetchIvaoEvents = async (token: string) => {
  "use cache"
  cacheLife("integration")

  const events = await axios.get("https://api.ivao.aero/v1/events", {
    headers: { Authorization: `Bearer ${token}` },
  });
  return events;
}
export async function GET() {
  try {
    // Return example data if the EXAMPLE_EVENTS env var is set to TRUE (useful for development/testing)
    if (process.env.EXAMPLE_EVENTS === "TRUE") {
      return NextResponse.json(ivaoExampleEvents);
    }

    const openidUrl = "https://api.ivao.aero/.well-known/openid-configuration";

    const openIdConfig = await axios.get(openidUrl).then((res) => res.data);
    const token = await axios
      .post(openIdConfig.token_endpoint, {
        grant_type: "client_credentials",
        client_id: process.env.IVAO_CLIENT_ID,
        client_secret: process.env.IVAO_CLIENT_SECRET,
        scope: "",
      })
      .then((res) => res.data.access_token);
    const events = await fetchIvaoEvents(token);
    return NextResponse.json(events.data);
  } catch (error) {
    console.error("Error fetching IVAO data:", error);
    return NextResponse.json(
      { error: "Error fetching IVAO data" },
      { status: 500 },
    );
  }
}
