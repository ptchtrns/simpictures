"use client"

import { AuthCheck, checkAuth } from "@/app/actions/auth/checkAuth"
import { createContext, useEffect, useState } from "react"

export const UserContext = createContext<AuthCheck | null>(null)

export default function UserProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [user, setUser] = useState<AuthCheck | null>(null)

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