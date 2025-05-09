import axios from "axios";
import { NextResponse } from "next/server";

export const revalidate = 1210; // 20 minutes 10 seconds

export async function GET() {
  try {
    const airports = await axios.get("https://qa.where2fly.today/api/top");
    return NextResponse.json(airports.data);
  } catch (error) {
    console.error("Error fetching where2fly data:", error);
    return NextResponse.json(
      { error: "Error fetching where2fly data" },
      { status: 500 },
    );
  }
}
