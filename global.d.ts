declare module "*.html";
declare module "zeptomail"; // zeptomail thing
// src/global.d.ts
declare module "isomorphic-dompurify" {
  import * as DOMPurify from "dompurify";
  export = DOMPurify;
}
declare module "*.mdx" {
  function Component(): JSX.Element;

  export default Component;
}
