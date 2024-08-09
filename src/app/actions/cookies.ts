"use server"

import { cookies } from "next/headers"

export async function allowCookies () {
  console.log("test")
  cookies().set({
    name: 'cookie_consent',
    value: 'accept',
    httpOnly: true,
    path: '/',
    secure: true,
    sameSite: "strict",
    expires: Date.now() + 60*60*24*30
  })
}

export async function cookiesAllowed () {
  return cookies().get("cookie_consent")?.value === "accept"
}