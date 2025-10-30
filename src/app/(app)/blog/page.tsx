import { Metadata } from "next";

import BlogPage from "./BlogPage";

export const metadata: Metadata = {
  title: "Blog",
};

// force-dynamic was disabled here for nextjs 16 update

export default async function Page() {
  return <BlogPage />;
}
