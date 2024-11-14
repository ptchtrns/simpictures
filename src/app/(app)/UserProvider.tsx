"use client"

import { createContext, useEffect, useState } from "react"
import checkAuth from "../actions/auth/checkAuth"
import CheckAuth from "@/lib/types/CheckAuth"

export const UserContext = createContext<CheckAuth | null>(null)

export default function UserProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [user, setUser] = useState<CheckAuth | null>(null)

  useEffect(() => {
    const fetchAuth = async () => {
      setUser(await checkAuth())
    }

    fetchAuth()
  }, [])

  return(
    <UserContext.Provider value={user}>
      {children}
    </UserContext.Provider>
  )
}