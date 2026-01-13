import FindLayout from "@/components/feature/find/FindLayout";
import { ReactNode } from "react";

export default function Layout({
  children,
}: {
  children: ReactNode;
}) {
  return <FindLayout>{children}</FindLayout>;
}
