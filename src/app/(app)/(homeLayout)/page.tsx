import type { Metadata } from "next";
import HomePage from "../../../components/feature/home/HomePage";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Home",
  };
}

export default function Page() {
  return <HomePage />;
}
