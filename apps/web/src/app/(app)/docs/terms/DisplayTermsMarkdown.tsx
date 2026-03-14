"use client";

import Terms from "@/markdown/docs/tos.mdx";
import { CustomMDXComponentsWrapper } from "@/components/feature/mdx/CustomMDXComponentsWrapper";

export default function DisplayTermsMarkdown() {
  return (
    <CustomMDXComponentsWrapper>
      <Terms />
    </CustomMDXComponentsWrapper>
  );
}
