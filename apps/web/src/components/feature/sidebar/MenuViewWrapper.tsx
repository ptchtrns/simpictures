import { ReactNode } from 'react';

const MenuViewWrapper = ({ children }: { children: ReactNode }) => {
  return <div className="lg:flex relative">{children}</div>;
};

export default MenuViewWrapper;
