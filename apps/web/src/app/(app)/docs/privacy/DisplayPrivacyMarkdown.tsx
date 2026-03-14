"use client";

import Privacy from "@/markdown/docs/privacy.mdx";
import { CustomMDXComponentsWrapper } from "@/components/feature/mdx/CustomMDXComponentsWrapper";

export default function DisplayPrivacyMarkdown() {
  return (
    <CustomMDXComponentsWrapper>
      <Privacy />
    </CustomMDXComponentsWrapper>
  );
}
