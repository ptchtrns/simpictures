import axios from "axios";
import { NextResponse } from "next/server";
import { vatsim_example_events } from "./vatsim_example_events";

export const revalidate = 1210; // 20 minutes 10 seconds

export async function GET() {
  try {
    // Return example data if the EXAMPLE_EVENTS env var is set to TRUE (useful for development/testing)
    if (process.env.EXAMPLE_EVENTS === "TRUE") {
       return NextResponse.json(vatsim_example_events);
    }

    const events = await axios.get(
      "https://my.vatsim.net/api/v2/events/latest",
    );
    return NextResponse.json(events.data.data);
  } catch (error) {
    console.error("Error fetching VATSIM data:", error);
    return NextResponse.json(
      { error: "Error fetching VATSIM data" },
      { status: 500 },
    );
  }
}
