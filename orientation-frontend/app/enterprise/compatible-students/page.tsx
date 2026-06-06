"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/lib/components/ui/card"
import { Input } from "@/lib/components/ui/input"
import { Button } from "@/lib/components/ui/button"
import { API_BASE_URL } from "@/lib/api/config"
import { useRouter } from "next/navigation"
import { Users, Search, Mail, GraduationCap, Award, ArrowLeft, TrendingUp, Star, Zap, Briefcase, UserPlus, BarChart3, PlusCircle } from "lucide-react"
import { useTranslations } from "@/lib/i18n/context"
import { SkeletonLoader } from "@/lib/components/ui/skeleton-loader"
import { EmptyState } from "@/lib/components/ui/empty-state"
import { MatchingBadge } from "@/lib/components/ui/matching-badge"
import { SkillTag } from "@/lib/components/ui/skill-tag"

interface Student {
  id: number
  name: string
  email: string
  bacType: string
  FG: number
  filieres?: string[]
  compatibility?: number
  matchingSkills?: string[]
}

export default function CompatibleStudentsPage() {
  const t = useTranslations()
  const router = useRouter()
  const [students, setStudents] = useState<Student[]>([])
  const [filteredStudents, setFilteredStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [sortBy, setSortBy] = useState<"recent" | "compatibility" | "score">("compatibility")
  const [filterQuality, setFilterQuality] = useState<"all" | "excellent" | "good" | "moderate">("all")
  const [offersCount, setOffersCount] = useState(0)

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) {
      router.replace("/enterprise/login")
      return
    }
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const token = localStorage.getItem("token")
      const headers = { Authorization: `Bearer ${token}` }

      const [studentsRes, offersRes] = await Promise.all([
        fetch(`${API_BASE_URL}/enterprise/compatible-students`, { headers }),
        fetch(`${API_BASE_URL}/enterprise/offers`, { headers }),
      ])

      const studentsData = studentsRes.ok ? await studentsRes.json() : []
      const offersData = offersRes.ok ? await offersRes.json() : []

      setStudents(Array.isArray(studentsData) ? studentsData : [])
      setOffersCount(Array.isArray(offersData) ? offersData.length : 0)
    } catch (err) {
      console.error("Failed to fetch data:", err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let result = students

    if (search) {
      result = result.filter(s =>
        s.name?.toLowerCase().includes(search.toLowerCase()) ||
        s.email?.toLowerCase().includes(search.toLowerCase()) ||
        s.bacType?.toLowerCase().includes(search.toLowerCase()) ||
        s.filieres?.some(f => f.toLowerCase().includes(search.toLowerCase()))
      )
    }

    if (filterQuality !== "all") {
      result = result.filter(s => {
        const compatibility = s.compatibility || 0
        if (filterQuality === "excellent") return compatibility >= 80
        if (filterQuality === "good") return compatibility >= 60 && compatibility < 80
        if (filterQuality === "moderate") return compatibility >= 40 && compatibility < 60
        return true
      })
    }

    if (sortBy === "compatibility") {
      result = result.sort((a, b) => (b.compatibility || 0) - (a.compatibility || 0))
    } else if (sortBy === "score") {
      result = result.sort((a, b) => (b.FG || 0) - (a.FG || 0))
    }

    setFilteredStudents(result)
  }, [students, search, sortBy, filterQuality])

  const excellentMatch = students.filter(s => (s.compatibility || 0) >= 80).length
  const goodMatch = students.filter(s => (s.compatibility || 0) >= 60 && (s.compatibility || 0) < 80).length
  const avgCompatibility = students.length > 0
    ? Math.round(students.reduce((sum, s) => sum + (s.compatibility || 0), 0) / students.length)
    : 0

  const activeSkills = students.reduce((skills: string[], s) => {
    if (s.matchingSkills) {
      s.matchingSkills.forEach(skill => {
        if (!skills.includes(skill)) skills.push(skill)
      })
    }
    return skills
  }, []).length

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-100 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 p-4">
        <div className="max-w-6xl mx-auto">
          <div className="mb-8">
            <button onClick={() => router.push("/enterprise/dashboard")} className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 mb-2">
              <ArrowLeft className="h-4 w-4" /> {t("enterprisePages.backToDashboard")}
            </button>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">{t("enterprisePages.compatibleTitle")}</h1>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            {[1,2,3,4].map(i => (
              <div key={i} className="rounded-2xl border border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-slate-900 p-4 animate-pulse">
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded-full w-20 mb-3" />
                <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded-full w-12" />
              </div>
            ))}
          </div>
          <SkeletonLoader count={4} type="list" />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 p-4">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <button onClick={() => router.push("/enterprise/dashboard")} className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 mb-2">
              <ArrowLeft className="h-4 w-4" /> {t("enterprisePages.backToDashboard")}
            </button>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">{t("enterprisePages.compatibleTitle")}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {t("enterprisePages.studentsFound", { count: filteredStudents.length })}
            </p>
          </div>
        </div>

        {/* Stats Cards - always visible */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t("enterprisePages.totalStudents")}</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">{students.length}</p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t("enterprisePages.avgCompatibility")}</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                  {students.length > 0 ? `${avgCompatibility}%` : t("enterprisePages.noData")}
                </p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t("enterprisePages.totalOffers")}</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">{offersCount}</p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                <Briefcase className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t("enterprisePages.activeSkills")}</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                  {students.length > 0 ? activeSkills : t("enterprisePages.noData")}
                </p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <Award className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </div>
        </div>

        {/* Filters and Search - only when there's data */}
        {students.length > 0 && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="lg:col-span-2">
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-2">{t("common.search")}</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    placeholder={t("enterprisePages.searchPlaceholder")}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-10 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-2">{t("enterprisePages.matchQuality")}</label>
                <select
                  value={filterQuality}
                  onChange={(e) => setFilterQuality(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm"
                >
                  <option value="all">{t("common.all")}</option>
                  <option value="excellent">{t("enterprisePages.filterQualityExcellent")}</option>
                  <option value="good">{t("enterprisePages.filterQualityGood")}</option>
                  <option value="moderate">{t("enterprisePages.filterQualityModerate")}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-2">{t("enterprisePages.sortBy")}</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm"
                >
                  <option value="compatibility">{t("enterprisePages.sortCompatibility")}</option>
                  <option value="score">{t("enterprisePages.sortScore")}</option>
                  <option value="recent">{t("enterprisePages.sortRecent")}</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Students Grid or Empty State */}
        {filteredStudents.length === 0 ? (
          students.length === 0 ? (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
              <div className="h-20 w-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900/20 dark:to-indigo-900/20 flex items-center justify-center">
                <UserPlus className="h-10 w-10 text-blue-500 dark:text-blue-400" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-3">
                {t("enterprisePages.noStudentsYet")}
              </h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm mb-8 max-w-md mx-auto leading-relaxed">
                {t("enterprisePages.noStudentsDesc")}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Button
                  onClick={() => router.push("/enterprise/offers/new")}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-6 py-2.5 text-sm font-medium shadow-lg shadow-blue-600/20 transition-all"
                >
                  <PlusCircle className="h-4 w-4" />
                  {t("enterprisePages.createOffer")}
                </Button>
                <Button
                  onClick={() => router.push("/market-trends")}
                  variant="outline"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-6 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
                >
                  <BarChart3 className="h-4 w-4" />
                  {t("enterprisePages.viewMarketTrends")}
                </Button>
                <Button
                  onClick={() => router.push("/enterprise/dashboard")}
                  variant="ghost"
                  className="inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-medium text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-all"
                >
                  <ArrowLeft className="h-4 w-4" />
                  {t("enterprisePages.returnDashboard")}
                </Button>
              </div>
            </div>
          ) : (
            <EmptyState
              icon={Search}
              title={t("enterprisePages.noMatchingStudents")}
              description={t("enterprisePages.noMatchingDesc")}
              iconColor="blue"
            />
          )
        ) : (
          <div className="grid gap-4">
            {filteredStudents.map((student) => (
              <Card key={student.id} className="rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900 hover:shadow-lg transition-all">
                <CardContent className="p-6">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex items-start gap-4 flex-1">
                      <div className="h-12 w-12 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center text-white font-semibold flex-shrink-0">
                        {student.name?.charAt(0) || "?"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-lg text-slate-900 dark:text-slate-100">{student.name}</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-1">
                          <Mail className="h-3 w-3" /> {student.email}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mt-3">
                          <div className="flex items-center gap-1 text-sm text-slate-600 dark:text-slate-400">
                            <GraduationCap className="h-4 w-4" />
                            <span>{student.bacType}</span>
                          </div>
                          <span className="text-slate-300">•</span>
                          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            FG: {student.FG?.toFixed(2) || "N/A"}
                          </div>
                        </div>
                        {student.filieres && student.filieres.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-3">
                            {student.filieres.map((filiere, i) => (
                              <SkillTag key={i} name={filiere} variant="primary" />
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-3 sm:items-end">
                      {student.compatibility !== undefined && (
                        <>
                          <MatchingBadge percentage={student.compatibility} size="lg" />
                          {student.matchingSkills && student.matchingSkills.length > 0 && (
                            <div className="text-right">
                              <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">{t("enterprisePages.matchingSkills")}</p>
                              <div className="flex flex-wrap gap-1 justify-end">
                                {student.matchingSkills.slice(0, 3).map((skill, i) => (
                                  <SkillTag key={i} name={skill} variant="success" />
                                ))}
                                {student.matchingSkills.length > 3 && (
                                  <span className="text-xs text-slate-500">+{student.matchingSkills.length - 3}</span>
                                )}
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
