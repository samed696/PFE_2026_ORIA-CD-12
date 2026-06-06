"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { useTranslations, useLocale } from "@/lib/i18n/context"
import { Card, CardContent, CardHeader, CardTitle } from "@/lib/components/ui/card"
import { Button } from "@/lib/components/ui/button"
import LanguageSwitcher from "@/app/components/LanguageSwitcher"
import {
  Settings,
  Building2,
  Shield,
  Bell,
  Palette,
  BarChart3,
  Sun,
  Moon,
  Monitor,
  Check,
  Loader2,
  ChevronRight,
  Globe,
  KeyRound,
  Briefcase,
  GraduationCap,
  Users,
  Save,
  ChevronLeft,
  Eye,
  EyeOff,
  TrendingUp,
  Target,
  Sliders,
} from "lucide-react"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"

type SettingsTab = "profile" | "account" | "notifications" | "appearance" | "analytics"

interface CompanyProfile {
  companyName: string
  sector: string
  location: string
  description: string
  website: string
  contactEmail: string
  phone: string
}

const tabs: { id: SettingsTab; icon: typeof Building2; labelKey: string }[] = [
  { id: "profile", icon: Building2, labelKey: "enterprisePages.companyProfile" },
  { id: "account", icon: Shield, labelKey: "enterprisePages.accountSettings" },
  { id: "notifications", icon: Bell, labelKey: "enterprisePages.notificationPreferences" },
  { id: "appearance", icon: Palette, labelKey: "enterprisePages.appearance" },
  { id: "analytics", icon: BarChart3, labelKey: "enterprisePages.analyticsSetup" },
]

const sectors = [
  "Technology", "Finance", "Healthcare", "Education", "Manufacturing",
  "Energy", "Retail", "Consulting", "Real Estate", "Transportation",
]
const skills = [
  "Python", "JavaScript", "Data Analysis", "Project Management", "Machine Learning",
  "UI/UX Design", "DevOps", "Digital Marketing", "Cloud Computing", "Cybersecurity",
]
const hiringInterests = [
  "Internships", "Entry Level", "Mid Level", "Senior Level", "Executive",
  "Freelance", "Contract", "Apprenticeship",
]

