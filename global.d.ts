declare module "*.html";
declare module "zeptomail"; // zeptomail thing
// src/global.d.ts
declare module "isomorphic-dompurify" {
  import * as DOMPurify from "dompurify";
  export = DOMPurify;
}
