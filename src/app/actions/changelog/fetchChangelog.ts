"use server"

import dbConnect from "@/lib/dbConnect"
import pgConnect from "@/lib/pgConnect"
import { ChangelogModel } from "@/models/Changelog"

export default async function fetchChangelog(){
  await dbConnect()
  await pgConnect()
  return JSON.stringify(await ChangelogModel.find().sort({date:-1}))
}