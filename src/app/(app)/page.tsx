import type { Metadata } from "next";
import HomePage from "./HomePage";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Home - SimPictures",
    description:
      "The perfect place for your screenshots. Find all the beauties of virtual aviation. Share flight simulator screenshots with your friends.",
  };
}

export default function Page() {
  return <HomePage />;
}