export default function EnterpriseSettingsPage() {
  const router = useRouter()
  const { theme, setTheme } = useTheme()
  const { t, locale } = useLocale()
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile")
  const [profile, setProfile] = useState<CompanyProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const [passwords, setPasswords] = useState({ current: "", newPwd: "", confirm: "" })
  const [showPwd, setShowPwd] = useState({ current: false, newPwd: false, confirm: false })
  const [pwdError, setPwdError] = useState("")
  const [pwdSuccess, setPwdSuccess] = useState(false)

  const [notifPrefs, setNotifPrefs] = useState({
    marketTrends: true,
    compatibleStudents: true,
    reminders: true,
    analytics: false,
  })

  const [analyticsPrefs, setAnalyticsPrefs] = useState({
    sectors: ["Technology"],
    skills: ["Python"],
    interests: ["Internships", "Entry Level"],
    sensitivity: 75,
  })

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) { router.push("/enterprise/login"); return }
    fetch(`${API_BASE_URL}/enterprise/profile`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.company) setProfile(data.company)
        else setProfile(data)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [router])

  const handleSaveProfile = useCallback(async () => {
    const token = localStorage.getItem("token")
    if (!token || !profile) return
    setSaving(true)
    try {
      await fetch(`${API_BASE_URL}/enterprise/profile`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(profile),
      })
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch {} finally { setSaving(false) }
  }, [profile])

  const handleChangePassword = useCallback(() => {
    const { current, newPwd, confirm } = passwords
    if (!current || !newPwd || !confirm) { setPwdError("All fields required"); return }
    if (newPwd !== confirm) { setPwdError("Passwords do not match"); return }
    if (newPwd.length < 6) { setPwdError("Password must be at least 6 characters"); return }
    setPwdError("")
    setPwdSuccess(true)
    setPasswords({ current: "", newPwd: "", confirm: "" })
    setTimeout(() => setPwdSuccess(false), 3000)
  }, [passwords])

  const toggleArrItem = (arr: string[], item: string, max: number) =>
    arr.includes(item) ? arr.filter((x) => x !== item) : arr.length < max ? [...arr, item] : arr

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-emerald-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-emerald-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-8">
          <Button variant="ghost" onClick={() => router.push("/enterprise/dashboard")}
            className="text-gray-400 hover:text-white w-fit">
            <ChevronLeft className="w-5 h-5 mr-1" /> {t("common.back")}
          </Button>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-500/20 to-emerald-600/10 border border-emerald-500/20">
              <Settings className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">{t("enterprisePages.settings")}</h1>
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
                        ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/20 shadow-sm shadow-emerald-500/5"
                        : "text-gray-400 hover:text-gray-200 hover:bg-white/5 border border-transparent"
                    }`}>
                    <Icon className="w-4.5 h-4.5 shrink-0" />
                    <span className="hidden lg:inline">{t(tab.labelKey)}</span>
                    {activeTab === tab.id && <ChevronRight className="w-4 h-4 ml-auto hidden lg:block text-emerald-500" />}
                  </button>
                )
              })}
            </div>
          </nav>

          <div className="flex-1 min-w-0">
            {/* Company Profile */}
            {activeTab === "profile" && (
              <Card className="bg-gray-900/60 border-gray-800 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Building2 className="w-5 h-5 text-emerald-400" />
                    {t("enterprisePages.companyProfile")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  {profile && (
                    <>
                      {(["companyName", "industry", "address", "phone"] as const).map((field) => (
                        <div key={field}>
                          <label className="block text-sm font-medium text-gray-300 mb-1.5">
                            {t(`enterprisePages.${field === "companyName" ? "companyName" : field}`)}
                          </label>
                          <input type="text" value={(profile as any)[field === "companyName" ? "companyName" : field === "industry" ? "sector" : field] || ""}
                            onChange={(e) => setProfile({ ...profile, [field === "companyName" ? "companyName" : field === "industry" ? "sector" : field]: e.target.value })}
                            className="w-full px-4 py-2.5 bg-gray-800/80 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all" />
                        </div>
                      ))}
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1.5">{t("enterprisePages.address")}</label>
                        <textarea rows={3} value={profile.location || ""}
                          onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                          className="w-full px-4 py-2.5 bg-gray-800/80 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all resize-none" />
                      </div>
                      <div className="flex items-center justify-end gap-3 pt-2 border-t border-gray-800">
                        {saved && <span className="text-sm text-emerald-400 flex items-center gap-1"><Check className="w-4 h-4" />{t("enterprisePages.settingsSaved")}</span>}
                        <Button onClick={handleSaveProfile} disabled={saving}
                          className="bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white shadow-lg shadow-emerald-500/20">
                          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                          {t("enterprisePages.saveSettings")}
                        </Button>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Account Settings */}
            {activeTab === "account" && (
              <Card className="bg-gray-900/60 border-gray-800 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <KeyRound className="w-5 h-5 text-emerald-400" />
                    {t("enterprisePages.accountSettings")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-500/5 to-emerald-600/5 border border-emerald-500/10">
                    <div className="flex items-center gap-2 text-emerald-300 text-sm mb-1">
                      <Shield className="w-4 h-4" />
                      {t("enterprisePages.securingAccount")}
                    </div>
                  </div>
                  <div className="grid gap-4">
                    {(["current", "newPwd", "confirm"] as const).map((f) => (
                      <div key={f} className="relative">
                        <label className="block text-sm font-medium text-gray-300 mb-1.5">
                          {t(`enterprisePages.${f === "current" ? "currentPassword" : f === "newPwd" ? "newPassword" : "confirmPassword"}`)}
                        </label>
                        <div className="relative">
                          <input type={showPwd[f] ? "text" : "password"} value={passwords[f]}
                            onChange={(e) => setPasswords({ ...passwords, [f]: e.target.value })}
                            className="w-full px-4 py-2.5 pr-10 bg-gray-800/80 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all" />
                          <button type="button" onClick={() => setShowPwd({ ...showPwd, [f]: !showPwd[f] })}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white">
                            {showPwd[f] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  {pwdError && <p className="text-red-400 text-sm">{pwdError}</p>}
                  {pwdSuccess && <p className="text-emerald-400 text-sm flex items-center gap-1"><Check className="w-4 h-4" />{t("enterprisePages.settingsSaved")}</p>}
                  <div className="flex justify-end pt-2 border-t border-gray-800">
                    <Button onClick={handleChangePassword}
                      className="bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white shadow-lg shadow-emerald-500/20">
                      <KeyRound className="w-4 h-4" /> {t("enterprisePages.changePassword")}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Notification Preferences */}
            {activeTab === "notifications" && (
              <Card className="bg-gray-900/60 border-gray-800 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Bell className="w-5 h-5 text-emerald-400" />
                    {t("enterprisePages.notificationPreferences")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {[
                    { key: "marketTrends", icon: TrendingUp, label: "notifyMarketTrends" },
                    { key: "compatibleStudents", icon: Users, label: "notifyCompatibleStudents" },
                    { key: "reminders", icon: Bell, label: "notifyReminders" },
                    { key: "analytics", icon: BarChart3, label: "notifyAnalytics" },
                  ].map(({ key, icon: Icon, label }) => (
                    <div key={key}
                      className="flex items-center justify-between p-4 rounded-xl bg-gray-800/40 border border-gray-700/50 hover:border-gray-600/50 transition-all">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-emerald-500/10">
                          <Icon className="w-4.5 h-4.5 text-emerald-400" />
                        </div>
                        <span className="text-sm text-gray-200">{t(`enterprisePages.${label}`)}</span>
                      </div>
                      <button onClick={() => setNotifPrefs({ ...notifPrefs, [key]: !notifPrefs[key as keyof typeof notifPrefs] })}
                        className={`relative w-11 h-6 rounded-full transition-all duration-300 ${
                          notifPrefs[key as keyof typeof notifPrefs] ? "bg-emerald-500" : "bg-gray-600"
                        }`}>
                        <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-300 ${
                          notifPrefs[key as keyof typeof notifPrefs] ? "translate-x-5" : ""
                        }`} />
                      </button>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Appearance */}
            {activeTab === "appearance" && (
              <Card className="bg-gray-900/60 border-gray-800 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Palette className="w-5 h-5 text-emerald-400" />
                    {t("enterprisePages.appearance")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-3">{t("settings.themeLabel")}</label>
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { value: "system", icon: Monitor, label: "settings.system" },
                        { value: "light", icon: Sun, label: "settings.light" },
                        { value: "dark", icon: Moon, label: "settings.dark" },
                      ].map(({ value, icon: Icon, label }) => (
                        <button key={value} onClick={() => setTheme(value)}
                          className={`flex flex-col items-center gap-2 p-4 rounded-xl border transition-all ${
                            theme === value
                              ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300 shadow-sm shadow-emerald-500/10"
                              : "bg-gray-800/40 border-gray-700 text-gray-400 hover:border-gray-600 hover:text-gray-200"
                          }`}>
                          <Icon className="w-6 h-6" />
                          <span className="text-xs font-medium">{t(label)}</span>
                          {theme === value && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-3">{t("common.languageLabel")}</label>
                    <div className="p-4 rounded-xl bg-gray-800/40 border border-gray-700/50">
                      <LanguageSwitcher />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Analytics Setup */}
            {activeTab === "analytics" && (
              <Card className="bg-gray-900/60 border-gray-800 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <BarChart3 className="w-5 h-5 text-emerald-400" />
                    {t("enterprisePages.analyticsSetup")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2.5">
                      <Briefcase className="w-4 h-4 inline mr-1.5 text-emerald-400" />
                      {t("enterprisePages.preferredSectors")}
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {sectors.map((s) => (
                        <button key={s} onClick={() => setAnalyticsPrefs((p) => ({ ...p, sectors: toggleArrItem(p.sectors, s, 5) }))}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                            analyticsPrefs.sectors.includes(s)
                              ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                              : "bg-gray-800/60 border-gray-700 text-gray-400 hover:border-gray-600"
                          }`}>{s}</button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2.5">
                      <GraduationCap className="w-4 h-4 inline mr-1.5 text-emerald-400" />
                      {t("enterprisePages.trackedSkills")}
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {skills.map((s) => (
                        <button key={s} onClick={() => setAnalyticsPrefs((p) => ({ ...p, skills: toggleArrItem(p.skills, s, 8) }))}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                            analyticsPrefs.skills.includes(s)
                              ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                              : "bg-gray-800/60 border-gray-700 text-gray-400 hover:border-gray-600"
                          }`}>{s}</button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2.5">
                      <Target className="w-4 h-4 inline mr-1.5 text-emerald-400" />
                      {t("enterprisePages.hiringInterests")}
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {hiringInterests.map((h) => (
                        <button key={h} onClick={() => setAnalyticsPrefs((p) => ({ ...p, interests: toggleArrItem(p.interests, h, 4) }))}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                            analyticsPrefs.interests.includes(h)
                              ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                              : "bg-gray-800/60 border-gray-700 text-gray-400 hover:border-gray-600"
                          }`}>{h}</button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2.5 flex items-center gap-2">
                      <Sliders className="w-4 h-4 text-emerald-400" />
                      {t("enterprisePages.matchingSensitivity")}
                      <span className="text-emerald-400 font-bold">{analyticsPrefs.sensitivity}%</span>
                    </label>
                    <input type="range" min={0} max={100} value={analyticsPrefs.sensitivity}
                      onChange={(e) => setAnalyticsPrefs((p) => ({ ...p, sensitivity: Number(e.target.value) }))}
                      className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-emerald-500" />
                    <div className="flex justify-between text-xs text-gray-500 mt-1">
                      <span>0%</span>
                      <span>50%</span>
                      <span>100%</span>
                    </div>
                  </div>
                  <div className="flex justify-end pt-2 border-t border-gray-800">
                    <Button onClick={() => { setSaved(true); setTimeout(() => setSaved(false), 2500) }}
                      className="bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white shadow-lg shadow-emerald-500/20">
                      {saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                      {t("enterprisePages.saveSettings")}
                    </Button>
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
