"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { useTranslations } from "@/lib/i18n/context"
import { Card, CardContent, CardHeader, CardTitle } from "@/lib/components/ui/card"
import { Button } from "@/lib/components/ui/button"
import LanguageSwitcher from "@/app/components/LanguageSwitcher"
import {
  Settings,
  Server,
  Shield,
  Users,
  Activity,
  Sun,
  Moon,
  Monitor,
  Check,
  Loader2,
  ChevronRight,
  ChevronLeft,
  Globe,
  Lock,
  Database,
  Wifi,
  Cpu,
  HardDrive,
  FileText,
  UserPlus,
  Building2,
  AlertTriangle,
  Zap,
  RefreshCw,
  Save,
} from "lucide-react"

type SettingsTab = "platform" | "security" | "users" | "health"

const tabs: { id: SettingsTab; icon: typeof Server; labelKey: string }[] = [
  { id: "platform", icon: Server, labelKey: "admin.platformSettings" },
  { id: "security", icon: Shield, labelKey: "admin.securitySettings" },
  { id: "users", icon: Users, labelKey: "admin.userManagement" },
  { id: "health", icon: Activity, labelKey: "admin.systemHealth" },
]

const systemServices = [
  { key: "api", label: "admin.apiStatus", icon: Wifi, status: "online" as const },
  { key: "database", label: "admin.databaseStatus", icon: Database, status: "online" as const },
  { key: "ai", label: "admin.aiServiceStatus", icon: Cpu, status: "online" as const },
  { key: "cache", label: "admin.cacheStatus", icon: HardDrive, status: "online" as const },
]

