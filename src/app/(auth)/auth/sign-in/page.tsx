import SignInForm from "./SignInForm";
import { redirect } from "next/navigation";
import { Metadata } from "next";
import { internal_checkAuth } from "@/lib/services/internalCheckAuth";

export const metadata: Metadata = {
  title: "Log in",
};

export default async function SignInPage() {
  const user = await internal_checkAuth();

  if (user) {
    redirect("/member");
  }

  return <SignInForm />;
}
