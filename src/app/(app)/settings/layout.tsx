import type { Metadata } from "next";
import SettingsLayout from "@/components/feature/settings/SettingsLayout";

export const metadata: Metadata = {
  title: "Settings",
};

export default function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <SettingsLayout>{children}</SettingsLayout>;
}