export default function AdminSettingsPage() {
  const router = useRouter()
  const { theme, setTheme } = useTheme()
  const t = useTranslations()
  const [activeTab, setActiveTab] = useState<SettingsTab>("platform")
  const [authorized, setAuthorized] = useState(false)

  const [platform, setPlatform] = useState({
    systemName: "ORIA",
    maintenanceMode: false,
    aiMode: true,
    sessionTimeout: 30,
    auditLogs: true,
  })
  const [users, setUsers] = useState({
    registrationEnabled: true,
    enterpriseApproval: false,
  })
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  const [health, setHealth] = useState({
    api: { status: "online" as const, latency: "24ms" },
    database: { status: "online" as const, latency: "12ms" },
    ai: { status: "online" as const, latency: "156ms" },
    cache: { status: "online" as const, latency: "2ms" },
  })

  const [simulateAlert, setSimulateAlert] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem("token")
    const role = localStorage.getItem("role")
    if (!token || role !== "ADMIN") {
      router.push("/admin/login")
    } else {
      setAuthorized(true)
    }
  }, [router])

  const handleSave = async () => {
    setSaving(true)
    await new Promise((r) => setTimeout(r, 600))
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
    setSaving(false)
  }

  const simulateHealthCheck = () => {
    setSimulateAlert(true)
    setTimeout(() => setSimulateAlert(false), 3000)
    setHealth({
      api: { status: "online", latency: `${Math.floor(Math.random() * 40 + 10)}ms` },
      database: { status: "online", latency: `${Math.floor(Math.random() * 20 + 5)}ms` },
      ai: { status: Math.random() > 0.2 ? "online" : "online", latency: `${Math.floor(Math.random() * 200 + 50)}ms` },
      cache: { status: "online", latency: `${Math.floor(Math.random() * 5 + 1)}ms` },
    })
  }

  const toggleSwitch = (
    setter: typeof setPlatform | typeof setUsers,
    field: string,
    val: boolean
  ) => {
    setter((prev: any) => ({ ...prev, [field]: val }))
  }

  if (!authorized) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-blue-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
      </div>
    )
  }

  const Toggle = ({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) => (
    <button onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full transition-all duration-300 shrink-0 ${
        checked ? "bg-blue-500" : "bg-gray-600"
      }`}>
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-300 ${
        checked ? "translate-x-5" : ""
      }`} />
    </button>
  )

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
              <Settings className="w-6 h-6 text-blue-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">{t("admin.settings")}</h1>
              <p className="text-sm text-gray-400">{t("settings.themeDesc")}</p>
            </div>
          </div>
          <div className="sm:ml-auto">
            <LanguageSwitcher />
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          <nav className="lg:w-56 shrink-0">
            <div className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
              {tabs.map((tab) => {
                const Icon = tab.icon
                return (
                  <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                      activeTab === tab.id
                        ? "bg-blue-500/15 text-blue-300 border border-blue-500/20 shadow-sm shadow-blue-500/5"
                        : "text-gray-400 hover:text-gray-200 hover:bg-white/5 border border-transparent"
                    }`}>
                    <Icon className="w-4.5 h-4.5 shrink-0" />
                    <span className="hidden lg:inline">{t(tab.labelKey)}</span>
                    {activeTab === tab.id && <ChevronRight className="w-4 h-4 ml-auto hidden lg:block text-blue-500" />}
                  </button>
                )
              })}
            </div>
          </nav>

          <div className="flex-1 min-w-0">
            {activeTab === "platform" && (
              <Card className="bg-gray-900/60 border-gray-800 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Server className="w-5 h-5 text-blue-400" />
                    {t("admin.platformSettings")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">{t("admin.systemName")}</label>
                    <input type="text" value={platform.systemName}
                      onChange={(e) => setPlatform({ ...platform, systemName: e.target.value })}
                      className="w-full px-4 py-2.5 bg-gray-800/80 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all" />
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-xl bg-gray-800/40 border border-gray-700/50 hover:border-gray-600/50 transition-all">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-blue-500/10"><AlertTriangle className="w-4.5 h-4.5 text-blue-400" /></div>
                      <div>
                        <span className="text-sm text-gray-200">{t("admin.maintenanceMode")}</span>
                        <p className="text-xs text-gray-500 mt-0.5">{t("admin.maintenanceModeDesc")}</p>
                      </div>
                    </div>
                    <Toggle checked={platform.maintenanceMode} onChange={(v) => setPlatform({ ...platform, maintenanceMode: v })} />
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-xl bg-gray-800/40 border border-gray-700/50 hover:border-gray-600/50 transition-all">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-blue-500/10"><Zap className="w-4.5 h-4.5 text-blue-400" /></div>
                      <div>
                        <span className="text-sm text-gray-200">{t("admin.aiMode")}</span>
                        <p className="text-xs text-gray-500 mt-0.5">{t("admin.aiModeDesc")}</p>
                      </div>
                    </div>
                    <Toggle checked={platform.aiMode} onChange={(v) => setPlatform({ ...platform, aiMode: v })} />
                  </div>
                  <div className="flex justify-end pt-2 border-t border-gray-800">
                    {saved && <span className="text-sm text-blue-400 flex items-center gap-1 mr-3"><Check className="w-4 h-4" />{t("enterprisePages.settingsSaved")}</span>}
                    <Button onClick={handleSave} disabled={saving}
                      className="bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white shadow-lg shadow-blue-500/20">
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      {t("enterprisePages.saveSettings")}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {activeTab === "security" && (
              <Card className="bg-gray-900/60 border-gray-800 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Lock className="w-5 h-5 text-blue-400" />
                    {t("admin.securitySettings")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">{t("admin.sessionTimeout")}</label>
                    <div className="flex items-center gap-3">
                      <input type="range" min={5} max={120} step={5} value={platform.sessionTimeout}
                        onChange={(e) => setPlatform({ ...platform, sessionTimeout: Number(e.target.value) })}
                        className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500" />
                      <span className="text-sm text-blue-400 font-medium w-12 text-right">{platform.sessionTimeout}m</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">{t("admin.sessionTimeoutDesc")}</p>
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-xl bg-gray-800/40 border border-gray-700/50 hover:border-gray-600/50 transition-all">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-blue-500/10"><FileText className="w-4.5 h-4.5 text-blue-400" /></div>
                      <div>
                        <span className="text-sm text-gray-200">{t("admin.auditLogs")}</span>
                        <p className="text-xs text-gray-500 mt-0.5">{t("admin.auditLogsDesc")}</p>
                      </div>
                    </div>
                    <Toggle checked={platform.auditLogs} onChange={(v) => setPlatform({ ...platform, auditLogs: v })} />
                  </div>
                  <div className="flex justify-end pt-2 border-t border-gray-800">
                    {saved && <span className="text-sm text-blue-400 flex items-center gap-1 mr-3"><Check className="w-4 h-4" />{t("enterprisePages.settingsSaved")}</span>}
                    <Button onClick={handleSave} disabled={saving}
                      className="bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white shadow-lg shadow-blue-500/20">
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      {t("enterprisePages.saveSettings")}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {activeTab === "users" && (
              <Card className="bg-gray-900/60 border-gray-800 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Users className="w-5 h-5 text-blue-400" />
                    {t("admin.userManagement")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="flex items-center justify-between p-4 rounded-xl bg-gray-800/40 border border-gray-700/50 hover:border-gray-600/50 transition-all">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-blue-500/10"><UserPlus className="w-4.5 h-4.5 text-blue-400" /></div>
                      <div>
                        <span className="text-sm text-gray-200">{t("admin.registrationEnabled")}</span>
                        <p className="text-xs text-gray-500 mt-0.5">{t("admin.registrationEnabledDesc")}</p>
                      </div>
                    </div>
                    <Toggle checked={users.registrationEnabled} onChange={(v) => setUsers({ ...users, registrationEnabled: v })} />
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-xl bg-gray-800/40 border border-gray-700/50 hover:border-gray-600/50 transition-all">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-blue-500/10"><Building2 className="w-4.5 h-4.5 text-blue-400" /></div>
                      <div>
                        <span className="text-sm text-gray-200">{t("admin.enterpriseApproval")}</span>
                        <p className="text-xs text-gray-500 mt-0.5">{t("admin.enterpriseApprovalDesc")}</p>
                      </div>
                    </div>
                    <Toggle checked={users.enterpriseApproval} onChange={(v) => setUsers({ ...users, enterpriseApproval: v })} />
                  </div>
                  <div className="flex justify-end pt-2 border-t border-gray-800">
                    {saved && <span className="text-sm text-blue-400 flex items-center gap-1 mr-3"><Check className="w-4 h-4" />{t("enterprisePages.settingsSaved")}</span>}
                    <Button onClick={handleSave} disabled={saving}
                      className="bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white shadow-lg shadow-blue-500/20">
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      {t("enterprisePages.saveSettings")}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {activeTab === "health" && (
              <Card className="bg-gray-900/60 border-gray-800 backdrop-blur-sm">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-white">
                      <Activity className="w-5 h-5 text-blue-400" />
                      {t("admin.systemHealth")}
                    </CardTitle>
                    <Button variant="ghost" size="sm" onClick={simulateHealthCheck}
                      className="text-gray-400 hover:text-blue-300">
                      <RefreshCw className="w-4 h-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {simulateAlert && (
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-sm">
                      <Check className="w-4 h-4" /> All systems operational
                    </div>
                  )}
                  <div className="grid gap-3">
                    {systemServices.map((svc) => {
                      const Icon = svc.icon
                      const h = health[svc.key as keyof typeof health]
                      const isOnline = h.status === "online"
                      return (
                        <div key={svc.key}
                          className="flex items-center justify-between p-4 rounded-xl bg-gray-800/40 border border-gray-700/50 hover:border-gray-600/50 transition-all">
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg ${isOnline ? "bg-emerald-500/10" : "bg-red-500/10"}`}>
                              <Icon className={`w-4.5 h-4.5 ${isOnline ? "text-emerald-400" : "text-red-400"}`} />
                            </div>
                            <div>
                              <span className="text-sm text-gray-200">{t(svc.label)}</span>
                              <p className="text-xs text-gray-500 mt-0.5">{h.latency}</p>
                            </div>
                          </div>
                          <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                            isOnline
                              ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/20"
                              : "bg-red-500/15 text-red-300 border border-red-500/20"
                          }`}>
                            {isOnline ? t("admin.online") : t("admin.offline")}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}


