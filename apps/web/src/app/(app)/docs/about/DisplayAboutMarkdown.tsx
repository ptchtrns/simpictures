'use client';

import About from '@/markdown/docs/about.mdx';
import { CustomMDXComponentsWrapper } from '@/components/feature/mdx/CustomMDXComponentsWrapper';

export default function DisplayAboutMarkdown() {
  return (
    <CustomMDXComponentsWrapper>
      <About />
    </CustomMDXComponentsWrapper>
  );
}
