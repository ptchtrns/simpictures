import { Metadata } from "next";

import BlogPage from "./BlogPage";

export const metadata: Metadata = {
  title: "Blog",
};

export const dynamic = "force-dynamic"; // force revalidation on every request

export default async function Page() {
  return <BlogPage />;
}
