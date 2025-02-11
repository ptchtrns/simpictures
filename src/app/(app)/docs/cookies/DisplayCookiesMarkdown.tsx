"use client";

import Cookies from "@/app/markdown/docs/cookies.mdx";
import { CustomMDXComponentsWrapper } from "../../CustomMDXComponentsWrapper";

export default function DisplayCookiesMarkdown() {
  return (
    <CustomMDXComponentsWrapper>
      <Cookies />
    </CustomMDXComponentsWrapper>
  );
}
