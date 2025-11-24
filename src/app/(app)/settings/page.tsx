/**
 * This is the page for member data on member page
 */

import { redirect } from "next/navigation";

export default async function Page() {
  redirect("/settings/profile/");
}
