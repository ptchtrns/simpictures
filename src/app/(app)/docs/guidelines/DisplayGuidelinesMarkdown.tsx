"use client";

import Guidelines from "@/app/markdown/docs/guidelines.mdx";
import { CustomMDXComponentsWrapper } from "../../CustomMDXComponentsWrapper";

export default function DisplayGuidelinesMarkdown() {
  return (
    <CustomMDXComponentsWrapper>
      <Guidelines />
    </CustomMDXComponentsWrapper>
  );
}
