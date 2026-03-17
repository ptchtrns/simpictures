import { ReactNode } from 'react';

const MenuViewContent = ({ children }: { children: ReactNode }) => {
  return <div className="lg:ml-72 grow">{children}</div>;
};

export default MenuViewContent;
