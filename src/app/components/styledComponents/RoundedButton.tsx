"use client"

import React from 'react'

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link"

export function RoundedButtonLink({href, icon, className, contrast}: {href: string, icon: any, className?: string, contrast?: boolean}){
  return(
    <>
      <Link href={href} className={`btn-round with-border-active ${contrast ? "btn-round-contrast" : "btn-round-normal"} ${className}`}><FontAwesomeIcon icon={icon} className="text-lg absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2" /></Link>
    </>
  )
}

export function RoundedButtonDiv({icon, className, contrast}: {icon: any, className?: string, contrast?: boolean}){
  return(
    <>
      <div className={`btn-round with-border-active ${contrast ? "btn-round-contrast" : "btn-round-normal"} ${className}`}><FontAwesomeIcon icon={icon} className="text-lg absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2" /></div>
    </>
  )
}

export function RoundedButton({icon, onClick, className, submit, contrast}: {icon: any, onClick?: any, className?: string, submit?: boolean, contrast?: boolean}){
  return(
    <>
      <button onClick={onClick} type={ submit ? "submit" : "button" } className={`btn-round with-border-active ${contrast ? "btn-round-contrast" : "btn-round-normal"} ${className}`}><FontAwesomeIcon icon={icon} className="text-lg absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2" /></button>
    </>
  )
}

export function SmallRoundedButton({icon, onClick, className, contrast}: {icon: any, onClick?: any, className?: string, contrast?: boolean}){
  return(
    <>
      <button onClick={onClick} className={`btn-round-sm with-border-active ${contrast ? "btn-round-contrast" : "btn-round-normal"} ${className}`}><FontAwesomeIcon icon={icon} className="text-sm absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2" /></button>
    </>
  )
}

export function SmallRoundedButtonLink({href, icon, className, contrast}: {href: string, icon: any, className?: string, contrast?: boolean}){
  return(
    <>
      <Link href={href} className={`block rounded-full with-border-active w-8 h-8 relative ${contrast ? "btn-round-contrast" : "btn-round-normal"} ${className}`}><FontAwesomeIcon icon={icon} className="text-sm absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2" /></Link>
    </>
  )
}

export function SmallRoundedButtonDiv({icon, className, contrast}: {icon: any, className?: string, contrast?: boolean}){
  return(
    <>
      <div className={`btn-round-sm with-border-active ${contrast ? "btn-round-contrast" : "btn-round-normal"} ${className}`}><FontAwesomeIcon icon={icon} className="text-sm absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2" /></div>
    </>
  )
}