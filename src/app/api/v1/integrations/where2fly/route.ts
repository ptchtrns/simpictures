import axios from "axios";
import { NextResponse } from "next/server";
import { where2fly_example_conditions } from "./where2fly_example_conditions";

export const revalidate = 1210; // 20 minutes 10 seconds

export async function GET() {
  try {
    // Return example data if the EXAMPLE_EVENTS env var is set to TRUE (useful for development/testing)
    if (process.env.EXAMPLE_EVENTS === "TRUE") {
      return NextResponse.json(where2fly_example_conditions);
    }

    const airports = await axios.get("https://where2fly.today/api/top");
    return NextResponse.json(airports.data);
  } catch (error) {
    console.error("Error fetching where2fly data:", error);
    return NextResponse.json(
      { error: "Error fetching where2fly data" },
      { status: 500 },
    );
  }
}
