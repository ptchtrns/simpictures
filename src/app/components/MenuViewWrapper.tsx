import { ReactNode } from "react";

const MenuViewWrapper = ({children}: {children: ReactNode}) => {
  return (
    <div className="lg:flex">
      {children}
    </div>
  )
}

export default MenuViewWrapper