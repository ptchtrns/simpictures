import Link from "next/link";
import { ReactNode } from "react";

export const Tabs = ({ children }: { children: ReactNode }) => {
  return <div className="w-full flex gap-12">{children}</div>;
};

export const Tab = ({
  active,
  href,
  children,
}: {
  active?: boolean;
  href: string;
  children: ReactNode;
}) => {
  return (
    <Link
      href={href}
      className={`relative flex justify-center py-3 ${active ? "font-bold" : "text-color-secondary"}`}
    >
      {children}
      {active && (
        <div className="absolute bottom-0 w-12 h-1 bg-bmain left-1/2 -translate-x-1/2 rounded-full"></div>
      )}
    </Link>
  );
};
