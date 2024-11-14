"use server"

import dbConnect from "@/lib/dbConnect";
import { internal_checkAuth } from "@/lib/internalCheckAuth";
import { LogModel } from "@/models/Log";

export async function getLogs() {
  try {
    const user = await internal_checkAuth();
    
    if (!user || user.status !== "moderator")
      return "";

    dbConnect()
    
    const result = await LogModel.find().sort({time: -1})
    return JSON.stringify(result);
  } catch (error) {
    console.error("Error reading log file:", error);
    return "Error reading log file";
  }
}