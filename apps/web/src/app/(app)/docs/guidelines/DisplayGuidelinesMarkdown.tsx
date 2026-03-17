'use client';

import Guidelines from '@/markdown/docs/guidelines.mdx';
import { CustomMDXComponentsWrapper } from '@/components/feature/mdx/CustomMDXComponentsWrapper';

export default function DisplayGuidelinesMarkdown() {
  return (
    <CustomMDXComponentsWrapper>
      <Guidelines />
    </CustomMDXComponentsWrapper>
  );
}
