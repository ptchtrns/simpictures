import type { MDXComponents } from "mdx/types";
import { StyledLink } from "../components/styledComponents/StyledLink";
import { ImgHTMLAttributes, ReactNode } from "react";
import Image, { ImageProps } from "next/image";
import { Components } from "react-markdown";

export const CustomMDXComponents: MDXComponents = {
  h1: ({ id, children }) => (
    <h1 className="mb-6 mt-6 block" id={id}>
      {children}
    </h1>
  ),
  h2: ({ id, children }) => (
    <h2 className="mb-4 mt-4 block" id={id}>
      {children}
    </h2>
  ),
  h3: ({ id, children }) => (
    <h3 className="mb-3 mt-3 block" id={id}>
      {children}
    </h3>
  ),
  p: ({ children }) => <p className="mb-4 mt-2 block">{children}</p>,
  code: ({ children }) => (
    <code className="break-words whitespace-break-spaces">{children}</code>
  ),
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
    <StyledLink href={href ?? ""} withIcon>
      {children}
    </StyledLink>
  ),
  img: (props: ImageProps) => {
    const { alt, ...rest } = props;
    return (
      <Image
        width={1000}
        height={1000}
        className="w-full xl:max-w-[70%] max-h-[75vh] h-auto object-cover rounded-lg my-6"
        alt={alt || ""}
        {...rest}
        quality={100}
      />
    );
  },
};

export const CustomMDComponents: Components = {
  h1: ({ id, children }) => (
    <h1 className="mb-6 mt-6 block" id={id}>
      {children}
    </h1>
  ),
  h2: ({ id, children }) => (
    <h2 className="mb-4 mt-4 block" id={id}>
      {children}
    </h2>
  ),
  h3: ({ id, children }) => (
    <h3 className="mb-3 mt-3 block" id={id}>
      {children}
    </h3>
  ),
  p: ({ children }) => <p className="mb-4 mt-3 block">{children}</p>,
  code: ({ children }) => (
    <code className="break-words whitespace-break-spaces">{children}</code>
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
    <StyledLink href={href ?? ""} withIcon>
      {children}
    </StyledLink>
  ),
  img: (props: ImgHTMLAttributes<HTMLImageElement>) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { src, alt, width, height, ...rest } = props;
    if (!src || typeof src !== "string") return null;
    return (
      <Image
        src={src}
        width={1000}
        height={1000}
        className="w-full xl:max-w-[50%] max-h-[75vh] h-auto object-cover rounded-lg my-4"
        alt={alt || ""}
        {...rest}
        quality={100}
      />
    );
  },
};
