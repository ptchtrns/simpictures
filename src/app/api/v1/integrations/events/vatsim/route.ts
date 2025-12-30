import axios from "axios";
import { NextResponse } from "next/server";
import { vatsimExampleEvents } from "@/constants/vatsimExampleEvents";
import { cacheLife } from "next/cache";

// TODO: Check if use cache behavior is appropriate here

const fetchVatsimEvents = async () => {
  "use cache"
  cacheLife("integration")
  
  const events = await axios.get(
    "https://my.vatsim.net/api/v2/events/latest",
  );
  return events;
}

export async function GET() {
  try {
    // Return example data if the EXAMPLE_EVENTS env var is set to TRUE (useful for development/testing)
    if (process.env.EXAMPLE_EVENTS === "TRUE") {
       return NextResponse.json(vatsimExampleEvents);
    }
    const events = await fetchVatsimEvents();
    return NextResponse.json(events.data.data);
  } catch (error) {
    console.error("Error fetching VATSIM data:", error);
    return NextResponse.json(
      { error: "Error fetching VATSIM data" },
      { status: 500 },
    );
  }
}
