"use client"

import React from 'react'

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link"

export function RoundedButtonLink({href, icon, className}: {href: string, icon: any, className?: string}){
  return(
    <>
      <Link href={href} className={`border-2 border-bw5 dark:border-bw2 bg-bw6 hover:border-bw4 hover:bg-bw5 dark:bg-bw1 dark:hover:border-bw4 dark:hover:bg-bw1 rounded-full h-[50px] w-[50px] relative text-bw2 dark:text-bw3 hover:text-bw1 dark:hover:text-bw4 inline-block align-top ${className}`}><FontAwesomeIcon icon={icon} className="text-2xl absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2" /></Link>
    </>
  )
}

export function RoundedButtonDiv({icon, className}: {icon: any, className?: string}){
  return(
    <>
      <div className={`border-2 border-bw5 dark:border-bw2 bg-bw6 hover:border-bw4 hover:bg-bw5 dark:bg-bw1 dark:hover:border-bw4 dark:hover:bg-bw1 rounded-full h-[50px] w-[50px] relative text-bw2 dark:text-bw3 hover:text-bw1 dark:hover:text-bw4 ${className}`}><FontAwesomeIcon icon={icon} className="text-2xl absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2" /></div>
    </>
  )
}

export function RoundedButton({icon, onClick, className, submit}: {icon: any, onClick?: any, className?: string, submit?: boolean}){
  return(
    <>
      <button onClick={onClick} type={ submit ? "submit" : "button" } className={`border-2 border-bw5 dark:border-bw2 bg-bw6 hover:border-bw4 hover:bg-bw5 dark:bg-bw1 dark:hover:border-bw4 dark:hover:bg-bw1 rounded-full h-[50px] w-[50px] relative text-bw2 dark:text-bw3 hover:text-bw1 dark:hover:text-bw4 inline-block align-top ${className}`}><FontAwesomeIcon icon={icon} className="text-2xl absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2" /></button>
    </>
  )
}

export function SmallRoundedButton({icon, onClick, className}: {icon: any, onClick?: any, className?: string}){
  return(
    <>
      <button onClick={onClick} className={`border-2 border-bw5 dark:border-bw2 bg-bw6 hover:border-bw4 hover:bg-bw5 dark:bg-bw1 dark:hover:border-bw4 dark:hover:bg-bw1 rounded-full w-8 h-8 relative text-bw2 dark:text-bw3 hover:text-bw1 dark:hover:text-bw4 inline-block align-top ${className}`}><FontAwesomeIcon icon={icon} className="text-md absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2" /></button>
    </>
  )
}

export function SmallRoundedButtonLink({href, icon, className}: {href: string, icon: any, className?: string}){
  return(
    <>
      <Link href={href} className={`block rounded-full w-8 h-8 relative ${className}`}><FontAwesomeIcon icon={icon} className="text-md absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2" /></Link>
    </>
  )
}

export function SmallRoundedButtonDiv({icon, className}: {icon: any, className?: string}){
  return(
    <>
      <div className={`border-2 border-bw5 dark:border-bw2 bg-bw6 hover:border-bw4 hover:bg-bw5 dark:bg-bw1 dark:hover:border-bw4 dark:hover:bg-bw1 rounded-full w-8 h-8 relative text-bw2 dark:text-bw3 hover:text-bw1 dark:hover:text-bw4 inline-block align-top ${className}`}><FontAwesomeIcon icon={icon} className="text-md absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2" /></div>
    </>
  )
}