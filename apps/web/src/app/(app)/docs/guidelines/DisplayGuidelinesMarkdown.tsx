'use client';

import Guidelines from '@/markdown/docs/guidelines.mdx';
import { CustomMDXComponentsWrapper } from '@/components/feature/mdx/CustomMDXComponentsWrapper';

const DisplayGuidelinesMarkdown = () => {
  return (
    <CustomMDXComponentsWrapper>
      <Guidelines />
    </CustomMDXComponentsWrapper>
  );
};

export default DisplayGuidelinesMarkdown;
