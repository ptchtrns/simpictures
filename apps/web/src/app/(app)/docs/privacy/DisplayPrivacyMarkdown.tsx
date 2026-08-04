'use client';

import Privacy from '@/markdown/docs/privacy.mdx';
import { CustomMDXComponentsWrapper } from '@/components/feature/mdx/CustomMDXComponentsWrapper';

const DisplayPrivacyMarkdown = () => {
  return (
    <CustomMDXComponentsWrapper>
      <Privacy />
    </CustomMDXComponentsWrapper>
  );
};

export default DisplayPrivacyMarkdown;
