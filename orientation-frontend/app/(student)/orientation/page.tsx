"use client"

import { useEffect, useState, useMemo, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Input } from "@/lib/components/ui/input"
import { Select } from "@/lib/components/ui/select"
import { Card, CardContent } from "@/lib/components/ui/card"
import { API_BASE_URL } from "@/lib/api/config"
import { useTranslations } from "@/lib/i18n/context"
import { useAuth } from "@/lib/auth-context"
import { FacultyCard } from "./FacultyCard"

type ActiveTab = "all" | "compatible" | "close" | "difficult"

export default function Orientation() {
  const t = useTranslations()
  const [search, setSearch] = useState("")
  const [domainFilter, setDomainFilter] = useState("")
  const [institutionFilter, setInstitutionFilter] = useState("")
  const [bacTypeFilter, setBacTypeFilter] = useState("")
  const [scoreInput, setScoreInput] = useState("")
  const [activeTab, setActiveTab] = useState<ActiveTab>("all")
  const [hideDistant, setHideDistant] = useState(true)

  interface FiliereItem { id: string; program: string; institution: string; domain: string; bacTypes: Array<{ type: string; lastScore: number }> }

  const [filieres, setFilieres] = useState<FiliereItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const router = useRouter()
  const { user } = useAuth()

  useEffect(() => {
    fetch(`${API_BASE_URL}/student/me/orientation`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        const safeFilieres = Array.isArray(data) ? data : [];
        setFilieres(safeFilieres);
      })
      .catch((err) => {
        console.error("[Orientation] Failed to fetch filieres:", err);
        setFilieres([]);
        setError("Failed to load programs");
      })
      .finally(() => setLoading(false))
  }, [])

  const uniqueInstitutions = useMemo(() => {
    if (!Array.isArray(filieres)) return []
    const institutions = filieres.map((f) => f.institution).filter(Boolean)
    return [...new Set(institutions)].sort()
  }, [filieres])

  const uniqueBacTypes = useMemo(() => {
    if (!Array.isArray(filieres)) return []
    const bacTypes = filieres
      .flatMap((f) => f.bacTypes?.map((bt: any) => bt.type) || [])
      .filter(Boolean)
    return [...new Set(bacTypes)].sort()
  }, [filieres])

  const getTargetBacType = useCallback(
    (bacTypeOverride?: string) => {
      return bacTypeOverride || user.bacType || null
    },
    [user]
  )

  const getLastScoreValue = useCallback(
    (f: any, bacTypeOverride?: string): number | null => {
      const targetBacType = getTargetBacType(bacTypeOverride)
      if (!targetBacType) return null
      const bacTypeData = f.bacTypes?.find(
        (bt: any) => bt.type?.toLowerCase() === targetBacType.toLowerCase()
      )
      if (bacTypeData && bacTypeData.lastScore != null) {
        return Number(bacTypeData.lastScore)
      }
      return null
    },
    [getTargetBacType]
  )

  const getLastScoreDisplay = useCallback(
    (f: any, bacTypeOverride?: string): string => {
      const score = getLastScoreValue(f, bacTypeOverride)
      if (score != null) return score.toFixed(2)
      return t("orientation.notAvailable")
    },
    [getLastScoreValue, t]
  )

  const studentScore = useMemo(() => {
    if (scoreInput === "") return null
    const parsed = parseFloat(scoreInput)
    return isNaN(parsed) ? null : parsed
  }, [scoreInput])

  const getRecommendation = useCallback(
    (diff: number | null): { level: ActiveTab | "possible"; label: string; emoji: string } | null => {
      if (diff == null) return null
      if (diff >= 0)
        return { level: "compatible", label: t("orientation.veryCompatible"), emoji: "✅" }
      if (diff >= -5)
        return { level: "close", label: t("orientation.veryClose"), emoji: "🟡" }
      if (diff >= -10)
        return { level: "possible", label: t("orientation.possible"), emoji: "🟠" }
      return { level: "difficult", label: t("orientation.difficult"), emoji: "🔴" }
    },
    [t]
  )

  const filteredFilieres = useMemo(() => {
    if (!Array.isArray(filieres)) return []
    let filtered = filieres.filter((f) => {
      const matchesSearch =
        !search ||
        f.program?.toLowerCase().includes(search.toLowerCase()) ||
        f.institution?.toLowerCase().includes(search.toLowerCase())

      const matchesDomain =
        !domainFilter ||
        f.domain?.toLowerCase().includes(domainFilter.toLowerCase())

      const matchesInstitution =
        !institutionFilter ||
        f.institution?.toLowerCase() === institutionFilter.toLowerCase()

      const matchesBacType =
        !bacTypeFilter ||
        f.bacTypes?.some(
          (bt: any) => bt.type?.toLowerCase() === bacTypeFilter.toLowerCase()
        )

      return matchesSearch && matchesDomain && matchesInstitution && matchesBacType
    })

    if (studentScore != null) {
      const withScores = filtered.map((f) => {
        const facultyScore = getLastScoreValue(f, bacTypeFilter)
        const diff = facultyScore != null ? studentScore - facultyScore : null
        const rec = getRecommendation(diff)
        return { ...f, _diff: diff, _rec: rec, _facultyScore: facultyScore }
      })

      const tabFiltered =
        activeTab === "all"
          ? withScores
          : withScores.filter((f) => {
              if (activeTab === "compatible")
                return f._rec?.level === "compatible"
              if (activeTab === "close")
                return f._rec?.level === "close" || f._rec?.level === "possible"
              if (activeTab === "difficult") return f._rec?.level === "difficult"
              return true
            })

      const final = hideDistant
        ? tabFiltered.filter((f) => f._diff == null || f._diff >= -10)
        : tabFiltered

      const priorityMap: Record<string, number> = {
        compatible: 0,
        close: 1,
        possible: 2,
        difficult: 3,
      }

      final.sort((a, b) => {
        const pA = a._rec ? (priorityMap[a._rec.level] ?? 4) : 4
        const pB = b._rec ? (priorityMap[b._rec.level] ?? 4) : 4
        if (pA !== pB) return pA - pB

        const absA = a._diff != null ? Math.abs(a._diff) : Infinity
        const absB = b._diff != null ? Math.abs(b._diff) : Infinity
        return absA - absB
      })

      return final
    }

    filtered.sort((a, b) => {
      const scoreA = getLastScoreDisplay(a, bacTypeFilter)
      const scoreB = getLastScoreDisplay(b, bacTypeFilter)

      if (scoreA === t("orientation.notAvailable")) return 1
      if (scoreB === t("orientation.notAvailable")) return -1

      return parseFloat(scoreB) - parseFloat(scoreA)
    })

    return filtered
  }, [
    filieres,
    search,
    domainFilter,
    institutionFilter,
    bacTypeFilter,
    studentScore,
    activeTab,
    hideDistant,
    getLastScoreValue,
    getLastScoreDisplay,
    getRecommendation,
    t,
  ])

  const tabs: { key: ActiveTab; label: string }[] = [
    { key: "all", label: t("orientation.allPrograms") },
    { key: "compatible", label: t("orientation.compatibleTab") },
    { key: "close", label: t("orientation.closeTab") },
    { key: "difficult", label: t("orientation.difficultTab") },
  ]

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 dark:bg-slate-950 flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-100 dark:bg-slate-950 flex items-center justify-center">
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
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 py-8">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 mb-6">
          {t("orientation.title")}
        </h1>

        <Card className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_24px_70px_-30px_rgba(15,23,42,0.35)] dark:border-slate-800 dark:bg-slate-900/90 mb-6">
          <CardContent className="p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  {t("orientation.searchPrograms")}
                </label>
                <Input
                  placeholder={t("orientation.searchPlaceholder")}
                  value={search}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setSearch(e.target.value)
                  }
                  className="rounded-xl"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  {t("orientation.domain")}
                </label>
                <Select
                  value={domainFilter}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                    setDomainFilter(e.target.value)
                  }
                  className="rounded-xl"
                >
                  <option value="">{t("orientation.allDomains")}</option>
                  <option value="engineering">
                    {t("orientation.engineering")}
                  </option>
                  <option value="medicine">{t("orientation.medicine")}</option>
                  <option value="science">{t("orientation.science")}</option>
                  <option value="humanities">
                    {t("orientation.humanities")}
                  </option>
                  <option value="business">{t("orientation.business")}</option>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  {t("orientation.institution")}
                </label>
                <Select
                  value={institutionFilter}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                    setInstitutionFilter(e.target.value)
                  }
                  className="rounded-xl"
                >
                  <option value="">{t("orientation.allInstitutions")}</option>
                  {uniqueInstitutions.map((inst) => (
                    <option key={inst} value={inst}>
                      {inst}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  {t("orientation.bacType")}
                </label>
                <Select
                  value={bacTypeFilter}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                    setBacTypeFilter(e.target.value)
                  }
                  className="rounded-xl"
                >
                  <option value="">{t("orientation.allBacTypes")}</option>
                  {uniqueBacTypes.map((bac) => (
                    <option key={bac} value={bac}>
                      {bac}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  {t("orientation.yourScore")}
                </label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder={t("orientation.scorePlaceholder")}
                  value={scoreInput}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setScoreInput(e.target.value)
                  }
                  className="rounded-xl"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {studentScore != null && (
          <div className="mb-6">
            <div className="flex flex-wrap items-center gap-2">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                    activeTab === tab.key
                      ? "bg-blue-600 text-white shadow-md"
                      : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700"
                  }`}
                >
                  {tab.label}
                </button>
              ))}

              <div className="ml-auto flex items-center gap-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hideDistant}
                    onChange={(e) => setHideDistant(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-800"
                  />
                  <span className="text-sm text-slate-600 dark:text-slate-400 select-none">
                    {t("orientation.hideDistant")}
                  </span>
                </label>
              </div>
            </div>
          </div>
        )}

        <div className="mb-4">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {t("orientation.availablePrograms")} ({filteredFilieres.length})
          </h2>
          {studentScore != null && hideDistant && filteredFilieres.length > 0 && (
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {t("orientation.sortByCompatibility")}
            </p>
          )}
        </div>

        {filteredFilieres.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-4xl mb-4">🔍</div>
            <p className="text-lg text-slate-600 dark:text-slate-400">
              {studentScore != null
                ? t("orientation.noCompatiblePrograms")
                : t("orientation.noProgramsFound")}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredFilieres.map((f, i) => {
              const facultyScore = getLastScoreValue(f, bacTypeFilter)
              const diff = studentScore != null && facultyScore != null ? studentScore - facultyScore : null
              const rec = getRecommendation(diff)

              return (
                <FacultyCard
                  key={f.id || i}
                  program={f.program}
                  domain={f.domain}
                  institution={f.institution}
                  facultyScore={getLastScoreDisplay(f, bacTypeFilter)}
                  hasFacultyScore={facultyScore != null}
                  studentScore={studentScore}
                  difference={diff}
                  recommendation={rec}
                  onClick={() => router.push(`/t-calculator?filiereId=${f.id}`)}
                  t={t}
                />
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
