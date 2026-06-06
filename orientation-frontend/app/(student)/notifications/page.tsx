"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Bell, Check, Star, Clock, GraduationCap, TrendingUp, Briefcase, Loader2, ArrowLeft, Inbox, CheckCheck } from "lucide-react"
import { API_BASE_URL } from "@/lib/api/config"
import { useTranslations } from "@/lib/i18n/context"

const NOTIFICATION_ICONS: Record<string, typeof Bell> = {
  GENERAL: Bell,
  RECOMMENDATION: Star,
  REMINDER: Clock,
  NEW_FILIERE: GraduationCap,
  MARKET_UPDATE: TrendingUp,
  JOB_ALERT: Briefcase,
}

function getNotifIcon(type: string) {
  return NOTIFICATION_ICONS[type] || Bell
}

function getNotifColor(type: string): string {
  switch (type) {
    case "RECOMMENDATION": return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300"
    case "REMINDER": return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
    case "NEW_FILIERE": return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
    case "MARKET_UPDATE": return "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300"
    case "JOB_ALERT": return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300"
    default: return "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
  }
}

function getPriorityColor(priority: string): string {
  switch (priority) {
    case "HIGH": return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300"
    case "MEDIUM": return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300"
    case "LOW": return "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
    default: return "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
  }
}

function timeAgo(dateStr: string): string {
  const now = Date.now()
  const date = new Date(dateStr).getTime()
  const diff = now - date
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return "just now"
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Date(dateStr).toLocaleDateString()
}

export default function NotificationsPage() {
  const t = useTranslations()
  const router = useRouter()
  const [notifications, setNotifications] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [markingAll, setMarkingAll] = useState(false)

  const token = typeof window !== "undefined" ? localStorage.getItem("token") ?? "" : ""

  const load = useCallback(async () => {
    if (!token) {
      setLoading(false)
      return
    }
    try {
      const res = await fetch(`${API_BASE_URL}/notifications/me`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      setNotifications(Array.isArray(data) ? data : [])
    } catch (e) {
      console.warn("[notifications] failed to load:", e)
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    load()
  }, [load])

  const markRead = async (id: number) => {
    await fetch(`${API_BASE_URL}/notifications/${id}/read`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    })
    setNotifications((current) =>
      current.map((item) => (item.id === id ? { ...item, readAt: new Date().toISOString() } : item)),
    )
  }

  const markAllRead = async () => {
    setMarkingAll(true)
    try {
      await fetch(`${API_BASE_URL}/notifications/read-all`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      })
      setNotifications((current) =>
        current.map((item) => (item.readAt ? item : { ...item, readAt: new Date().toISOString() })),
      )
    } catch (e) {
      console.warn("[notifications] mark-all failed:", e)
    } finally {
      setMarkingAll(false)
    }
  }

  const unreadCount = notifications.filter((n) => !n.readAt).length

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 mb-2 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" /> {t("common.back")}
          </button>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">{t("notifications.pageTitle")}</h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t("notifications.pageDesc")}</p>
            </div>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                disabled={markingAll}
                className="inline-flex items-center gap-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-all shadow-sm"
              >
                {markingAll ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCheck className="h-4 w-4" />
                )}
                {t("notifications.markAllRead")}
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="space-y-3">
          {loading && (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="rounded-2xl border border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-slate-900 p-5 animate-pulse">
                  <div className="flex gap-3">
                    <div className="h-10 w-10 rounded-xl bg-slate-200 dark:bg-slate-800 flex-shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded-full w-3/4" />
                      <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded-full w-full" />
                      <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded-full w-1/4" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loading && notifications.length === 0 && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
              <div className="h-16 w-16 mx-auto mb-4 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                <Inbox className="h-8 w-8 text-slate-400 dark:text-slate-500" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2">{t("notifications.noNotifications")}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">{t("notifications.noNotificationsDesc")}</p>
            </div>
          )}

          {notifications.map((item) => {
            const Icon = getNotifIcon(item.type)
            const isUnread = !item.readAt
            return (
              <div
                key={item.id}
                className={`rounded-2xl border bg-white dark:bg-slate-900 p-5 transition-all hover:shadow-md ${
                  isUnread
                    ? "border-blue-200 dark:border-blue-800 shadow-sm"
                    : "border-slate-200/80 dark:border-slate-800"
                }`}
              >
                <div className="flex gap-3 sm:gap-4">
                  <div className={`mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${getNotifColor(item.type)}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className={`text-sm sm:text-base ${isUnread ? "font-semibold text-slate-900 dark:text-slate-100" : "font-medium text-slate-700 dark:text-slate-300"}`}>
                            {item.title}
                          </h2>
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium uppercase ${getPriorityColor(item.priority)}`}>
                            {item.priority === "HIGH" ? t("notifications.priority.high") : item.priority === "MEDIUM" ? t("notifications.priority.medium") : t("notifications.priority.low")}
                          </span>
                        </div>
                      </div>
                      {isUnread && (
                        <button
                          onClick={() => markRead(item.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 shrink-0 transition-colors"
                        >
                          <Check className="h-3 w-3" />
                          {t("notifications.markAsRead")}
                        </button>
                      )}
                    </div>
                    <p className={`mt-2 text-sm ${isUnread ? "text-slate-700 dark:text-slate-300" : "text-slate-500 dark:text-slate-400"}`}>
                      {item.message}
                    </p>
                    <div className="mt-3 flex items-center gap-3 text-xs text-slate-400">
                      <span>{timeAgo(item.createdAt)}</span>
                      {item.link && (
                        <button
                          onClick={() => router.push(item.link)}
                          className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          {t("common.view")}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
