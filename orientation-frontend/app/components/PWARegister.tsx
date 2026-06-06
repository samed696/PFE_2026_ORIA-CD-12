"use client"

import { useEffect } from "react"

export default function PWARegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return

    navigator.serviceWorker.register("/sw.js").catch((e) => {
      console.warn("[PWA] service worker registration failed:", e)
    })
  }, [])

  return null
}
