import ResetLinkForm from "./ResetLinkForm";
import { redirect } from "next/navigation";
import { Metadata } from "next";
import { getSessionUser } from "@/lib/services/auth/getSessionUser";

export const metadata: Metadata = {
  title: "Password reset",
};

export default async function Page() {
  const user = await getSessionUser();

  if (user) {
    redirect("/member");
  }

  return <ResetLinkForm />;
}
