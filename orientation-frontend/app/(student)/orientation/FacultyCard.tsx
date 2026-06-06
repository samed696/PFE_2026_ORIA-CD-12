"use client"

import { Card, CardContent } from "@/lib/components/ui/card"

interface Recommendation {
  level: string
  label: string
  emoji: string
}

interface FacultyCardProps {
  program: string
  domain?: string
  institution: string
  facultyScore: string
  hasFacultyScore: boolean
  studentScore: number | null
  difference: number | null
  recommendation: Recommendation | null
  onClick: () => void
  t: (path: string) => string
}

const recStyles: Record<string, { bg: string; text: string; border: string }> = {
  "very-compatible": {
    bg: "bg-green-50 dark:bg-green-900/20",
    text: "text-green-700 dark:text-green-400",
    border: "border-green-200 dark:border-green-800",
  },
  "very-close": {
    bg: "bg-amber-50 dark:bg-amber-900/20",
    text: "text-amber-700 dark:text-amber-400",
    border: "border-amber-200 dark:border-amber-800",
  },
  "possible": {
    bg: "bg-orange-50 dark:bg-orange-900/20",
    text: "text-orange-700 dark:text-orange-400",
    border: "border-orange-200 dark:border-orange-800",
  },
  "difficult": {
    bg: "bg-red-50 dark:bg-red-900/20",
    text: "text-red-700 dark:text-red-400",
    border: "border-red-200 dark:border-red-800",
  },
}

export function FacultyCard({
  program,
  domain,
  institution,
  facultyScore,
  hasFacultyScore,
  studentScore,
  difference,
  recommendation,
  onClick,
  t,
}: FacultyCardProps) {
  const styles = recommendation ? recStyles[recommendation.level] : null

  const diffColor =
    difference != null
      ? difference >= 0
        ? "text-green-600 dark:text-green-400"
        : "text-red-600 dark:text-red-400"
      : "text-slate-500 dark:text-slate-400"

  return (
    <button
      onClick={onClick}
      className="group cursor-pointer rounded-2xl border border-slate-200/80 bg-white shadow-[0_24px_70px_-30px_rgba(15,23,42,0.35)] dark:border-slate-800 dark:bg-slate-900/90 hover:shadow-[0_24px_40px_-20px_rgba(15,23,42,0.2)] hover:scale-[1.02] transition-all duration-300 text-left w-full"
    >
      <Card className="w-full h-full border-0 shadow-none bg-transparent">
        <CardContent className="p-5 flex flex-col h-full">
          <div className="flex-1">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-1.5 line-clamp-2 leading-snug">
              {program}
            </h3>
            {domain && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-0.5">
                {domain}
              </p>
            )}
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              {institution}
            </p>

            {studentScore != null && hasFacultyScore ? (
              <div className="space-y-1.5 mb-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    {t("orientation.facultyScore")}:
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {facultyScore}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    {t("orientation.yourScore")}:
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {studentScore.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    {t("orientation.difference")}:
                  </span>
                  <span className={`font-semibold ${diffColor}`}>
                    {difference != null
                      ? `${difference >= 0 ? "+" : ""}${difference.toFixed(2)}`
                      : "N/A"}
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-2">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  {t("orientation.lastYearScore")}:
                </p>
                <p className="text-lg font-bold text-blue-600 dark:text-blue-400">
                  {facultyScore}
                </p>
              </div>
            )}
          </div>

          {recommendation && styles && (
            <div className="mt-3">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${styles.bg} ${styles.text} ${styles.border}`}
              >
                <span className="text-sm leading-none">{recommendation.emoji}</span>
                <span>{recommendation.label}</span>
              </span>
            </div>
          )}

          {studentScore != null && !hasFacultyScore && (
            <div className="mt-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                {t("orientation.notAvailable")}
              </span>
            </div>
          )}
        </CardContent>
      </Card>
    </button>
  )
}
