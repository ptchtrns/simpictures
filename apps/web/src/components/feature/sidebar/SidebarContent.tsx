import { ReactNode } from 'react';

const SidebarContent = ({ children }: { children: ReactNode }) => {
  return <section className="grow">{children}</section>;
};

export default SidebarContent;
