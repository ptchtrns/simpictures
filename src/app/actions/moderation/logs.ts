"use server"

import dbConnect from "@/lib/dbConnect";
import { AuthCheck, checkAuth } from "../auth/checkAuth"
import { LogModel } from "@/models/Log";

export async function getLogs() {
  try {
    const user: AuthCheck | null = await checkAuth();
    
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