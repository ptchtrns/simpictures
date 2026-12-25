import type { MDXComponents } from 'mdx/types';
import { ThemedLink } from '@/components/common/ThemedLink';
import { ImgHTMLAttributes, ReactNode } from 'react';
import { Components } from 'react-markdown';
import MDXImage from './MDXImage';

type ChildrenProps = { children?: ReactNode };

// Exported for docs content generated in React, e.g. the API reference tables
export const DocsCode = ({ children }: ChildrenProps) => (
  <code className="wrap-break-word whitespace-break-spaces">{children}</code>
);
export const DocsTable = ({ children }: ChildrenProps) => (
  <div className="mb-4 mt-2 overflow-x-auto">
    <table className="w-full border-collapse text-left">{children}</table>
  </div>
);
export const DocsThead = ({ children }: ChildrenProps) => (
  <thead className="border-b-2 border-sp-gray-300">{children}</thead>
);
export const DocsTr = ({ children }: ChildrenProps) => (
  <tr className="border-b border-sp-gray-300">{children}</tr>
);
export const DocsTh = ({ children }: ChildrenProps) => (
  <th className="px-3 py-2 font-semibold">{children}</th>
);
export const DocsTd = ({ children }: ChildrenProps) => (
  <td className="px-3 py-2 align-top">{children}</td>
);

export const CustomMDXComponents: MDXComponents = {
  h1: ({ id, children }) => (
    <h1 className="mb-6 mt-6 block" id={id}>
      {children}
    </h1>
  ),
  h2: ({ id, children }) => (
    <h2 className="mb-3 mt-10 block" id={id}>
      {children}
    </h2>
  ),
  h3: ({ id, children }) => (
    <h3 className="mb-2 mt-8 block" id={id}>
      {children}
    </h3>
  ),
  h4: ({ id, children }) => (
    <h4 className="mb-2 mt-6 block" id={id}>
      {children}
    </h4>
  ),
  h5: ({ id, children }) => (
    <h5 className="mb-2 mt-2 block" id={id}>
      {children}
    </h5>
  ),
  h6: ({ id, children }) => (
    <h6 className="mb-2 mt-2 block" id={id}>
      {children}
    </h6>
  ),
  // Code example as a JSX child, so MDX can fill in values like env URLs
  CodeBlock: ({ children }: ChildrenProps) => (
    <pre className="mb-4 mt-2 overflow-x-auto rounded-xl bg-sp-gray-100 dark:bg-sp-gray-800 p-4 font-mono">
      <code>{children}</code>
    </pre>
  ),
  Lead: ({ children }: { children?: ReactNode }) => (
    <p className="mb-6 text-lg font-medium text-gray-600 dark:text-gray-400">
      {children}
    </p>
  ),
  p: ({ children }) => (
    <p className="mb-4 mt-2 block leading-relaxed text-gray-800 dark:text-gray-200">
      {children}
    </p>
  ),
  code: DocsCode,
  blockquote: ({ children }) => (
    <blockquote className="mb-4 mt-2 block border-l-sp-gray-300 border-l-4 pl-4 py-0.5">
      {children}
    </blockquote>
  ),
  ul: ({ children }) => (
    <ul className="list-disc pl-6 mb-2 mt-1 [&>li>ul]:list-circle [&>li>ul]:pl-6 [&>li>ul>li>ul]:list-square [&>li>ul>li>ul]:pl-6">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal pl-6 mb-2 mt-1 [&>li>ol]:list-alpha [&>li>ol]:pl-6 [&>li>ol>li>ol]:list-roman [&>li>ol>li>ol]:pl-6">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="mb-1">{children}</li>,
  a: ({ children, href }: { children?: ReactNode; href?: string }) => (
    <ThemedLink href={href ?? ''} withIcon>
      {children}
    </ThemedLink>
  ),
  img: ({ src, alt }: ImgHTMLAttributes<HTMLImageElement>) => {
    if (!src || typeof src !== 'string') return null;
    return <MDXImage src={src} alt={alt} />;
  },
  table: DocsTable,
  thead: DocsThead,
  tr: DocsTr,
  th: DocsTh,
  td: DocsTd,
};

export const CustomMDComponents: Components = {
  h1: ({ id, children }) => (
    <h1 className="mb-6 mt-6 block" id={id}>
      {children}
    </h1>
  ),
  h2: ({ id, children }) => (
    <h2 className="mb-3 mt-10 block" id={id}>
      {children}
    </h2>
  ),
  h3: ({ id, children }) => (
    <h3 className="mb-2 mt-8 block" id={id}>
      {children}
    </h3>
  ),
  h4: ({ id, children }) => (
    <h4 className="mb-2 mt-6 block" id={id}>
      {children}
    </h4>
  ),
  h5: ({ id, children }) => (
    <h5 className="mb-2 mt-2 block" id={id}>
      {children}
    </h5>
  ),
  h6: ({ id, children }) => (
    <h6 className="mb-2 mt-2 block" id={id}>
      {children}
    </h6>
  ),
  p: ({ children }) => (
    <p className="mb-4 mt-3 block leading-relaxed text-gray-800 dark:text-gray-200">
      {children}
    </p>
  ),
  code: ({ children }) => (
    <code className="wrap-break-word whitespace-break-spaces">{children}</code>
  ),
  blockquote: ({ children }) => (
    <blockquote className="mb-4 mt-2 block border-l-sp-gray-300 border-l-4 pl-4">
      {children}
    </blockquote>
  ),
  ul: ({ children }) => (
    <ul className="list-disc pl-6 mb-2 mt-1 [&>li>ul]:list-circle [&>li>ul]:pl-6 [&>li>ul>li>ul]:list-square [&>li>ul>li>ul]:pl-6">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal pl-6 mb-2 mt-1 [&>li>ol]:list-alpha [&>li>ol]:pl-6 [&>li>ol>li>ol]:list-roman [&>li>ol>li>ol]:pl-6">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="mb-1">{children}</li>,
  a: ({ children, href }: { children?: ReactNode; href?: string }) => (
    <ThemedLink href={href ?? ''} withIcon>
      {children}
    </ThemedLink>
  ),
  img: ({ src, alt }: ImgHTMLAttributes<HTMLImageElement>) => {
    if (!src || typeof src !== 'string') return null;
    return <MDXImage src={src} alt={alt} />;
  },
};
