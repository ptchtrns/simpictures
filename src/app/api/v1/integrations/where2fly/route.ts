import axios from "axios";
import { NextResponse } from "next/server";
import { where2flyExampleConditions } from "@/constants/where2flyExampleConditions";
import { cacheLife } from "next/cache";

const fetchWhere2flyConditions = async () => {
  "use cache"
  cacheLife("integration")

  const airports = await axios.get("https://where2fly.today/api/top");
  return airports;
}

export async function GET() {
  try {
    // Return example data if the EXAMPLE_EVENTS env var is set to TRUE (useful for development/testing)
    if (process.env.EXAMPLE_EVENTS === "TRUE") {
      return NextResponse.json(where2flyExampleConditions);
    }

    const airports = await fetchWhere2flyConditions();
    return NextResponse.json(airports.data);
  } catch (error) {
    console.error("Error fetching where2fly data:", error);
    return NextResponse.json(
      { error: "Error fetching where2fly data" },
      { status: 500 },
    );
  }
}
