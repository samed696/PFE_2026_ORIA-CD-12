"use client"

import { useEffect, useState } from "react"
import { API_BASE_URL } from "@/lib/api/config"
import { useTranslations } from "@/lib/i18n/context"
import { BarChart3, Loader2, Users, Building2, GraduationCap, FileText } from "lucide-react"

export default function AdminAnalyticsPage() {
  const t = useTranslations()
  const [analytics, setAnalytics] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) return
    fetch(`${API_BASE_URL}/admin/analytics`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((data) => setAnalytics(data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-100 dark:bg-slate-950">
        <Loader2 className="h-8 w-8 animate-spin text-slate-900 dark:text-slate-100" />
      </div>
    )
  }

  const stats = analytics?.stats || analytics

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 p-4 sm:p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">{t("admin.analytics")}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{t("notifications.pageDesc")}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t("admin.students")}</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">{stats?.totalStudents ?? 0}</p>
              </div>
              <Users className="h-8 w-8 text-blue-500/20" />
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t("admin.enterprises")}</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">{stats?.totalEnterprises ?? 0}</p>
              </div>
              <Building2 className="h-8 w-8 text-green-500/20" />
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t("dashboard.totalOffers")}</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">{stats?.totalOffers ?? 0}</p>
              </div>
              <FileText className="h-8 w-8 text-amber-500/20" />
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t("fgCalculator.title")}</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">{stats?.totalFiliereCalculations ?? 0}</p>
              </div>
              <BarChart3 className="h-8 w-8 text-purple-500/20" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">{t("enterprise.studentsByBac")}</h2>
            <div className="space-y-3">
              {stats?.byBacType?.length > 0 ? (
                stats.byBacType.map((item: any, i: number) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{item.bacType || item.type}</span>
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{item._count?._all ?? item.count ?? 0}</span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">{t("common.noData")}</p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">{t("enterprise.interestDomains")}</h2>
            <div className="space-y-3">
              {stats?.popularDomains?.length > 0 ? (
                stats.popularDomains.map((item: any, i: number) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{item.name || item.field}</span>
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{item.count ?? 0}</span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">{t("common.noData")}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
