import type { Metadata } from "next";
import HomePage from "./HomePage";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Home",
  };
}

export default function Page() {
  return <HomePage />;
}
