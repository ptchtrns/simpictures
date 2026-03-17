'use client';

import Cookies from '@/markdown/docs/cookies.mdx';
import { CustomMDXComponentsWrapper } from '@/components/feature/mdx/CustomMDXComponentsWrapper';

export default function DisplayCookiesMarkdown() {
  return (
    <CustomMDXComponentsWrapper>
      <Cookies />
    </CustomMDXComponentsWrapper>
  );
}
