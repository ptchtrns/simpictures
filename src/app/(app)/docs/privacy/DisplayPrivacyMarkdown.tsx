"use client";

import Privacy from "@/markdown/docs/privacy.mdx";
import { CustomMDXComponentsWrapper } from "../../CustomMDXComponentsWrapper";

export default function DisplayPrivacyMarkdown() {
  return (
    <CustomMDXComponentsWrapper>
      <Privacy />
    </CustomMDXComponentsWrapper>
  );
}
