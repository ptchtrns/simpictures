"use server"

import { cookies } from "next/headers"

export async function allowCookies () {
  console.log("test")
  cookies().set({
    name: 'cookie_consent',
    value: 'accept',
    httpOnly: true,
    path: '/',
  })
}

export async function cookiesAllowed () {
  return cookies().get("cookie_consent")?.value === "accept"
}