import type { Metadata } from "next";
import Settings from "./Settings";

export const metadata: Metadata = {
  title: "Settings",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <Settings>{children}</Settings>;
}
