"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "@/lib/i18n/context"
import { Card, CardContent, CardHeader, CardTitle } from "@/lib/components/ui/card"
import { Button } from "@/lib/components/ui/button"
import {
  Bell,
  Briefcase,
  Star,
  TrendingUp,
  ChevronLeft,
  Check,
  Loader2,
  Inbox,
  Clock,
  AlertTriangle,
  Info,
  BarChart3,
  Zap,
  GraduationCap,
  Filter,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronRight,
  Megaphone,
  Building2,
  Sparkles,
} from "lucide-react"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"

interface Notification {
  id: number
  type: string
  title: string
  message: string
  readAt: string | null
  createdAt: string
  priority: "HIGH" | "MEDIUM" | "LOW"
  link?: string | null
}

type FilterMode = "all" | "unread" | "job" | "market"

const filterOptions: { key: FilterMode; labelKey: string }[] = [
  { key: "all", labelKey: "enterprisePages.filterAll" },
  { key: "unread", labelKey: "enterprisePages.filterUnread" },
  { key: "job", labelKey: "enterprisePages.filterJobAlerts" },
  { key: "market", labelKey: "enterprisePages.filterMarketUpdates" },
]

function getNotifMeta(type: string) {
  switch (type) {
    case "JOB_ALERT":
      return { icon: Briefcase, color: "text-red-400", bg: "bg-red-500/10", border: "border-red-500/20", label: "notifications.jobAlert" }
    case "RECOMMENDATION":
      return { icon: Star, color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20", label: "notifications.recommendation" }
    case "MARKET_UPDATE":
      return { icon: TrendingUp, color: "text-purple-400", bg: "bg-purple-500/10", border: "border-purple-500/20", label: "notifications.marketUpdate" }
    case "NEW_FILIERE":
      return { icon: GraduationCap, color: "text-green-400", bg: "bg-green-500/10", border: "border-green-500/20", label: "notifications.newFiliere" }
    case "REMINDER":
      return { icon: Clock, color: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20", label: "notifications.reminder" }
    default:
      return { icon: Bell, color: "text-gray-400", bg: "bg-gray-500/10", border: "border-gray-500/20", label: "notifications.title" }
  }
}

function getNotifCategory(type: string): "info" | "warning" | "success" | "analytics" | "marketTrend" {
  switch (type) {
    case "JOB_ALERT": return "success"
    case "RECOMMENDATION": return "info"
    case "MARKET_UPDATE": return "marketTrend"
    case "NEW_FILIERE": return "info"
    case "REMINDER": return "warning"
    default: return "info"
  }
}

function getPriorityMeta(priority: string) {
  switch (priority) {
    case "HIGH": return { color: "text-red-400", bg: "bg-red-500/10", border: "border-red-500/20" }
    case "MEDIUM": return { color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20" }
    default: return { color: "text-gray-400", bg: "bg-gray-500/10", border: "border-gray-500/20" }
  }
}

function timeAgo(dateStr: string, t: (key: string) => string): string {
  const now = Date.now()
  const d = new Date(dateStr).getTime()
  const diff = now - d
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return t("common.justNow") || "just now"
  if (mins < 60) return `${mins}m`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h`
  const days = Math.floor(hrs / 24)
  if (days < 7) return `${days}d`
  return new Date(dateStr).toLocaleDateString()
}

export default function EnterpriseNotificationsPage() {
  const router = useRouter()
  const t = useTranslations()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<FilterMode>("all")
  const [grouped, setGrouped] = useState(true)
  const [collapsedTypes, setCollapsedTypes] = useState<Set<string>>(new Set())

  const fetchNotifs = useCallback(async () => {
    const token = localStorage.getItem("token")
    if (!token) { router.push("/enterprise/login"); return }
    try {
      const res = await fetch(`${API_BASE_URL}/notifications/me`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      setNotifications(Array.isArray(data) ? data : data.notifications || [])
    } catch {} finally { setLoading(false) }
  }, [router])

  useEffect(() => { fetchNotifs() }, [fetchNotifs])

  const markAsRead = useCallback(async (id: number) => {
    const token = localStorage.getItem("token")
    if (!token) return
    try {
      await fetch(`${API_BASE_URL}/notifications/${id}/read`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      })
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n)))
    } catch {}
  }, [])

  const markAllRead = useCallback(async () => {
    const token = localStorage.getItem("token")
    if (!token) return
    try {
      await fetch(`${API_BASE_URL}/notifications/read-all`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      })
      setNotifications((prev) => prev.map((n) => ({ ...n, readAt: new Date().toISOString() })))
    } catch {}
  }, [])

  const filtered = notifications.filter((n) => {
    if (filter === "unread") return !n.readAt
    if (filter === "job") return n.type === "JOB_ALERT"
    if (filter === "market") return n.type === "MARKET_UPDATE"
    return true
  })

  const unreadCount = notifications.filter((n) => !n.readAt).length

  const groupedByType: Record<string, Notification[]> = {}
  filtered.forEach((n) => {
    const cat = n.type || "GENERAL"
    if (!groupedByType[cat]) groupedByType[cat] = []
    groupedByType[cat].push(n)
  })

  const typeOrder = ["JOB_ALERT", "RECOMMENDATION", "MARKET_UPDATE", "NEW_FILIERE", "REMINDER", "GENERAL"]

  const toggleGroup = (type: string) => {
    setCollapsedTypes((prev) => {
      const next = new Set(prev)
      next.has(type) ? next.delete(type) : next.add(type)
      return next
    })
  }

  const CategoryBadge = ({ type }: { type: string }) => {
    const cat = getNotifCategory(type)
    const colors: Record<string, string> = {
      success: "bg-emerald-500/15 text-emerald-300 border-emerald-500/20",
      info: "bg-blue-500/15 text-blue-300 border-blue-500/20",
      warning: "bg-amber-500/15 text-amber-300 border-amber-500/20",
      analytics: "bg-purple-500/15 text-purple-300 border-purple-500/20",
      marketTrend: "bg-rose-500/15 text-rose-300 border-rose-500/20",
    }
    return (
      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${colors[cat] || colors.info}`}>
        {t(`notificationTypes.${cat}`)}
      </span>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-emerald-950 flex items-center justify-center">
        <div className="space-y-4 w-full max-w-md px-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-gray-800/50 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-emerald-950">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-8">
          <Button variant="ghost" onClick={() => router.push("/enterprise/dashboard")}
            className="text-gray-400 hover:text-white w-fit">
            <ChevronLeft className="w-5 h-5 mr-1" /> {t("common.back")}
          </Button>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-500/20 to-emerald-600/10 border border-emerald-500/20">
              <Bell className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-white">{t("notifications.pageTitle")}</h1>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    {unreadCount}
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-400">{t("notifications.pageDesc")}</p>
            </div>
          </div>
          <div className="sm:ml-auto flex gap-2">
            <button onClick={() => setGrouped(!grouped)}
              className={`p-2 rounded-lg border transition-all ${
                grouped ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300" : "bg-gray-800/60 border-gray-700 text-gray-400"
              }`} title={grouped ? "Ungroup" : "Group by type"}>
              <Filter className="w-4 h-4" />
            </button>
            {unreadCount > 0 && (
              <Button variant="ghost" size="sm" onClick={markAllRead}
                className="text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 text-xs">
                <Check className="w-3.5 h-3.5 mr-1" /> {t("notifications.markAllRead")}
              </Button>
            )}
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
          {filterOptions.map((opt) => (
            <button key={opt.key} onClick={() => setFilter(opt.key)}
              className={`px-4 py-2 rounded-xl text-sm font-medium border transition-all whitespace-nowrap ${
                filter === opt.key
                  ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30 shadow-sm"
                  : "bg-gray-800/40 text-gray-400 border-gray-700 hover:border-gray-600 hover:text-gray-200"
              }`}>
              {t(opt.labelKey)}
              {opt.key === "unread" && unreadCount > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 text-[10px] rounded-full bg-emerald-500/20 text-emerald-300">
                  {unreadCount}
                </span>
              )}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gray-800/60 border border-gray-700 flex items-center justify-center">
              <Inbox className="w-8 h-8 text-gray-500" />
            </div>
            <h3 className="text-lg font-semibold text-gray-300 mb-1">{t("notifications.noNotifications")}</h3>
            <p className="text-sm text-gray-500">{t("notifications.noNotificationsDesc")}</p>
          </div>
        ) : grouped ? (
          <div className="space-y-4">
            {typeOrder.filter((t) => groupedByType[t]?.length).map((type) => {
              const items = groupedByType[type]
              const meta = getNotifMeta(type)
              const Icon = meta.icon
              const isCollapsed = collapsedTypes.has(type)
              return (
                <div key={type}>
                  <button onClick={() => toggleGroup(type)}
                    className="flex items-center gap-2 w-full px-1 py-2 text-sm font-medium text-gray-400 hover:text-gray-200 transition-colors">
                    {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    <Icon className={`w-4 h-4 ${meta.color}`} />
                    <span className="text-gray-300">{t(meta.label)}</span>
                    <span className="text-xs text-gray-500">({items.length})</span>
                  </button>
                  {!isCollapsed && (
                    <div className="space-y-2 ml-6">
                      {items.map((notif) => (
                        <NotifCard key={notif.id} notif={notif} onMarkRead={markAsRead} t={t} CategoryBadge={CategoryBadge} />
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((notif) => (
              <NotifCard key={notif.id} notif={notif} onMarkRead={markAsRead} t={t} CategoryBadge={CategoryBadge} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function NotifCard({
  notif,
  onMarkRead,
  t,
  CategoryBadge,
}: {
  notif: Notification
  onMarkRead: (id: number) => void
  t: (key: string) => string
  CategoryBadge: React.ComponentType<{ type: string }>
}) {
  const meta = getNotifMeta(notif.type)
  const Icon = meta.icon
  const priMeta = getPriorityMeta(notif.priority)
  const isUnread = !notif.readAt

  return (
    <div className={`group relative p-4 rounded-xl border transition-all duration-200 ${
      isUnread
        ? "bg-emerald-500/[0.03] border-emerald-500/15 hover:border-emerald-500/30"
        : "bg-gray-800/30 border-gray-700/50 hover:border-gray-600/50"
    }`}>
      <div className="flex items-start gap-3.5">
        <div className={`p-2.5 rounded-xl ${meta.bg} ${meta.border} border shrink-0 ${isUnread ? "shadow-sm shadow-emerald-500/10" : ""}`}>
          <Icon className={`w-5 h-5 ${meta.color}`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-sm font-medium ${isUnread ? "text-white" : "text-gray-300"}`}>
                {notif.title}
              </span>
              <CategoryBadge type={notif.type} />
              {notif.priority === "HIGH" && (
                <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${priMeta.bg} ${priMeta.color} ${priMeta.border} border`}>
                  {t("notifications.priority.high")}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {isUnread && <span className="w-2 h-2 rounded-full bg-emerald-400" />}
              <span className="text-[11px] text-gray-500 whitespace-nowrap">{timeAgo(notif.createdAt, t)}</span>
            </div>
          </div>
          <p className="text-sm text-gray-400 mt-1 leading-relaxed line-clamp-2">{notif.message}</p>
          <div className="flex items-center gap-2 mt-2.5">
            {isUnread && (
              <button onClick={() => onMarkRead(notif.id)}
                className="flex items-center gap-1 text-[11px] text-emerald-400 hover:text-emerald-300 opacity-0 group-hover:opacity-100 transition-opacity">
                <Check className="w-3 h-3" /> {t("notifications.markAsRead")}
              </button>
            )}
            {notif.link && (
              <a href={notif.link}
                className="flex items-center gap-1 text-[11px] text-blue-400 hover:text-blue-300">
                <ChevronRight className="w-3 h-3" /> View details
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
