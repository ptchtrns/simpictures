import ResetLinkForm from "./_resetLinkForm";
import { redirect } from "next/navigation";
import { Metadata } from "next";
import { internal_checkAuth } from "@/lib/internalCheckAuth";

export const metadata: Metadata = {
  title: "Password reset",
};

export default async function Page() {
  const user = await internal_checkAuth();

  if (user) {
    redirect("/member");
  }

  return (
    <>
      <ResetLinkForm />
    </>
  );
}
