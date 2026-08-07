import { ReactNode } from 'react';

const SidebarLayout = ({ children }: { children: ReactNode }) => {
  return <div className="lg:flex relative">{children}</div>;
};

export default SidebarLayout;
