"use client"

import { useRouter } from "next/navigation"
import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { Loader2, BarChart3, TrendingUp, User, Trash2 } from "lucide-react"
import { Card, CardContent } from "lib/components/ui/card"
import { API_BASE_URL } from "@/lib/api/config"
import { useTranslations } from "@/lib/i18n/context"
import { useAuth } from "@/lib/auth-context"

export default function Dashboard() {
  const t = useTranslations()
  interface FiliereData { id: string; program: string; institution: string; domain: string }
  interface ComparisonData { filiereName: string; date: string; tScore: string; lastScore: string; probability: number }
  const [filieres, setFilieres] = useState<FiliereData[]>([])
  const [comparison, setComparison] = useState<ComparisonData | null>(null)
  const [dataLoading, setDataLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [fgScore, setFgScore] = useState<number | null>(null)

  const router = useRouter()
  const { data: session, status } = useSession()
  const { user } = useAuth()

  useEffect(() => {
    const token = localStorage.getItem("token")

    if (!token && !session) {
      router.push("/login")
      return
    }

    setDataLoading(true)

    // ✅ filieres
    fetch(`${API_BASE_URL}/student/me/orientation`)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then(data => {
        setFilieres(Array.isArray(data) ? data : [])
      })
      .catch((err) => console.error("[Dashboard] Failed to fetch filieres:", err))
      .finally(() => setDataLoading(false))
  }, [status, session, router, t])

  // Load FG score from localStorage (user-scoped)
  useEffect(() => {
    const fg = user?.email ? localStorage.getItem(`FG_${user.email}`) : localStorage.getItem("FG");
    if (fg) {
      setFgScore(Number(fg));
    }
  }, [user?.email]);

  // Load comparison data automatically from localStorage
  useEffect(() => {
    const compKey = user?.email ? `comparisonData_${user.email}` : null;
    if (!compKey) return;
    const data = localStorage.getItem(compKey)
    if (data) {
      setComparison(JSON.parse(data))
    }
  }, [user?.email])

  const handleDeleteComparison = () => {
    const compKey = user?.email ? `comparisonData_${user.email}` : null;
    if (compKey) localStorage.removeItem(compKey)
    setComparison(null)
  }

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return ""
    try {
      const d = new Date(dateStr)
      return d.toLocaleDateString("fr-TN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    } catch (err) {
      console.warn("[Dashboard] Failed to format date:", err)
      return ""
    }
  }

  if (status === "loading" || dataLoading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-screen bg-slate-100 dark:bg-slate-950">
        <Loader2 className="h-8 w-8 animate-spin text-slate-900 dark:text-slate-100" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-screen bg-slate-100 dark:bg-slate-950">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
          <button onClick={() => window.location.reload()} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors">
            {t("common.retry")}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-slate-50 to-white px-4 py-8 sm:py-10 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="mx-auto max-w-7xl">
        {/* TOP */}
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between mb-10">
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">{t("dashboard.title")}</h1>
            <p className="max-w-2xl text-sm text-slate-500 dark:text-slate-400">
              {t("dashboard.subtitle")}
            </p>
          </div>

        </div>

        {/* User Info */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card className="rounded-3xl border border-slate-200/80 bg-white shadow-lg transition-all duration-200 hover:shadow-xl dark:border-slate-800 dark:bg-slate-900/95">
              <CardContent className="p-6 space-y-4">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-300">
                  <BarChart3 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{t("dashboard.fgScore")}</p>
                  <p className="text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-2">{fgScore ?? user.fg ?? 0}</p>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-3xl border border-slate-200/80 bg-white shadow-lg transition-all duration-200 hover:shadow-xl dark:border-slate-800 dark:bg-slate-900/95">
              <CardContent className="p-6 space-y-4">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{t("dashboard.bacType")}</p>
                  <p className="text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-2">
                    {user.bacType || "-"}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-3xl border border-slate-200/80 bg-white shadow-lg transition-all duration-200 hover:shadow-xl dark:border-slate-800 dark:bg-slate-900/95">
              <CardContent className="p-6 space-y-4">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
                  <TrendingUp className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{t("dashboard.average")}</p>
                  <p className="text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-2">
                    {user.bacAverage ?? 0}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        {/* Comparison Section */}
        <Card className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_24px_70px_-30px_rgba(15,23,42,0.35)] dark:border-slate-800 dark:bg-slate-900/90">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">{t("dashboard.latestCalculation")}</h2>
              {comparison && (
                <button
                  onClick={handleDeleteComparison}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 transition-colors"
                  title="Supprimer"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Supprimer</span>
                </button>
              )}
            </div>

            {comparison ? (
              <>
                <p className="text-lg font-semibold text-blue-600 dark:text-blue-400 mb-1">
                  {comparison.filiereName}
                </p>
                {comparison.date && (
                  <p className="text-xs text-slate-400 dark:text-slate-500 mb-4">
                    {formatDate(comparison.date)}
                  </p>
                )}
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Card className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_24px_70px_-30px_rgba(15,23,42,0.35)] dark:border-slate-800 dark:bg-slate-900/90">
                    <CardContent className="p-4 text-center">
                      <h3 className="text-sm text-slate-500 dark:text-slate-400">{t("dashboard.yourScore")}</h3>
                      <p className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                        {comparison.tScore != null ? parseFloat(comparison.tScore).toFixed(2) : "-"}
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_24px_70px_-30px_rgba(15,23,42,0.35)] dark:border-slate-800 dark:bg-slate-900/90">
                    <CardContent className="p-4 text-center">
                      <h3 className="text-sm text-slate-500 dark:text-slate-400">{t("dashboard.lastYearScore")}</h3>
                      <p className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                        {comparison.lastScore != null ? parseFloat(comparison.lastScore).toFixed(2) : "-"}
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_24px_70px_-30px_rgba(15,23,42,0.35)] dark:border-slate-800 dark:bg-slate-900/90">
                    <CardContent className="p-4 text-center">
                      <h3 className="text-sm text-slate-500 dark:text-slate-400">{t("dashboard.acceptanceProbability")}</h3>
                      <p className={`text-xl font-bold mt-1 ${
                        comparison.probability == null
                          ? "text-slate-400 dark:text-slate-500"
                          : comparison.probability >= 70
                          ? "text-green-600 dark:text-green-400"
                          : comparison.probability >= 40
                          ? "text-orange-600 dark:text-orange-400"
                          : "text-red-600 dark:text-red-400"
                      }`}>
                        {comparison.probability != null ? `${comparison.probability}%` : "-"}
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </>
            ) : (
              <p className="text-slate-500 dark:text-slate-400 text-center py-8">
                {t("dashboard.noCalculationData")}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
