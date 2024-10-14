import { ReactNode } from "react";

const MenuViewContent = ({children}: {children: ReactNode}) => {
  return (
    <div className="md:grow">
      {children}
    </div>
  )
}

export default MenuViewContent