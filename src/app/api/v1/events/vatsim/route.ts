import axios from "axios";
import { NextResponse } from "next/server";

export const revalidate = 1200;

export async function GET() {
  try {
    const events = await axios.get("https://my.vatsim.net/api/v2/events/latest");
    return NextResponse.json(events.data.data);
  } catch (error) {
    console.error("Error fetching pictures:", error);
    return NextResponse.json(
      { error: "Error fetching pictures" },
      { status: 500 },
    );
  }
}