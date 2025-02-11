"use client";

import Privacy from "@/app/markdown/docs/privacy.mdx";
import { CustomMDXComponentsWrapper } from "../../CustomMDXComponentsWrapper";

export default function DisplayPrivacyMarkdown() {
  return (
    <CustomMDXComponentsWrapper>
      <Privacy />
    </CustomMDXComponentsWrapper>
  );
}
