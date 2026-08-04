'use client';

import Cookies from '@/markdown/docs/cookies.mdx';
import { CustomMDXComponentsWrapper } from '@/components/feature/mdx/CustomMDXComponentsWrapper';

const DisplayCookiesMarkdown = () => {
  return (
    <CustomMDXComponentsWrapper>
      <Cookies />
    </CustomMDXComponentsWrapper>
  );
};

export default DisplayCookiesMarkdown;
