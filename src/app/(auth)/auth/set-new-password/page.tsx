import { internal_checkAuth } from "@/lib/services/internalCheckAuth";
import { redirect } from "next/navigation";
import NewPasswordForm from "./ResetPasswordForm";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Set new password",
};

interface HomeProps {
  searchParams: Promise<{
    resetKey: string | null;
    email: string | null;
  }>;
}

export default async function Page({ searchParams }: HomeProps) {
  const user = await internal_checkAuth();

  if (user) {
    redirect("/member");
  }

  const resetKey: string = (await searchParams).resetKey ?? "";

  const email: string = (await searchParams).email ?? "";

  if (resetKey === "" || email === "") {
    redirect("/auth");
  }

  return (
    <>
      <NewPasswordForm email={email} resetKey={resetKey} />
    </>
  );
}
