import { internal_checkAuth } from "@/lib/services/internalCheckAuth";
import UploadForm from "../../../components/feature/upload/Form";
import { redirect } from "next/navigation";
import CheckAuth from "@/types/CheckAuth";
import { Metadata } from "next";

// force-dynamic was disabled here for nextjs 16 update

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

  return <UploadForm />;
};

export default Page;
