'use client';

import Api from '@/markdown/docs/api.mdx';
import { CustomMDXComponentsWrapper } from '@/components/feature/mdx/CustomMDXComponentsWrapper';
import type { PublicApiSpec } from '@/services/publicApi/openapi.service';

const DisplayApiMarkdown = ({ spec }: { spec: PublicApiSpec }) => {
  return (
    <CustomMDXComponentsWrapper>
      <Api spec={spec} />
    </CustomMDXComponentsWrapper>
  );
};

export default DisplayApiMarkdown;
