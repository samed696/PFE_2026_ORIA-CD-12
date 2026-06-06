"use client"

import { useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import { useAuth } from "@/lib/auth-context"

export default function StudentRouteGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const { isAuthenticated, isLoading, logout, user } = useAuth()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return
    if (isLoading) return

    if (!isAuthenticated) {
      router.replace("/login")
      return
    }

    const role = typeof window !== "undefined" ? window.localStorage.getItem("role") : null
    if (role && role !== "STUDENT") {
      router.replace("/access-denied")
    }
  }, [mounted, isAuthenticated, isLoading, router])

  if (isLoading) {
    return null
  }

  if (!isAuthenticated) {
    return null
  }

  const role = typeof window !== "undefined" ? window.localStorage.getItem("role") : null
  if (role && role !== "STUDENT") {
    return null
  }

  return <>{children}</>
}
