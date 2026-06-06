"use client"

import { useEffect, useState } from "react"
import { API_BASE_URL } from "@/lib/api/config"
import { useTranslations } from "@/lib/i18n/context"
import { Loader2, Building2, Briefcase, Mail, Globe } from "lucide-react"

export default function AdminEnterprisesPage() {
  const t = useTranslations()
  const [enterprises, setEnterprises] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) return
    fetch(`${API_BASE_URL}/admin/enterprises`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((data) => setEnterprises(Array.isArray(data) ? data : []))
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 p-4 sm:p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">{t("admin.enterprises")}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{enterprises.length} {t("enterprise.compatibleStudents")}</p>
        </div>

        <div className="grid gap-4">
          {enterprises.map((e: any) => (
            <div key={e.id} className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center shrink-0">
                    <Building2 className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg text-slate-900 dark:text-slate-100">{e.name}</h3>
                    <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-slate-500">
                      {e.sector && <span>{e.sector}</span>}
                      {e.location && <span>{e.location}</span>}
                    </div>
                    <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-slate-500">
                      {e.contactEmail && (
                        <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{e.contactEmail}</span>
                      )}
                      {e.website && (
                        <span className="flex items-center gap-1"><Globe className="h-3 w-3" />{e.website}</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                    <Briefcase className="h-3 w-3" /> {e._count?.jobOffers ?? e.jobOffers?.length ?? 0} {t("dashboard.totalOffers")}
                  </span>
                </div>
              </div>
            </div>
          ))}
          {enterprises.length === 0 && (
            <div className="text-center py-12 text-sm text-slate-500">{t("common.noData")}</div>
          )}
        </div>
      </div>
    </div>
  )
}
