"use client"

import { faLink } from "@fortawesome/free-solid-svg-icons"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import Link from "next/link"
import { ReactNode } from "react"

export function StyledLink({children, href, className, isExternal, withIcon}: {children: ReactNode, href: string, className?: string, isExternal?: boolean, withIcon?: boolean}){
  return(
    <>
      <Link type="button" className={`text-bd2 font-bold hover:text-bd1 ${className}`} href={href} {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        { children }
        { withIcon &&
          <>
            &nbsp;
            <FontAwesomeIcon
              icon={faLink}
              className=""
            />
          </>
        }
      </Link>
    </>
  )
}