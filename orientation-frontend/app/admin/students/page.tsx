"use client"

import { useEffect, useState } from "react"
import { API_BASE_URL } from "@/lib/api/config"
import { useTranslations } from "@/lib/i18n/context"
import { Search, Loader2, Mail, GraduationCap, Trash2, Edit2, X, Check, AlertCircle } from "lucide-react"
import { Input } from "@/lib/components/ui/input"
import { Button } from "@/lib/components/ui/button"
import { Label } from "@/lib/components/ui/label"
import { Select } from "@/lib/components/ui/select"

const BAC_TYPES = ["MATH", "SVT", "INFO", "ECO", "TECH", "LETTRES", "SPORT"]

interface Student {
  id: number
  name: string
  email?: string
  user?: { email: string }
  bacType: string
  gov?: string
  FG?: number
}

type ModalMode = "edit" | "delete" | null

export default function AdminStudentsPage() {
  const t = useTranslations()
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState("")
  const [modalMode, setModalMode] = useState<ModalMode>(null)
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  // Edit form state
  const [editName, setEditName] = useState("")
  const [editEmail, setEditEmail] = useState("")
  const [editBacType, setEditBacType] = useState("")
  const [editErrors, setEditErrors] = useState<Record<string, string>>({})

  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null

  const fetchStudents = () => {
    if (!token) return
    setLoading(true)
    fetch(`${API_BASE_URL}/admin/students`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((data) => setStudents(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchStudents()
  }, [])

  const filtered = query
    ? students.filter((s) =>
        [s.name, s.email, s.bacType, s.gov].some((f) => f?.toLowerCase().includes(query.toLowerCase())),
      )
    : students

  const showMessage = (type: "success" | "error", text: string) => {
    setMessage({ type, text })
    setTimeout(() => setMessage(null), 4000)
  }

  // ── Edit handlers ──

  const openEditModal = (student: Student) => {
    setSelectedStudent(student)
    setEditName(student.name || "")
    setEditEmail(student.email || student.user?.email || "")
    setEditBacType(student.bacType || "MATH")
    setEditErrors({})
    setModalMode("edit")
  }

  const validateEditForm = (): boolean => {
    const errors: Record<string, string> = {}
    if (!editName.trim()) errors.name = "Name is required"
    if (!editEmail.trim()) errors.email = "Email is required"
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editEmail)) errors.email = "Invalid email format"
    if (!editBacType) errors.bacType = "Bac type is required"
    setEditErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSaveEdit = async () => {
    if (!validateEditForm() || !selectedStudent || !token) return
    setSaving(true)
    try {
      const res = await fetch(`${API_BASE_URL}/admin/students/${selectedStudent.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: editName.trim(), email: editEmail.trim(), bacType: editBacType }),
      })
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.message || `Failed to update student (${res.status})`)
      }
      showMessage("success", `Student "${editName.trim()}" updated successfully`)
      setModalMode(null)
      setSelectedStudent(null)
      fetchStudents()
    } catch (err: any) {
      showMessage("error", err.message || "Failed to update student")
    } finally {
      setSaving(false)
    }
  }

  // ── Delete handlers ──

  const openDeleteModal = (student: Student) => {
    setSelectedStudent(student)
    setModalMode("delete")
  }

  const handleConfirmDelete = async () => {
    if (!selectedStudent || !token) return
    setSaving(true)
    try {
      const res = await fetch(`${API_BASE_URL}/admin/students/${selectedStudent.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.message || `Failed to delete student (${res.status})`)
      }
      showMessage("success", `Student "${selectedStudent.name}" deleted successfully`)
      setModalMode(null)
      setSelectedStudent(null)
      fetchStudents()
    } catch (err: any) {
      showMessage("error", err.message || "Failed to delete student")
    } finally {
      setSaving(false)
    }
  }

  // ── Shared modal backdrop ──

  const closeModal = () => {
    if (saving) return
    setModalMode(null)
    setSelectedStudent(null)
  }

  // ── Render ──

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
        {/* ── Toast message ── */}
        {message && (
          <div
            className={`fixed top-20 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border transition-all duration-300 animate-[fadeIn_0.2s_ease-out] ${
              message.type === "success"
                ? "bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200"
                : "bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200"
            }`}
          >
            {message.type === "success" ? <Check className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
            <span className="text-sm font-medium">{message.text}</span>
            <button onClick={() => setMessage(null)} className="ml-2 p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 transition-colors">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* ── Header ── */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">{t("admin.students")}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {filtered.length} {t("enterprisePages.studentsFound")}
          </p>
        </div>

        {/* ── Search ── */}
        <div className="mb-6 relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder={t("common.search")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-10 rounded-xl"
          />
        </div>

        {/* ── Table ── */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                  <th className="text-left py-3 px-4 text-slate-500 font-medium">{t("common.title")}</th>
                  <th className="text-left py-3 px-4 text-slate-500 font-medium">{t("auth.email")}</th>
                  <th className="text-left py-3 px-4 text-slate-500 font-medium">{t("common.bacType")}</th>
                  <th className="text-right py-3 px-4 text-slate-500 font-medium">{t("fgCalculator.result")}</th>
                  <th className="text-right py-3 px-4 text-slate-500 font-medium w-20">{t("common.actions")}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.id} className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold">
                          {s.name?.charAt(0) || "?"}
                        </div>
                        <span className="font-medium text-slate-900 dark:text-slate-100">{s.name || "—"}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-500">{s.email || s.user?.email || "—"}</td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400">
                        <GraduationCap className="h-3 w-3" /> {s.bacType || "—"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-slate-900 dark:text-slate-100">
                      {s.FG?.toFixed(2) ?? "—"}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => openEditModal(s)}
                          className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                          title="Edit student"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => openDeleteModal(s)}
                          className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                          title="Delete student"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-sm text-slate-500">{t("common.noData")}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ── Edit Modal ── */}
      {modalMode === "edit" && selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={closeModal}>
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" />
          <div
            className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-md overflow-hidden animate-[fadeIn_0.2s_ease-out]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Edit Student</h2>
              <button
                onClick={closeModal}
                disabled={saving}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal body */}
            <div className="px-6 py-5 space-y-4">
              <div>
                <Label htmlFor="edit-name" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Full Name
                </Label>
                <Input
                  id="edit-name"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1.5 rounded-xl"
                  placeholder="Student name"
                />
                {editErrors.name && <p className="text-xs text-red-500 mt-1">{editErrors.name}</p>}
              </div>

              <div>
                <Label htmlFor="edit-email" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Email
                </Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="mt-1.5 rounded-xl"
                  placeholder="student@example.com"
                />
                {editErrors.email && <p className="text-xs text-red-500 mt-1">{editErrors.email}</p>}
              </div>

              <div>
                <Label htmlFor="edit-bac" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Bac Type
                </Label>
                <Select
                  id="edit-bac"
                  value={editBacType}
                  onChange={(e) => setEditBacType(e.target.value)}
                  className="mt-1.5"
                >
                  {BAC_TYPES.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </Select>
                {editErrors.bacType && <p className="text-xs text-red-500 mt-1">{editErrors.bacType}</p>}
              </div>
            </div>

            {/* Modal footer */}
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
              <Button variant="outline" onClick={closeModal} disabled={saving}>
                Cancel
              </Button>
              <Button
                onClick={handleSaveEdit}
                disabled={saving}
                className="bg-indigo-600 hover:bg-indigo-700 text-white min-w-[100px]"
              >
                {saving ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Saving...
                  </span>
                ) : (
                  "Save Changes"
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Confirmation Modal ── */}
      {modalMode === "delete" && selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={closeModal}>
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" />
          <div
            className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-sm overflow-hidden animate-[fadeIn_0.2s_ease-out]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-6 text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mb-4">
                <Trash2 className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2">Delete Student</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">
                Are you sure you want to delete this student?
              </p>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                &ldquo;{selectedStudent.name}&rdquo;
              </p>
              <p className="text-xs text-red-500 dark:text-red-400 mt-3">
                This action cannot be undone. All student data including test results, roadmaps, and notifications will be permanently removed.
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
              <Button variant="outline" onClick={closeModal} disabled={saving}>
                Cancel
              </Button>
              <Button
                onClick={handleConfirmDelete}
                disabled={saving}
                className="bg-red-600 hover:bg-red-700 text-white min-w-[100px]"
              >
                {saving ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Deleting...
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5">
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </span>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
