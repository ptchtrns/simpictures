import { internal_checkAuth } from "@/lib/internalCheckAuth";
import UploadForm from "./Form";
import { redirect } from "next/navigation";
import CheckAuth from "@/lib/types/CheckAuth";
import { Metadata } from "next";

export const dynamic = "force-dynamic";

export const maxDuration = 30;

export const metadata: Metadata = {
  title: "Upload",
};

const Page = async () => {
  const user: CheckAuth | null = await internal_checkAuth();
  if (!user) {
    // if no user
    redirect("/auth/");
  }

  return (
    <div className="">
      <UploadForm />
    </div>
  );
};

export default Page;
