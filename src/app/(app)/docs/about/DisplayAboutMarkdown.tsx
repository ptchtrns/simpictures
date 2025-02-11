"use client";

import About from "@/app/markdown/docs/about.mdx";
import { CustomMDXComponentsWrapper } from "../../CustomMDXComponentsWrapper";

export default function DisplayAboutMarkdown() {
  return (
    <CustomMDXComponentsWrapper>
      <About />
    </CustomMDXComponentsWrapper>
  );
}
