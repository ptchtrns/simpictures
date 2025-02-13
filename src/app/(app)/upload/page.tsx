import { internal_checkAuth } from "@/lib/internalCheckAuth";
import UploadForm from "./Form";
import { redirect } from "next/navigation";
import CheckAuth from "@/lib/types/CheckAuth";
import WarningBlock from "@/app/components/WarningBlock";
import { StyledLink } from "@/app/components/styledComponents/StyledLink";

export const dynamic = "force-dynamic";

export const maxDuration = 30;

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
