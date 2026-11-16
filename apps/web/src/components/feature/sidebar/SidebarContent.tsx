import { ReactNode } from 'react';

const SidebarContent = ({ children }: { children: ReactNode }) => {
  return <section className="grow min-w-0">{children}</section>;
};

export default SidebarContent;
