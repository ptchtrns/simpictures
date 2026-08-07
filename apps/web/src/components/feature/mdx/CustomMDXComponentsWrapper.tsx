'use client';

import { ReactNode } from 'react';
import { CustomMDXComponents } from './CustomMDXComponents';
import { MDXProvider } from '@mdx-js/react';

export const CustomMDXComponentsWrapper = ({
  children,
}: {
  children: ReactNode;
}) => {
  return <MDXProvider components={CustomMDXComponents}>{children}</MDXProvider>;
};
