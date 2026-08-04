'use client';

import Terms from '@/markdown/docs/tos.mdx';
import { CustomMDXComponentsWrapper } from '@/components/feature/mdx/CustomMDXComponentsWrapper';

const DisplayTermsMarkdown = () => {
  return (
    <CustomMDXComponentsWrapper>
      <Terms />
    </CustomMDXComponentsWrapper>
  );
};

export default DisplayTermsMarkdown;
