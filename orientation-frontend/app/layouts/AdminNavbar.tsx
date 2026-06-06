"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname, useRouter } from "next/navigation"
import { 
  LayoutDashboard, BarChart3, Users, Building2, Bell, 
  TrendingUp, Settings, LogOut, Menu, X,
  Megaphone
} from "lucide-react"
import { ThemeToggle } from "../components/theme-toggle"
import LanguageSwitcher from "../components/LanguageSwitcher"
import { useAuthUser } from "@/lib/use-auth-user"
import { useState, useEffect } from "react"
import { useTranslations } from "@/lib/i18n/context"
import { API_BASE_URL } from "@/lib/api/config"

const links = [
  { key: "admin.analytics", href: "/admin/analytics", icon: BarChart3 },
  { key: "admin.students", href: "/admin/students", icon: Users },
  { key: "admin.enterprises", href: "/admin/enterprises", icon: Building2 },
  { key: "admin.marketTrends", href: "/market-trends", icon: TrendingUp },
  { key: "admin.notifications", href: "/admin/notifications", icon: Bell },
  { key: "admin.settings", href: "/admin/settings", icon: Settings },
]

export default function AdminNavbar() {
  const t = useTranslations()
  const pathname = usePathname()
  const router = useRouter()
  const { user, logout } = useAuthUser()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    const fetchUnread = () => {
      const token = localStorage.getItem("token")
      if (!token) return
      fetch(`${API_BASE_URL}/notifications/unread-count`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => r.json())
        .then((data) => setUnreadCount(data.count || 0))
        .catch(console.warn)
    }
    fetchUnread()
    const interval = setInterval(fetchUnread, 30000)
    return () => clearInterval(interval)
  }, [])

  const handleLogout = async () => {
    console.log("[AdminNavbar] Logging out...")
    localStorage.removeItem("role")
    await logout("/admin/login")
  }

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 h-16 bg-white/90 dark:bg-slate-950/90 backdrop-blur-xl border-b border-purple-200/80 dark:border-purple-800/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between h-full">
        <Link href="/admin" className="flex items-center hover:opacity-80 transition-opacity shrink-0">
          <Image
            src="/logo-oria.png"
            alt="ORIA Logo"
            width={100}
            height={40}
            priority
            style={{ width: "auto", height: "42px" }}
          />
        </Link>

        <div className="hidden md:flex items-center gap-1">
          {links.map((link) => {
            const Icon = link.icon
            const isActive = pathname === link.href
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? "bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60"
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? "text-purple-600 dark:text-purple-400" : ""}`} />
                <span>{t(link.key)}</span>
              </Link>
            )
          })}
        </div>

        <div className="flex items-center gap-2">
          <LanguageSwitcher compact />
          <ThemeToggle />
          <Link
            href="/admin/notifications"
            className="relative h-9 w-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            <Bell className="h-4 w-4 text-slate-600" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 h-4 min-w-[16px] flex items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white px-1 shadow-sm ring-2 ring-white dark:ring-slate-950">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </Link>

          <div className="relative">
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="h-9 w-9 rounded-xl bg-gradient-to-br from-purple-500 to-violet-600 flex items-center justify-center text-white text-xs font-semibold hover:shadow-md transition-shadow"
            >
              {user.initials}
            </button>
            {dropdownOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setDropdownOpen(false)} />
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl z-20 py-1.5">
                  <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{user.name}</p>
                    <p className="text-xs text-slate-500">{user.email}</p>
                    <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-xs bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300 font-medium">{t("admin.badge")}</span>
                  </div>
                  <Link href="/admin/settings" onClick={() => setDropdownOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
                    <Settings className="h-3.5 w-3.5" /> {t("common.settings")}
                  </Link>
                  <hr className="my-1 border-slate-100 dark:border-slate-800" />
                  <button onClick={handleLogout} className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20">
                    <LogOut className="h-3.5 w-3.5" /> {t("common.logout")}
                  </button>
                </div>
              </>
            )}
          </div>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden h-9 w-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 py-2 space-y-0.5">
          {links.map((link) => {
            const Icon = link.icon
            const isActive = pathname === link.href
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? "bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? "text-purple-600 dark:text-purple-400" : ""}`} />
                {t(link.key)}
              </Link>
            )
          })}
        </div>
      )}
    </nav>
  )
}
