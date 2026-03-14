import { Metadata } from "next";
import DisplayTermsMarkdown from "./DisplayTermsMarkdown";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Read the terms of service for using SimPictures.",
};

export default async function Page() {
  return <DisplayTermsMarkdown />;
}
