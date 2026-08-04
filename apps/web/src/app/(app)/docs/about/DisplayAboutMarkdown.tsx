'use client';

import About from '@/markdown/docs/about.mdx';
import { CustomMDXComponentsWrapper } from '@/components/feature/mdx/CustomMDXComponentsWrapper';

const DisplayAboutMarkdown = () => {
  return (
    <CustomMDXComponentsWrapper>
      <About />
    </CustomMDXComponentsWrapper>
  );
};

export default DisplayAboutMarkdown;
