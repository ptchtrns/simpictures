"use client"

import React from 'react'

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link"

export function StyledVerticalMenuButtonLink({href, isExternal, icon, text, className}: {href: string, isExternal?: boolean, icon: any, text: string, className?: string}){
  return(
    <>
      <Link href={href} {...(isExternal && { target: "_blank", rel: "noopener noreferrer" })} className={"w-full block py-3 relative text-lg text-bw2 hover:text-bw1 dark:text-bw3 dark:hover:text-bw4 text-left with-rounded "+className}><FontAwesomeIcon icon={icon} /> <span className="absolute left-8">{text}</span></Link>
    </>
  )
}

export function StyledHorizontalMenuButtonLink({icon, href, text, className, isExternal}: {icon: any, href: string, text: string, className?: string, isExternal?: boolean}){
  return(
    <>
      <div className={`block relative grow text-center text-bw2 dark:text-bw3 hover:text-bw1 dark:hover:text-bw4 ${className}`}>
        <FontAwesomeIcon
          icon={icon}
          className="absolute pointer-events-none block left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 sm:top-0 sm:-translate-y-none sm:mt-8"
        />
        <Link href={href} className="h-16 sm:h-auto sm:pt-12 sm:pb-4 block rounded-2xl text-center border-transparent font-normal text-xl w-full" {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          <span className="hidden sm:block">{text}</span>
        </Link>
      </div>
    </>
  )
}

export function StyledVerticalMenuButton({icon, text, className, onClick}: {icon: any, text: string, className?: string, onClick?: () => void}){
  return(
    <>
      <button className={"w-full block py-3 relative text-lg text-bw2 hover:text-bw1 dark:text-bw3 dark:hover:text-bw4 text-left with-rounded "+className} onClick={onClick}><FontAwesomeIcon icon={icon} /> <span className="absolute left-8">{text}</span></button>
    </>
  )
}

export function StyledHorizontalMenuButton({icon, text, className, onClick}: {icon: any, text: string, className?: string, onClick?: () => void}){
  return(
    <>
      <div className={`block relative grow text-center text-bw2 dark:text-bw3 hover:text-bw1 dark:hover:text-bw4 ${className}`}>
        <FontAwesomeIcon
          icon={icon}
          className="absolute pointer-events-none block left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 sm:top-0 sm:-translate-y-none sm:mt-8"
        />
        <button className="h-16 sm:h-auto sm:pt-12 sm:pb-4 block rounded-2xl text-center border-transparent font-normal text-xl w-full" onClick={onClick}>
          <span className="hidden sm:block">{text}</span>
        </button>
      </div>
    </>
  )
}

