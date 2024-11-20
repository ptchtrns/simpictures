import { internal_checkAuth } from "@/lib/internalCheckAuth";
import UploadForm from "./_form";
import { redirect } from "next/navigation";
import CheckAuth from "@/lib/types/CheckAuth";

export const maxDuration = 30;

const Public = async () => {
  const user: CheckAuth | null = await internal_checkAuth();
  if (!user) {
    // if no user
    return redirect("/auth/");
  }

  return <UploadForm />;
};

export default Public;
