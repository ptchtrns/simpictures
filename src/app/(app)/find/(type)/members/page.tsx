import { Suspense } from "react";
import FindMembers from "./FindMembers";
import { LoadingAnimationCircle } from "@/app/components/LoadingAnimation";

const Page = () => {
  return (
    <Suspense fallback={<LoadingAnimationCircle />}>
      <FindMembers />
    </Suspense>
  );
};

export default Page;
