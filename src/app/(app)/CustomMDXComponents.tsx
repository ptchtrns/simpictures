import type { MDXComponents } from "mdx/types";
import { StyledLink } from "../components/styledComponents/StyledLink";
import { ReactNode } from "react";
import Image, { ImageProps } from "next/image";

/* export default function CustomMDXComponents(components: MDXComponents): MDXComponents {
  return {
    h1: ({ children }) => (
      <h1 className='mb-6 mt-8 block'>{children}</h1>
    ),
    h2: ({ children }) => (
      <h2 className='mb-4 mt-6 block'>{children}</h2>
    ),
    h3: ({ children }) => (
      <h3 className='mb-3 mt-5 block'>{children}</h3>
    ),
    p: ({ children }) => (
      <p className='mb-4 mt-4 block'>{children}</p>
    ),
    ...components
  }
} */

const CustomMDXComponents: MDXComponents = {
  h1: ({ children }) => <h1 className="mb-6 mt-12 block">{children}</h1>,
  h2: ({ children }) => <h2 className="mb-4 mt-10 block">{children}</h2>,
  h3: ({ children }) => <h3 className="mb-3 mt-8 block">{children}</h3>,
  p: ({ children }) => <p className="mb-4 mt-6 block">{children}</p>,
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
        className="w-full xl:max-w-[50%] max-h-[75vh] h-auto object-cover rounded-lg my-4"
        alt={alt || ""}
        {...rest}
        quality={100}
      />
    );
  },
};

export default CustomMDXComponents;
