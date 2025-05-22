import type { MDXComponents } from "mdx/types";
import { StyledLink } from "../components/styledComponents/StyledLink";
import { ImgHTMLAttributes, ReactNode } from "react";
import Image, { ImageProps } from "next/image";
import { Components } from "react-markdown";

export const CustomMDXComponents: MDXComponents = {
  h1: ({ children }) => <h1 className="mb-6 mt-6 block">{children}</h1>,
  h2: ({ children }) => <h2 className="mb-4 mt-4 block">{children}</h2>,
  h3: ({ children }) => <h3 className="mb-3 mt-3 block">{children}</h3>,
  p: ({ children }) => <p className="mb-4 mt-2 block">{children}</p>,
  ul: ({ children }) => <ul className="mb-2 mt-1 list-disc">{children}</ul>,
  li: ({ children }) => <li className="mb-2 mt-1">{children}</li>,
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
  h1: ({ children }) => <h1 className="mb-6 mt-6 block">{children}</h1>,
  h2: ({ children }) => <h2 className="mb-4 mt-4 block">{children}</h2>,
  h3: ({ children }) => <h3 className="mb-3 mt-3 block">{children}</h3>,
  p: ({ children }) => <p className="mb-4 mt-3 block">{children}</p>,
  ul: ({ children }) => <ul className="mb-2 mt-1 list-disc">{children}</ul>,
  li: ({ children }) => <li className="mb-2 mt-1">{children}</li>,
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
