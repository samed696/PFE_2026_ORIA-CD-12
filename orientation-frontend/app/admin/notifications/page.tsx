"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "@/lib/i18n/context"
import { Card, CardContent, CardHeader, CardTitle } from "@/lib/components/ui/card"
import { Button } from "@/lib/components/ui/button"
import {
  Bell,
  Send,
  ChevronLeft,
  Loader2,
  AlertTriangle,
  UserPlus,
  Activity,
  Building2,
  BarChart3,
  Shield,
  TrendingUp,
  Skull,
  Check,
  X,
  Trash2,
  Edit2,
  Megaphone,
  Users,
  Mail,
  Clock,
  Filter,
  ChevronDown,
  Zap,
  Info,
  AlertCircle,
} from "lucide-react"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"

interface SentNotification {
  id: number
  type: string
  title: string
  message: string
  priority: string
  createdAt: string
  student?: { id: number; firstName: string; lastName: string } | null
}

function getNotifTypeMeta(type: string) {
  switch (type) {
    case "SYSTEM_ALERT":
      return { icon: AlertTriangle, color: "text-red-400", bg: "bg-red-500/10", border: "border-red-500/20", labelKey: "notifications.systemAlert" }
    case "NEW_REGISTRATION":
      return { icon: UserPlus, color: "text-green-400", bg: "bg-green-500/10", border: "border-green-500/20", labelKey: "notifications.newRegistration" }
    case "SUSPICIOUS":
      return { icon: Shield, color: "text-orange-400", bg: "bg-orange-500/10", border: "border-orange-500/20", labelKey: "notifications.suspiciousActivity" }
    case "HIGH_TRAFFIC":
      return { icon: Activity, color: "text-purple-400", bg: "bg-purple-500/10", border: "border-purple-500/20", labelKey: "notifications.highTraffic" }
    case "NEW_ENTERPRISE":
      return { icon: Building2, color: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20", labelKey: "notifications.newEnterprise" }
    case "ANALYTICS_MILESTONE":
      return { icon: BarChart3, color: "text-cyan-400", bg: "bg-cyan-500/10", border: "border-cyan-500/20", labelKey: "notifications.analyticsMilestone" }
    case "HEALTH_WARNING":
      return { icon: AlertTriangle, color: "text-red-400", bg: "bg-red-500/10", border: "border-red-500/20", labelKey: "notifications.healthWarning" }
    default:
      return { icon: Bell, color: "text-gray-400", bg: "bg-gray-500/10", border: "border-gray-500/20", labelKey: "notifications.title" }
  }
}

function getPriorityMeta(priority: string) {
  switch (priority) {
    case "HIGH": return { color: "text-red-400", bg: "bg-red-500/10", border: "border-red-500/20", label: "HIGH" }
    case "MEDIUM": return { color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20", label: "MED" }
    default: return { color: "text-gray-400", bg: "bg-gray-500/10", border: "border-gray-500/20", label: "LOW" }
  }
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return "just now"
  if (mins < 60) return `${mins}m`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h`
  return `${Math.floor(hrs / 24)}d`
}

const notifTypes = [
  { value: "GENERAL", label: "General" },
  { value: "SYSTEM_ALERT", label: "System Alert" },
  { value: "NEW_REGISTRATION", label: "New Registration" },
  { value: "NEW_ENTERPRISE", label: "New Enterprise" },
  { value: "ANALYTICS_MILESTONE", label: "Analytics Milestone" },
  { value: "HIGH_TRAFFIC", label: "High Traffic" },
]

const priorities = ["LOW", "MEDIUM", "HIGH"]

export default function AdminNotificationsPage() {
  const router = useRouter()
  const t = useTranslations()
  const [notifications, setNotifications] = useState<SentNotification[]>([])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [filter, setFilter] = useState<"all" | "unread">("all")

  const [form, setForm] = useState({ type: "GENERAL", title: "", message: "", priority: "MEDIUM" })
  const [formError, setFormError] = useState("")
  const [formSuccess, setFormSuccess] = useState(false)
  const [targetMode, setTargetMode] = useState<"all" | "student">("all")
  const [studentId, setStudentId] = useState("")

  const [authorized, setAuthorized] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem("token")
    const role = localStorage.getItem("role")
    if (!token || role !== "ADMIN") {
      router.push("/admin/login")
    } else {
      setAuthorized(true)
    }
  }, [router])

  const fetchNotifs = useCallback(async () => {
    const token = localStorage.getItem("token")
    if (!token) return
    try {
      const res = await fetch(`${API_BASE_URL}/admin/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      setNotifications(Array.isArray(data) ? data : data.notifications || [])
    } catch {} finally { setLoading(false) }
  }, [])

  useEffect(() => { if (authorized) fetchNotifs() }, [authorized, fetchNotifs])

  const handleSend = useCallback(async () => {
    const token = localStorage.getItem("token")
    if (!token) return
    if (!form.title.trim() || !form.message.trim()) { setFormError("Title and message required"); return }
    setFormError("")
    setSending(true)
    try {
      const body: any = {
        type: form.type,
        title: form.title,
        message: form.message,
        priority: form.priority,
      }
      if (targetMode === "student" && studentId) body.studentId = Number(studentId)
      const res = await fetch(`${API_BASE_URL}/notifications`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error("Failed")
      setFormSuccess(true)
      setForm({ type: "GENERAL", title: "", message: "", priority: "MEDIUM" })
      setStudentId("")
      setTimeout(() => setFormSuccess(false), 3000)
      fetchNotifs()
    } catch { setFormError("Failed to send notification") } finally { setSending(false) }
  }, [form, targetMode, studentId, fetchNotifs])

  if (!authorized) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-blue-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
      </div>
    )
  }

  const filtered = notifications.filter((n) => filter !== "unread")

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-blue-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-8">
          <Button variant="ghost" onClick={() => router.push("/admin")}
            className="text-gray-400 hover:text-white w-fit">
            <ChevronLeft className="w-5 h-5 mr-1" /> {t("common.back")}
          </Button>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-blue-500/20 to-blue-600/10 border border-blue-500/20">
              <Bell className="w-6 h-6 text-blue-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">{t("notifications.pageTitle")}</h1>
              <p className="text-sm text-gray-400">{t("notifications.pageDesc")}</p>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-5 gap-6">
          {/* Send form */}
          <div className="lg:col-span-2">
            <Card className="bg-gray-900/60 border-gray-800 backdrop-blur-sm sticky top-24">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-white text-base">
                  <Send className="w-4.5 h-4.5 text-blue-400" />
                  {t("notifications.sendToAll")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <button onClick={() => setTargetMode("all")}
                    className={`flex-1 py-2 rounded-lg text-xs font-medium border transition-all ${
                      targetMode === "all"
                        ? "bg-blue-500/15 border-blue-500/30 text-blue-300"
                        : "bg-gray-800/60 border-gray-700 text-gray-400"
                    }`}>
                    <Megaphone className="w-3.5 h-3.5 inline mr-1" /> {t("notifications.sendToAll")}
                  </button>
                  <button onClick={() => setTargetMode("student")}
                    className={`flex-1 py-2 rounded-lg text-xs font-medium border transition-all ${
                      targetMode === "student"
                        ? "bg-blue-500/15 border-blue-500/30 text-blue-300"
                        : "bg-gray-800/60 border-gray-700 text-gray-400"
                    }`}>
                    <Users className="w-3.5 h-3.5 inline mr-1" /> {t("notifications.sendToStudent")}
                  </button>
                </div>

                {targetMode === "student" && (
                  <input type="number" placeholder="Student ID" value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-800/80 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all text-sm" />
                )}

                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-800/80 border border-gray-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all text-sm">
                  {notifTypes.map((nt) => (
                    <option key={nt.value} value={nt.value}>{nt.label}</option>
                  ))}
                </select>

                <div className="flex gap-2">
                  {priorities.map((p) => {
                    const pm = getPriorityMeta(p)
                    return (
                      <button key={p} onClick={() => setForm({ ...form, priority: p })}
                        className={`flex-1 py-2 rounded-lg text-xs font-medium border transition-all ${
                          form.priority === p
                            ? `${pm.bg} ${pm.color} ${pm.border}`
                            : "bg-gray-800/60 border-gray-700 text-gray-400"
                        }`}>
                        <Zap className="w-3 h-3 inline mr-1" />{p.charAt(0) + p.slice(1).toLowerCase()}
                      </button>
                    )
                  })}
                </div>

                <input type="text" placeholder={t("notifications.title")} value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-800/80 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all" />

                <textarea rows={4} placeholder={t("common.message")} value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-800/80 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all resize-none" />

                {formError && <p className="text-red-400 text-sm flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" />{formError}</p>}
                {formSuccess && <p className="text-emerald-400 text-sm flex items-center gap-1"><Check className="w-3.5 h-3.5" />{t("enterprisePages.settingsSaved")}</p>}

                <Button onClick={handleSend} disabled={sending}
                  className="w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white shadow-lg shadow-blue-500/20">
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  {t("notifications.sendToAll")}
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Notifications list */}
          <div className="lg:col-span-3">
            <div className="flex items-center gap-2 mb-4">
              <Filter className="w-4 h-4 text-gray-400" />
              {["all", "unread"].map((f) => (
                <button key={f} onClick={() => setFilter(f as any)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                    filter === f
                      ? "bg-blue-500/15 border-blue-500/30 text-blue-300"
                      : "bg-gray-800/40 border-gray-700 text-gray-400 hover:border-gray-600"
                  }`}>
                  {f === "all" ? t("notifications.all") : t("notifications.unread")}
                </button>
              ))}
              <span className="text-xs text-gray-500 ml-auto">{filtered.length} total</span>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => <div key={i} className="h-20 bg-gray-800/50 rounded-xl animate-pulse" />)}
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-gray-800/60 border border-gray-700 flex items-center justify-center">
                  <Bell className="w-7 h-7 text-gray-500" />
                </div>
                <p className="text-sm text-gray-500">{t("notifications.noNotificationsDesc")}</p>
              </div>
            ) : (
              <div className="space-y-2">
                {filtered.map((notif) => {
                  const meta = getNotifTypeMeta(notif.type)
                  const Icon = meta.icon
                  const priMeta = getPriorityMeta(notif.priority)
                  return (
                    <div key={notif.id}
                      className="group p-4 rounded-xl bg-gray-800/30 border border-gray-700/50 hover:border-gray-600/50 transition-all">
                      <div className="flex items-start gap-3.5">
                        <div className={`p-2.5 rounded-xl ${meta.bg} ${meta.border} border shrink-0`}>
                          <Icon className={`w-4.5 h-4.5 ${meta.color}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-medium text-white">{notif.title}</span>
                              <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${priMeta.bg} ${priMeta.color} ${priMeta.border} border`}>
                                {t("notifications.priorityBadge")}: {priMeta.label}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {!notif.student && <span title="Broadcast"><Megaphone className="w-3 h-3 text-blue-400" /></span>}
                              <span className="text-[11px] text-gray-500 whitespace-nowrap">{timeAgo(notif.createdAt)}</span>
                            </div>
                          </div>
                          <p className="text-sm text-gray-400 mt-0.5 line-clamp-2">{notif.message}</p>
                          <div className="flex items-center gap-3 mt-2">
                            <span className="text-[11px] text-gray-500">{t(meta.labelKey)}</span>
                            {notif.student && (
                              <span className="text-[11px] text-gray-500">
                                <Mail className="w-3 h-3 inline mr-0.5" />
                                {notif.student.firstName} {notif.student.lastName}
                              </span>
                            )}
                            <div className="ml-auto flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button className="p-1 rounded-md hover:bg-gray-700 text-gray-400 hover:text-white">
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button className="p-1 rounded-md hover:bg-red-500/10 text-gray-400 hover:text-red-400">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
