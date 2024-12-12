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
      <WarningBlock className="block-element mb-4">
        <p>
          <b>1.1 update note</b>: If you don&apos;t want your pictures to be
          shared on SimPictures social media accounts, please disable “Picture
          sharing” option in{" "}
          <StyledLink href="/settings/account">Account settings</StyledLink>.
        </p>
      </WarningBlock>
      <UploadForm />
    </div>
  );
};

export default Page;
