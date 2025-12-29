import { Suspense } from "react";
import FindMembers from "./FindMembers";
import { LoadingAnimationCircle } from "@/components/common/LoadingAnimation";

const Page = () => {
  return (
    <Suspense fallback={<LoadingAnimationCircle />}>
      <FindMembers />
    </Suspense>
  );
};

export default Page;
