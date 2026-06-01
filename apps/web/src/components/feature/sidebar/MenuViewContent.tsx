import { ReactNode } from 'react';

const MenuViewContent = ({ children }: { children: ReactNode }) => {
  return <section className="lg:ml-72 grow">{children}</section>;
};

export default MenuViewContent;
