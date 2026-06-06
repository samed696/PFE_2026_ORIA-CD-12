"use client"

import { createContext, useContext, ReactNode } from "react"
import { useAuthUser, AuthUser } from "@/lib/use-auth-user"

interface AuthContextValue {
  isAuthenticated: boolean
  isLoading: boolean
  logout: (callbackUrl?: string) => Promise<void>
  user: AuthUser
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const auth = useAuthUser()

  return (
    <AuthContext.Provider value={auth}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return ctx
}
