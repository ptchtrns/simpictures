"use client";

import Terms from "@/app/markdown/docs/tos.mdx";
import { CustomMDXComponentsWrapper } from "../../CustomMDXComponentsWrapper";

export default function DisplayTermsMarkdown() {
  return (
    <CustomMDXComponentsWrapper>
      <Terms />
    </CustomMDXComponentsWrapper>
  );
}
